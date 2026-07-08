// ======================== CATEGORY ROUTES ========================
import { Router } from 'express';
import Category from '../models/Category.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';

const router = Router();

// ── GET /api/categories ──
router.get('/', asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const categories = db.prepare('SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category = c.name AND p.isActive = 1) as productCount FROM categories c ORDER BY c.name').all();
    return res.json({ success: true, data: categories.map(c => ({ ...c, _id: c.id })) });
  }
  const categories = await Category.find().sort({ name: 1 }).lean();
  res.json({ success: true, data: categories });
}));

export default router;
