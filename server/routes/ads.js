// ======================== AD POSTING ROUTES ========================
// Allows registered users to post product ads with strict form validation.
// Images are auto-watermarked with "Merkato.com".
import { Router } from 'express';
import { body } from 'express-validator';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/admin.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { upload, processImages } from '../middleware/upload.js';
import validate from '../middleware/validate.js';
import Product from '../models/Product.js';
import Seller from '../models/Seller.js';
import User from '../models/User.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Ad posting validators — strict, ALL fields required
const adValidator = [
  body('name').trim().notEmpty().withMessage('Product name is required').isLength({ min: 10 }).withMessage('Product name must be at least 10 characters'),
  body('description').trim().notEmpty().withMessage('Description is required').isLength({ min: 50 }).withMessage('Description must be at least 50 characters'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('price').notEmpty().withMessage('Price is required').isFloat({ min: 1 }).withMessage('Price must be greater than 0'),
  body('stock').notEmpty().withMessage('Stock quantity is required').isInt({ min: 1 }).withMessage('Stock must be at least 1'),
  body('location').trim().notEmpty().withMessage('Location/address is required'),
];

// ── POST /api/ads/apply — Apply to become a seller ──
router.post('/apply', protect, asyncHandler(async (req, res) => {
  const { storeName, storeDescription, phone, location } = req.body;

  if (!storeName || !storeDescription || !phone || !location) {
    return res.status(400).json({ success: false, message: 'All fields are required: storeName, storeDescription, phone, location' });
  }

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const existing = db.prepare('SELECT id FROM sellers WHERE userId = ?').get(req.user.id);
    if (existing) return res.status(400).json({ success: false, message: 'You already have a seller account' });

    const id = uuidv4();
    db.prepare('INSERT INTO sellers (id, userId, storeName, storeDescription, phone, location, email) VALUES (?,?,?,?,?,?,?)')
      .run(id, req.user.id, storeName, storeDescription, phone, location, req.user.email);
    db.prepare("UPDATE users SET role = 'seller' WHERE id = ?").run(req.user.id);

    return res.status(201).json({ success: true, message: 'Seller account created! You can now post ads.', data: { sellerId: id } });
  }

  const existing = await Seller.findOne({ userId: req.user.id });
  if (existing) return res.status(400).json({ success: false, message: 'You already have a seller account' });

  const seller = await Seller.create({ userId: req.user.id, storeName, storeDescription, phone, location, email: req.user.email });
  await User.findByIdAndUpdate(req.user.id, { role: 'seller' });

  res.status(201).json({ success: true, message: 'Seller account created! You can now post ads.', data: { sellerId: seller._id } });
}));

// ── POST /api/ads/post — Post a product ad (strict validation) ──
router.post('/post', protect, authorize('seller', 'admin'), upload.array('images', 5), processImages, adValidator, validate, asyncHandler(async (req, res) => {
  const { name, description, price, oldPrice, category, stock, tags, location } = req.body;

  // Must have at least 2 images
  const images = req.imageUrls && req.imageUrls.length > 0
    ? req.imageUrls
    : (req.body.existingImages ? JSON.parse(req.body.existingImages) : []);

  if (images.length < 2) {
    return res.status(400).json({ success: false, message: 'At least 2 product images are required' });
  }

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const seller = db.prepare('SELECT id FROM sellers WHERE userId = ?').get(req.user.id);
    if (!seller) return res.status(403).json({ success: false, message: 'You must be a registered seller' });

    const id = uuidv4();
    db.prepare('INSERT INTO products (id, name, description, price, oldPrice, category, images, stock, sellerId, tags) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(id, name, description, parseFloat(price), oldPrice ? parseFloat(oldPrice) : null, category, JSON.stringify(images), parseInt(stock), seller.id, JSON.stringify(tags ? tags.split(',').map(t => t.trim()) : []));

    return res.status(201).json({ success: true, message: 'Ad posted successfully! Images have been watermarked.', data: { id } });
  }

  const seller = await Seller.findOne({ userId: req.user.id });
  if (!seller) return res.status(403).json({ success: false, message: 'You must be a registered seller' });

  const product = await Product.create({
    name, description, price: parseFloat(price), oldPrice: oldPrice ? parseFloat(oldPrice) : undefined,
    category, images, stock: parseInt(stock), sellerId: seller._id,
    tags: tags ? tags.split(',').map(t => t.trim()) : [],
  });

  res.status(201).json({ success: true, message: 'Ad posted successfully! Images have been watermarked.', data: product });
}));

// ── GET /api/ads/my-listings ──
router.get('/my-listings', protect, authorize('seller', 'admin'), asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const seller = db.prepare('SELECT id FROM sellers WHERE userId = ?').get(req.user.id);
    if (!seller) return res.json({ success: true, data: [] });
    const products = db.prepare('SELECT * FROM products WHERE sellerId = ? ORDER BY createdAt DESC').all(seller.id);
    return res.json({ success: true, data: products.map(p => ({ ...p, _id: p.id, images: JSON.parse(p.images || '[]') })) });
  }

  const seller = await Seller.findOne({ userId: req.user.id });
  if (!seller) return res.json({ success: true, data: [] });
  const products = await Product.find({ sellerId: seller._id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: products });
}));

// ── PUT /api/ads/:id — Edit own listing ──
router.put('/:id', protect, authorize('seller', 'admin'), asyncHandler(async (req, res) => {
  const updates = req.body;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const seller = db.prepare('SELECT id FROM sellers WHERE userId = ?').get(req.user.id);
    const product = db.prepare('SELECT * FROM products WHERE id = ? AND sellerId = ?').get(req.params.id, seller?.id);
    if (!product) return res.status(404).json({ success: false, message: 'Listing not found or unauthorized' });

    const fields = Object.entries(updates).filter(([k]) => !['id', '_id', 'sellerId'].includes(k));
    const setStr = fields.map(([k]) => `${k} = ?`).join(', ');
    const values = fields.map(([, v]) => Array.isArray(v) ? JSON.stringify(v) : v);
    if (setStr) db.prepare(`UPDATE products SET ${setStr}, updatedAt = datetime('now') WHERE id = ?`).run(...values, req.params.id);

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    return res.json({ success: true, data: { ...updated, _id: updated.id, images: JSON.parse(updated.images || '[]') } });
  }

  const seller = await Seller.findOne({ userId: req.user.id });
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, sellerId: seller?._id },
    updates, { new: true }
  );
  if (!product) return res.status(404).json({ success: false, message: 'Listing not found or unauthorized' });
  res.json({ success: true, data: product });
}));

// ── DELETE /api/ads/:id ──
router.delete('/:id', protect, authorize('seller', 'admin'), asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const seller = db.prepare('SELECT id FROM sellers WHERE userId = ?').get(req.user.id);
    db.prepare('DELETE FROM products WHERE id = ? AND sellerId = ?').run(req.params.id, seller?.id);
    return res.json({ success: true, message: 'Listing deleted' });
  }

  const seller = await Seller.findOne({ userId: req.user.id });
  await Product.findOneAndDelete({ _id: req.params.id, sellerId: seller?._id });
  res.json({ success: true, message: 'Listing deleted' });
}));

export default router;
