// ======================== REVIEW ROUTES ========================
import { Router } from 'express';
import Review from '../models/Review.js';
import Product from '../models/Product.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// ── POST /api/reviews/:productId ──
router.post('/:productId', protect, asyncHandler(async (req, res) => {
  const { rating, title, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
  }

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const existing = db.prepare('SELECT id FROM reviews WHERE userId = ? AND productId = ?').get(req.user.id, req.params.productId);
    if (existing) return res.status(400).json({ success: false, message: 'You already reviewed this product' });

    const id = uuidv4();
    db.prepare('INSERT INTO reviews (id, userId, productId, rating, title, comment) VALUES (?,?,?,?,?,?)')
      .run(id, req.user.id, req.params.productId, rating, title || '', comment || '');

    // Update product average rating
    const stats = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as count FROM reviews WHERE productId = ?').get(req.params.productId);
    db.prepare('UPDATE products SET averageRating = ?, numReviews = ? WHERE id = ?')
      .run(Math.round(stats.avg * 10) / 10, stats.count, req.params.productId);

    const review = db.prepare('SELECT r.*, u.fullName as userName FROM reviews r JOIN users u ON r.userId = u.id WHERE r.id = ?').get(id);
    return res.status(201).json({ success: true, data: { ...review, _id: review.id } });
  }

  const existing = await Review.findOne({ userId: req.user.id, productId: req.params.productId });
  if (existing) return res.status(400).json({ success: false, message: 'You already reviewed this product' });

  const review = await Review.create({ userId: req.user.id, productId: req.params.productId, rating, title, comment });

  // Update product average
  const stats = await Review.aggregate([
    { $match: { productId: review.productId } },
    { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  if (stats.length > 0) {
    await Product.findByIdAndUpdate(req.params.productId, {
      averageRating: Math.round(stats[0].avgRating * 10) / 10,
      numReviews: stats[0].count,
    });
  }

  res.status(201).json({ success: true, data: review });
}));

// ── GET /api/reviews/:productId ──
router.get('/:productId', asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const total = db.prepare('SELECT COUNT(*) as count FROM reviews WHERE productId = ?').get(req.params.productId).count;
    const reviews = db.prepare('SELECT r.*, u.fullName as userName, u.avatar as userAvatar FROM reviews r JOIN users u ON r.userId = u.id WHERE r.productId = ? ORDER BY r.createdAt DESC LIMIT ? OFFSET ?')
      .all(req.params.productId, limit, skip);
    return res.json({
      success: true,
      data: reviews.map(r => ({ ...r, _id: r.id, user: { fullName: r.userName, avatar: r.userAvatar } })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  }

  const total = await Review.countDocuments({ productId: req.params.productId });
  const reviews = await Review.find({ productId: req.params.productId })
    .populate('userId', 'fullName avatar')
    .sort({ createdAt: -1 }).skip(skip).limit(limit).lean();

  res.json({
    success: true,
    data: reviews.map(r => ({ ...r, user: r.userId })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}));

// ── DELETE /api/reviews/:id ──
router.delete('/:id', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const review = db.prepare('SELECT * FROM reviews WHERE id = ? AND userId = ?').get(req.params.id, req.user.id);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
    db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id);
    // Recalc
    const stats = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as count FROM reviews WHERE productId = ?').get(review.productId);
    db.prepare('UPDATE products SET averageRating = ?, numReviews = ? WHERE id = ?')
      .run(stats.avg ? Math.round(stats.avg * 10) / 10 : 0, stats.count, review.productId);
    return res.json({ success: true, message: 'Review deleted' });
  }

  const review = await Review.findOne({ _id: req.params.id, userId: req.user.id });
  if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
  const productId = review.productId;
  await review.deleteOne();
  // Recalculate
  const stats = await Review.aggregate([
    { $match: { productId } },
    { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.findByIdAndUpdate(productId, {
    averageRating: stats[0]?.avgRating ? Math.round(stats[0].avgRating * 10) / 10 : 0,
    numReviews: stats[0]?.count || 0,
  });
  res.json({ success: true, message: 'Review deleted' });
}));

export default router;
