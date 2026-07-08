// ======================== PRODUCT ROUTES ========================
import { Router } from 'express';
import Product from '../models/Product.js';
import Seller from '../models/Seller.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/admin.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { upload, processImages } from '../middleware/upload.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';

const router = Router();

// ── GET /api/products — List with pagination, filtering, sorting, search ──
router.get('/', asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const { category, minPrice, maxPrice, seller, rating, search, sort: sortParam } = req.query;

  // Build sort
  let sort = { createdAt: -1 };
  if (sortParam === 'price_asc') sort = { price: 1 };
  else if (sortParam === 'price_desc') sort = { price: -1 };
  else if (sortParam === 'popular') sort = { numReviews: -1 };
  else if (sortParam === 'rating') sort = { averageRating: -1 };
  else if (sortParam === 'newest') sort = { createdAt: -1 };

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    let sql = 'SELECT p.*, s.storeName as sellerName, s.isVerified as sellerVerified, s.isTrusted as sellerTrusted FROM products p LEFT JOIN sellers s ON p.sellerId = s.id WHERE p.isActive = 1';
    const params = [];

    if (category) { sql += ' AND p.category = ?'; params.push(category); }
    if (minPrice) { sql += ' AND p.price >= ?'; params.push(parseFloat(minPrice)); }
    if (maxPrice) { sql += ' AND p.price <= ?'; params.push(parseFloat(maxPrice)); }
    if (seller) { sql += ' AND p.sellerId = ?'; params.push(seller); }
    if (rating) { sql += ' AND p.averageRating >= ?'; params.push(parseFloat(rating)); }
    if (search) { sql += ' AND (p.name LIKE ? OR p.description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    // Count
    const countSql = sql.replace('SELECT p.*, s.storeName as sellerName, s.isVerified as sellerVerified, s.isTrusted as sellerTrusted', 'SELECT COUNT(*) as count');
    const total = db.prepare(countSql).get(...params).count;

    // Sort
    const sortKey = Object.keys(sort)[0];
    const sortDir = Object.values(sort)[0] === -1 ? 'DESC' : 'ASC';
    sql += ` ORDER BY p.${sortKey} ${sortDir} LIMIT ? OFFSET ?`;
    params.push(limit, skip);

    const products = db.prepare(sql).all(...params).map(p => ({
      ...p, _id: p.id,
      images: p.images ? JSON.parse(p.images) : [],
      tags: p.tags ? JSON.parse(p.tags) : [],
      seller: { storeName: p.sellerName, isVerified: !!p.sellerVerified, isTrusted: !!p.sellerTrusted },
    }));

    return res.json({
      success: true,
      data: products,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  }

  // MongoDB
  const query = { isActive: true };
  if (category) query.category = category;
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = parseFloat(minPrice);
    if (maxPrice) query.price.$lte = parseFloat(maxPrice);
  }
  if (seller) query.sellerId = seller;
  if (rating) query.averageRating = { $gte: parseFloat(rating) };
  if (search) query.$text = { $search: search };

  const total = await Product.countDocuments(query);
  const products = await Product.find(query)
    .populate('sellerId', 'storeName isVerified isTrusted logo rating')
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .lean();

  // Map sellerId to seller for frontend consistency
  const mapped = products.map(p => ({
    ...p,
    seller: p.sellerId ? { storeName: p.sellerId.storeName, isVerified: p.sellerId.isVerified, isTrusted: p.sellerId.isTrusted, logo: p.sellerId.logo, rating: p.sellerId.rating, _id: p.sellerId._id } : null,
  }));

  res.json({
    success: true,
    data: mapped,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}));

// ── GET /api/products/:id — Single product ──
router.get('/:id', asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const product = db.prepare('SELECT p.*, s.storeName, s.isVerified as sellerVerified, s.isTrusted as sellerTrusted, s.rating as sellerRating, s.logo as sellerLogo, s.location as sellerLocation, s.totalSales FROM products p LEFT JOIN sellers s ON p.sellerId = s.id WHERE p.id = ?').get(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    return res.json({
      success: true,
      data: {
        ...product, _id: product.id,
        images: product.images ? JSON.parse(product.images) : [],
        tags: product.tags ? JSON.parse(product.tags) : [],
        seller: {
          _id: product.sellerId, storeName: product.storeName,
          isVerified: !!product.sellerVerified, isTrusted: !!product.sellerTrusted,
          rating: product.sellerRating, logo: product.sellerLogo,
          location: product.sellerLocation, totalSales: product.totalSales,
        },
      },
    });
  }

  const product = await Product.findById(req.params.id)
    .populate('sellerId', 'storeName isVerified isTrusted logo rating location totalSales email phone')
    .lean();
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

  res.json({
    success: true,
    data: { ...product, seller: product.sellerId },
  });
}));

// ── POST /api/products — Create (seller/admin) ──
router.post('/', protect, authorize('seller', 'admin'), upload.array('images', 5), processImages, asyncHandler(async (req, res) => {
  const { name, description, price, oldPrice, category, stock, tags } = req.body;

  if (!name || !description || !price || !category) {
    return res.status(400).json({ success: false, message: 'Name, description, price, and category are required' });
  }

  const images = req.imageUrls && req.imageUrls.length > 0
    ? req.imageUrls
    : (req.body.images ? (Array.isArray(req.body.images) ? req.body.images : [req.body.images]) : []);

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const { v4: uuidv4 } = await import('uuid');
    const id = uuidv4();
    const seller = db.prepare('SELECT id FROM sellers WHERE userId = ?').get(req.user.id);
    db.prepare('INSERT INTO products (id, name, description, price, oldPrice, category, images, stock, sellerId, tags) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(id, name, description, parseFloat(price), oldPrice ? parseFloat(oldPrice) : null, category, JSON.stringify(images), parseInt(stock) || 50, seller?.id || null, JSON.stringify(tags ? tags.split(',').map(t => t.trim()) : []));
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    return res.status(201).json({ success: true, data: { ...product, _id: id, images: JSON.parse(product.images || '[]') } });
  }

  const seller = await Seller.findOne({ userId: req.user.id });
  const product = await Product.create({
    name, description, price: parseFloat(price), oldPrice: oldPrice ? parseFloat(oldPrice) : undefined,
    category, images, stock: parseInt(stock) || 50, sellerId: seller?._id,
    tags: tags ? tags.split(',').map(t => t.trim()) : [],
  });
  res.status(201).json({ success: true, data: product });
}));

// ── PUT /api/products/:id — Update ──
router.put('/:id', protect, authorize('seller', 'admin'), asyncHandler(async (req, res) => {
  const updates = req.body;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const fields = Object.entries(updates).filter(([k]) => !['id', '_id'].includes(k)).map(([k]) => `${k} = ?`).join(', ');
    const values = Object.entries(updates).filter(([k]) => !['id', '_id'].includes(k)).map(([, v]) => Array.isArray(v) ? JSON.stringify(v) : v);
    if (fields) {
      db.prepare(`UPDATE products SET ${fields}, updatedAt = datetime('now') WHERE id = ?`).run(...values, req.params.id);
    }
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    return res.json({ success: true, data: { ...product, images: JSON.parse(product.images || '[]') } });
  }

  const product = await Product.findByIdAndUpdate(req.params.id, updates, { new: true });
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, data: product });
}));

// ── DELETE /api/products/:id ──
router.delete('/:id', protect, authorize('seller', 'admin'), asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    return res.json({ success: true, message: 'Product deleted' });
  }
  await Product.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Product deleted' });
}));

export default router;
