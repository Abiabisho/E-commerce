// ======================== ADMIN ROUTES ========================
import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/admin.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Seller from '../models/Seller.js';

const router = Router();

// ── GET /api/admin/dashboard ──
router.get('/dashboard', protect, authorize('admin'), asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
    const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get().count;
    const totalSellers = db.prepare('SELECT COUNT(*) as count FROM sellers').get().count;
    const totalRevenue = db.prepare('SELECT COALESCE(SUM(totalPrice), 0) as total FROM orders WHERE isPaid = 1').get().total;
    const pendingOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'pending'").get().count;
    const recentOrders = db.prepare('SELECT o.*, u.fullName as userName FROM orders o JOIN users u ON o.userId = u.id ORDER BY o.createdAt DESC LIMIT 10').all();
    const lowStockProducts = db.prepare('SELECT id, name, stock FROM products WHERE stock < 5 AND isActive = 1 ORDER BY stock ASC LIMIT 10').all();

    return res.json({
      success: true,
      data: {
        stats: { totalUsers, totalProducts, totalOrders, totalSellers, totalRevenue, pendingOrders },
        recentOrders: recentOrders.map(o => ({ ...o, _id: o.id, items: JSON.parse(o.items || '[]') })),
        lowStockProducts,
      },
    });
  }

  const [totalUsers, totalProducts, totalOrders, totalSellers, revenueResult, pendingOrders] = await Promise.all([
    User.countDocuments(),
    Product.countDocuments(),
    Order.countDocuments(),
    Seller.countDocuments(),
    Order.aggregate([{ $match: { isPaid: true } }, { $group: { _id: null, total: { $sum: '$totalPrice' } } }]),
    Order.countDocuments({ status: 'pending' }),
  ]);

  const totalRevenue = revenueResult[0]?.total || 0;
  const recentOrders = await Order.find().populate('userId', 'fullName email').sort({ createdAt: -1 }).limit(10).lean();
  const lowStockProducts = await Product.find({ stock: { $lt: 5 }, isActive: true }).sort({ stock: 1 }).limit(10).select('name stock').lean();

  res.json({
    success: true,
    data: {
      stats: { totalUsers, totalProducts, totalOrders, totalSellers, totalRevenue, pendingOrders },
      recentOrders,
      lowStockProducts,
    },
  });
}));

// ── GET /api/admin/users ──
router.get('/users', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const total = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    const users = db.prepare('SELECT id, fullName, email, role, phone, createdAt FROM users ORDER BY createdAt DESC LIMIT ? OFFSET ?').all(limit, skip);
    return res.json({ success: true, data: users.map(u => ({ ...u, _id: u.id })), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  }

  const total = await User.countDocuments();
  const users = await User.find().select('-password -refreshToken').sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
  res.json({ success: true, data: users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

// ── PUT /api/admin/users/:id/role ──
router.put('/users/:id/role', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['user', 'seller', 'admin'].includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid role' });
  }

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
    return res.json({ success: true, message: `User role updated to ${role}` });
  }

  await User.findByIdAndUpdate(req.params.id, { role });
  res.json({ success: true, message: `User role updated to ${role}` });
}));

