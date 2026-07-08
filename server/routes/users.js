// ======================== USER ROUTES ========================
import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import User from '../models/User.js';
import Address from '../models/Address.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// ── GET /api/users/profile ──
router.get('/profile', protect, asyncHandler(async (req, res) => {
  let user;
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    user = db.prepare('SELECT id, fullName, email, role, phone, avatar, wizardCompleted, createdAt FROM users WHERE id = ?').get(req.user.id);
  } else {
    user = await User.findById(req.user.id).select('-password -refreshToken');
  }

  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, data: user });
}));

// ── PUT /api/users/profile ──
router.put('/profile', protect, asyncHandler(async (req, res) => {
  const { fullName, phone, avatar } = req.body;
  const updates = {};
  if (fullName) updates.fullName = fullName;
  if (phone) updates.phone = phone;
  if (avatar) updates.avatar = avatar;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const fields = Object.entries(updates).map(([k]) => `${k} = ?`).join(', ');
    if (fields) {
      db.prepare(`UPDATE users SET ${fields}, updatedAt = datetime('now') WHERE id = ?`)
        .run(...Object.values(updates), req.user.id);
    }
    const user = db.prepare('SELECT id, fullName, email, role, phone, avatar FROM users WHERE id = ?').get(req.user.id);
    return res.json({ success: true, data: user });
  }

  const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select('-password -refreshToken');
  res.json({ success: true, data: user });
}));

// ── PUT /api/users/wizard ──
router.put('/wizard', protect, asyncHandler(async (req, res) => {
  const { preferredCategories, notificationPreferences, skipped } = req.body;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const wizardData = JSON.stringify({ preferredCategories, notificationPreferences });
    db.prepare('UPDATE users SET wizardCompleted = 1, wizardData = ? WHERE id = ?')
      .run(wizardData, req.user.id);
    return res.json({ success: true, message: skipped ? 'Wizard skipped' : 'Wizard completed' });
  }

  await User.findByIdAndUpdate(req.user.id, {
    wizardCompleted: true,
    wizardData: { preferredCategories, notificationPreferences },
  });
  res.json({ success: true, message: skipped ? 'Wizard skipped' : 'Wizard completed' });
}));

// ── GET /api/users/wizard-status ──
router.get('/wizard-status', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const user = db.prepare('SELECT wizardCompleted FROM users WHERE id = ?').get(req.user.id);
    return res.json({ success: true, data: { wizardCompleted: !!user?.wizardCompleted } });
  }
  const user = await User.findById(req.user.id).select('wizardCompleted');
  res.json({ success: true, data: { wizardCompleted: user?.wizardCompleted || false } });
}));

// ── POST /api/users/addresses ──
router.post('/addresses', protect, asyncHandler(async (req, res) => {
  const { fullName, street, city, region, postalCode, phone, label, isDefault } = req.body;

  if (!street || !city) {
    return res.status(400).json({ success: false, message: 'Street address and city are required' });
  }

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    if (isDefault) {
      db.prepare('UPDATE addresses SET isDefault = 0 WHERE userId = ?').run(req.user.id);
    }
    const id = uuidv4();
    db.prepare('INSERT INTO addresses (id, userId, fullName, street, city, region, postalCode, phone, label, isDefault) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, req.user.id, fullName || '', street, city, region || '', postalCode || '', phone || '', label || 'home', isDefault ? 1 : 0);
    const address = db.prepare('SELECT * FROM addresses WHERE id = ?').get(id);
    return res.status(201).json({ success: true, data: address });
  }

  if (isDefault) {
    await Address.updateMany({ userId: req.user.id }, { isDefault: false });
  }
  const address = await Address.create({
    userId: req.user.id, fullName, street, city, region, postalCode, phone, label, isDefault,
  });
  res.status(201).json({ success: true, data: address });
}));

// ── GET /api/users/addresses ──
router.get('/addresses', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const addresses = db.prepare('SELECT * FROM addresses WHERE userId = ? ORDER BY isDefault DESC, createdAt DESC').all(req.user.id);
    return res.json({ success: true, data: addresses });
  }
  const addresses = await Address.find({ userId: req.user.id }).sort({ isDefault: -1, createdAt: -1 });
  res.json({ success: true, data: addresses });
}));

