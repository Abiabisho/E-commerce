// ======================== SELLER ROUTES ========================
import { Router } from 'express';
import Seller from '../models/Seller.js';
import Product from '../models/Product.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/admin.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';

const router = Router();

// ── GET /api/sellers ──
router.get('/', asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const total = db.prepare('SELECT COUNT(*) as count FROM sellers').get().count;
    const sellers = db.prepare('SELECT * FROM sellers ORDER BY rating DESC, totalSales DESC LIMIT ? OFFSET ?').all(limit, skip);
    return res.json({ success: true, data: sellers.map(s => ({ ...s, _id: s.id })), pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  }

  const total = await Seller.countDocuments();
  const sellers = await Seller.find().sort({ rating: -1, totalSales: -1 }).skip(skip).limit(limit).lean();
  res.json({ success: true, data: sellers, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

// ── GET /api/sellers/:id ──
router.get('/:id', asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const seller = db.prepare('SELECT * FROM sellers WHERE id = ?').get(req.params.id);
    if (!seller) return res.status(404).json({ success: false, message: 'Seller not found' });
    const products = db.prepare('SELECT * FROM products WHERE sellerId = ? AND isActive = 1').all(req.params.id);
    return res.json({
      success: true,
      data: { ...seller, _id: seller.id, products: products.map(p => ({ ...p, _id: p.id, images: JSON.parse(p.images || '[]') })) },
    });
  }

  const seller = await Seller.findById(req.params.id).lean();
  if (!seller) return res.status(404).json({ success: false, message: 'Seller not found' });
  const products = await Product.find({ sellerId: req.params.id, isActive: true }).lean();
  res.json({ success: true, data: { ...seller, products } });
}));

// ── GET /api/sellers/:id/products ──
router.get('/:id/products', asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const total = db.prepare('SELECT COUNT(*) as count FROM products WHERE sellerId = ? AND isActive = 1').get(req.params.id).count;
    const products = db.prepare('SELECT * FROM products WHERE sellerId = ? AND isActive = 1 ORDER BY createdAt DESC LIMIT ? OFFSET ?').all(req.params.id, limit, skip);
    return res.json({
      success: true,
      data: products.map(p => ({ ...p, _id: p.id, images: JSON.parse(p.images || '[]') })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  }

  const total = await Product.countDocuments({ sellerId: req.params.id, isActive: true });
  const products = await Product.find({ sellerId: req.params.id, isActive: true }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
  res.json({ success: true, data: products, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

// ── PUT /api/sellers/:id/verify — Admin only ──
router.put('/:id/verify', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { isVerified, isTrusted } = req.body;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('UPDATE sellers SET isVerified = ?, isTrusted = ? WHERE id = ?')
      .run(isVerified ? 1 : 0, isTrusted ? 1 : 0, req.params.id);
    const seller = db.prepare('SELECT * FROM sellers WHERE id = ?').get(req.params.id);
    return res.json({ success: true, data: { ...seller, _id: seller.id } });
  }

  const seller = await Seller.findByIdAndUpdate(req.params.id, { isVerified, isTrusted }, { new: true });
  if (!seller) return res.status(404).json({ success: false, message: 'Seller not found' });
  res.json({ success: true, data: seller });
}));

export default router;
