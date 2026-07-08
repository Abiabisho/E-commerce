// ======================== NOTIFICATION ROUTES ========================
import { Router } from 'express';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';

const router = Router();

// ── GET /api/notifications ──
router.get('/', protect, asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const total = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE userId = ?').get(req.user.id).count;
    const notifications = db.prepare('SELECT * FROM notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT ? OFFSET ?')
      .all(req.user.id, limit, skip);
    return res.json({
      success: true,
      data: notifications.map(n => ({ ...n, _id: n.id })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  }

  const total = await Notification.countDocuments({ userId: req.user.id });
  const notifications = await Notification.find({ userId: req.user.id })
    .sort({ createdAt: -1 }).skip(skip).limit(limit).lean();

  res.json({ success: true, data: notifications, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

// ── GET /api/notifications/unread-count ──
router.get('/unread-count', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const result = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE userId = ? AND isRead = 0').get(req.user.id);
    return res.json({ success: true, data: { count: result.count } });
  }
  const count = await Notification.countDocuments({ userId: req.user.id, isRead: false });
  res.json({ success: true, data: { count } });
}));

// ── PUT /api/notifications/:id/read ──
router.put('/:id/read', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('UPDATE notifications SET isRead = 1 WHERE id = ? AND userId = ?').run(req.params.id, req.user.id);
    return res.json({ success: true });
  }
  await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { isRead: true });
  res.json({ success: true });
}));

// ── PUT /api/notifications/read-all ──
router.put('/read-all', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('UPDATE notifications SET isRead = 1 WHERE userId = ?').run(req.user.id);
    return res.json({ success: true });
  }
  await Notification.updateMany({ userId: req.user.id, isRead: false }, { isRead: true });
  res.json({ success: true });
}));

export default router;