// ── GET /api/admin/orders ──
router.get('/orders', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const { status } = req.query;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    let countSql = 'SELECT COUNT(*) as count FROM orders';
    let dataSql = 'SELECT o.*, u.fullName as userName, u.email as userEmail FROM orders o JOIN users u ON o.userId = u.id';
    const params = [];
    if (status) { countSql += ' WHERE status = ?'; dataSql += ' WHERE o.status = ?'; params.push(status); }
    const total = db.prepare(countSql).get(...params).count;
    dataSql += ' ORDER BY o.createdAt DESC LIMIT ? OFFSET ?';
    const orders = db.prepare(dataSql).all(...params, limit, skip);
    return res.json({
      success: true,
      data: orders.map(o => ({ ...o, _id: o.id, items: JSON.parse(o.items || '[]'), shippingAddress: JSON.parse(o.shippingAddress || '{}'), statusHistory: JSON.parse(o.statusHistory || '[]') })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  }

  const query = status ? { status } : {};
  const total = await Order.countDocuments(query);
  const orders = await Order.find(query).populate('userId', 'fullName email').sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
  res.json({ success: true, data: orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

// ── GET /api/admin/sellers ──
router.get('/sellers', protect, authorize('admin'), asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const sellers = db.prepare('SELECT s.*, (SELECT COUNT(*) FROM products p WHERE p.sellerId = s.id) as productCount FROM sellers s ORDER BY s.joinDate DESC').all();
    return res.json({ success: true, data: sellers.map(s => ({ ...s, _id: s.id })) });
  }
  const sellers = await Seller.find().populate('userId', 'fullName email').sort({ joinDate: -1 }).lean();
  res.json({ success: true, data: sellers });
}));

// ── DELETE /api/admin/products/:id ──
router.delete('/products/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    return res.json({ success: true, message: 'Product deleted' });
  }
  await Product.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Product deleted' });
}));

// ── PUT /api/admin/users/:id ── (update user / restrict)
router.put('/users/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { restricted, role } = req.body;
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const updates = [];
    const params = [];
    if (restricted !== undefined) { updates.push('restricted = ?'); params.push(restricted ? 1 : 0); }
    if (role) { updates.push('role = ?'); params.push(role); }
    if (updates.length === 0) return res.status(400).json({ success: false, message: 'No updates' });
    params.push(req.params.id);
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);
    const user = db.prepare('SELECT id, fullName, email, role, restricted FROM users WHERE id = ?').get(req.params.id);
    return res.json({ success: true, data: { ...user, _id: user?.id } });
  }
  const updateData = {};
  if (restricted !== undefined) updateData.restricted = restricted;
  if (role) updateData.role = role;
  const user = await User.findByIdAndUpdate(req.params.id, updateData, { new: true }).select('-password');
  res.json({ success: true, data: user });
}));

// ── DELETE /api/admin/users/:id ──
router.delete('/users/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('DELETE FROM addresses WHERE userId = ?').run(req.params.id);
    db.prepare('DELETE FROM orders WHERE userId = ?').run(req.params.id);
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    return res.json({ success: true, message: 'User deleted' });
  }
  const Address = (await import('../models/Address.js')).default;
  await Address.deleteMany({ userId: req.params.id });
  await Order.deleteMany({ userId: req.params.id });
  await User.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'User deleted' });
}));

// ── GET /api/admin/reports ──
router.get('/reports', protect, authorize('admin'), asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    try {
      const reports = db.prepare('SELECT * FROM reports ORDER BY createdAt DESC').all();
      return res.json({ success: true, data: reports.map(r => ({ ...r, _id: r.id })) });
    } catch {
      return res.json({ success: true, data: [] });
    }
  }
  const dbAdapter = (await import('../config/dbAdapter.js')).default;
  try {
    const reports = await dbAdapter.find('reports', {}, { sort: { createdAt: -1 } });
    res.json({ success: true, data: reports });
  } catch {
    res.json({ success: true, data: [] });
  }
}));

// ── PUT /api/admin/reports/:id ── (resolve/update status)
router.put('/reports/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status || 'resolved', id);
    return res.json({ success: true, message: 'Report updated' });
  }
  const dbAdapter = (await import('../config/dbAdapter.js')).default;
  await dbAdapter.updateById('reports', id, { status: status || 'resolved' });
  res.json({ success: true, message: 'Report updated' });
}));

// ── DELETE /api/admin/reports/:id ── (dismiss/delete)
router.delete('/reports/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('DELETE FROM reports WHERE id = ?').run(id);
    return res.json({ success: true, message: 'Report deleted' });
  }
  const dbAdapter = (await import('../config/dbAdapter.js')).default;
  await dbAdapter.deleteById('reports', id);
  res.json({ success: true, message: 'Report deleted' });
}));

export default router;