// ── PUT /api/users/addresses/:id ──
router.put('/addresses/:id', protect, asyncHandler(async (req, res) => {
  const { fullName, street, city, region, postalCode, phone, label, isDefault } = req.body;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    if (isDefault) {
      db.prepare('UPDATE addresses SET isDefault = 0 WHERE userId = ?').run(req.user.id);
    }
    const updates = { fullName, street, city, region, postalCode, phone, label, isDefault: isDefault ? 1 : 0 };
    const fields = Object.entries(updates).filter(([, v]) => v !== undefined).map(([k]) => `${k} = ?`).join(', ');
    const values = Object.entries(updates).filter(([, v]) => v !== undefined).map(([, v]) => v);
    db.prepare(`UPDATE addresses SET ${fields} WHERE id = ? AND userId = ?`).run(...values, req.params.id, req.user.id);
    const address = db.prepare('SELECT * FROM addresses WHERE id = ?').get(req.params.id);
    return res.json({ success: true, data: address });
  }

  if (isDefault) {
    await Address.updateMany({ userId: req.user.id }, { isDefault: false });
  }
  const address = await Address.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    req.body,
    { new: true }
  );
  if (!address) return res.status(404).json({ success: false, message: 'Address not found' });
  res.json({ success: true, data: address });
}));

// ── DELETE /api/users/addresses/:id ──
router.delete('/addresses/:id', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('DELETE FROM addresses WHERE id = ? AND userId = ?').run(req.params.id, req.user.id);
    return res.json({ success: true, message: 'Address deleted' });
  }
  await Address.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  res.json({ success: true, message: 'Address deleted' });
}));

// ── PUT /api/users/change-password ──
router.put('/change-password', protect, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return res.status(400).json({ success: false, message: 'Both current and new password required' });
  if (newPassword.length < 6) return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });

  const bcrypt = (await import('bcryptjs')).default;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const user = db.prepare('SELECT password FROM users WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    const hashed = await bcrypt.hash(newPassword, 12);
    db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashed, req.user.id);
  } else {
    const user = await User.findById(req.user.id).select('+password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();
  }
  res.json({ success: true, message: 'Password changed successfully' });
}));

// ── DELETE /api/users/account ──
router.delete('/account', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('DELETE FROM addresses WHERE userId = ?').run(req.user.id);
    db.prepare('DELETE FROM orders WHERE userId = ?').run(req.user.id);
    db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
  } else {
    await Address.deleteMany({ userId: req.user.id });
    const Order = (await import('../models/Order.js')).default;
    await Order.deleteMany({ userId: req.user.id });
    await User.findByIdAndDelete(req.user.id);
  }
  res.json({ success: true, message: 'Account deleted permanently' });
}));

// ── POST /api/users/report-seller ──
router.post('/report-seller', protect, asyncHandler(async (req, res) => {
  const { sellerName, productId, reason, description } = req.body;
  if (!reason) return res.status(400).json({ success: false, message: 'Reason is required' });

  const report = {
    id: uuidv4(),
    userId: req.user.id,
    userEmail: req.user.email,
    sellerName: sellerName || 'Unknown',
    productId: productId || null,
    reason,
    description: description || '',
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    // Create reports table if not exists
    db.exec(`CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      userId TEXT, userEmail TEXT, sellerName TEXT, productId TEXT,
      reason TEXT, description TEXT, status TEXT DEFAULT 'pending',
      createdAt TEXT, updatedAt TEXT
    )`);
    const keys = Object.keys(report);
    const placeholders = keys.map(() => '?').join(', ');
    db.prepare(`INSERT INTO reports (${keys.join(', ')}) VALUES (${placeholders})`).run(...Object.values(report));
  } else {
    // Store in a simple collection using the adapter
    const dbAdapter = (await import('../config/dbAdapter.js')).default;
    await dbAdapter.create('reports', report);
  }
  res.status(201).json({ success: true, message: 'Report submitted', data: report });
}));

export default router;
