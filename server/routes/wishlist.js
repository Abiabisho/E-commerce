// ======================== WISHLIST ROUTES ========================
import { Router } from 'express';
import Wishlist from '../models/Wishlist.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// ── GET /api/wishlist ──
router.get('/', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const items = db.prepare('SELECT w.id as wishlistId, p.id as _id, p.name, p.price, p.images, p.category, p.averageRating FROM wishlists w JOIN products p ON w.productId = p.id WHERE w.userId = ? ORDER BY w.createdAt DESC').all(req.user.id);
    return res.json({
      success: true,
      data: items.map(i => ({
        ...i,
        id: i._id,
        images: JSON.parse(i.images || '[]')
      })),
    });
  }

  const items = await Wishlist.find({ userId: req.user.id }).populate('productId', 'name price images category averageRating').sort({ createdAt: -1 }).lean();
  const products = items.filter(i => i.productId).map(i => ({
    ...i.productId,
    id: i.productId._id,
    wishlistId: i._id
  }));
  res.json({ success: true, data: products });
}));

// ── POST /api/wishlist/:productId ──
router.post('/:productId', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const existing = db.prepare('SELECT id FROM wishlists WHERE userId = ? AND productId = ?').get(req.user.id, req.params.productId);
    if (existing) return res.json({ success: true, message: 'Already in wishlist' });
    db.prepare('INSERT INTO wishlists (id, userId, productId) VALUES (?,?,?)').run(uuidv4(), req.user.id, req.params.productId);
    return res.status(201).json({ success: true, message: 'Added to wishlist' });
  }

  const existing = await Wishlist.findOne({ userId: req.user.id, productId: req.params.productId });
  if (existing) return res.json({ success: true, message: 'Already in wishlist' });
  await Wishlist.create({ userId: req.user.id, productId: req.params.productId });
  res.status(201).json({ success: true, message: 'Added to wishlist' });
}));

// ── DELETE /api/wishlist/:productId ──
router.delete('/:productId', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('DELETE FROM wishlists WHERE userId = ? AND productId = ?').run(req.user.id, req.params.productId);
    return res.json({ success: true, message: 'Removed from wishlist' });
  }
  await Wishlist.findOneAndDelete({ userId: req.user.id, productId: req.params.productId });
  res.json({ success: true, message: 'Removed from wishlist' });
}));

export default router;
