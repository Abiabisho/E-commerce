// ======================== CART ROUTES ========================
import { Router } from 'express';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// ── GET /api/cart ──
router.get('/', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const cart = db.prepare('SELECT * FROM carts WHERE userId = ?').get(req.user.id);
    if (!cart) return res.json({ success: true, data: { items: [], totalPrice: 0 } });
    const items = JSON.parse(cart.items || '[]');
    // Enrich items with product data
    const enriched = items.map(item => {
      const product = db.prepare('SELECT name, images, category, price, stock FROM products WHERE id = ?').get(item.productId);
      return { ...item, product: product ? { ...product, images: JSON.parse(product.images || '[]') } : null };
    });
    return res.json({ success: true, data: { items: enriched, totalPrice: cart.totalPrice } });
  }

  const cart = await Cart.findOne({ userId: req.user.id }).populate('items.productId', 'name images category price stock').lean();
  if (!cart) return res.json({ success: true, data: { items: [], totalPrice: 0 } });
  res.json({ success: true, data: cart });
}));

// ── POST /api/cart — Add item ──
router.post('/', protect, asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const product = db.prepare('SELECT id, price FROM products WHERE id = ?').get(productId);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    let cart = db.prepare('SELECT * FROM carts WHERE userId = ?').get(req.user.id);
    let items = cart ? JSON.parse(cart.items || '[]') : [];

    const existingIdx = items.findIndex(i => i.productId === productId);
    if (existingIdx >= 0) {
      items[existingIdx].quantity += quantity;
    } else {
      items.push({ productId, quantity, price: product.price });
    }

    const totalPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

    if (cart) {
      db.prepare("UPDATE carts SET items = ?, totalPrice = ?, updatedAt = datetime('now') WHERE userId = ?")
        .run(JSON.stringify(items), totalPrice, req.user.id);
    } else {
      db.prepare('INSERT INTO carts (id, userId, items, totalPrice) VALUES (?,?,?,?)')
        .run(uuidv4(), req.user.id, JSON.stringify(items), totalPrice);
    }

    return res.json({ success: true, data: { items, totalPrice } });
  }

  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

  let cart = await Cart.findOne({ userId: req.user.id });
  if (!cart) cart = new Cart({ userId: req.user.id, items: [] });

  const existingIdx = cart.items.findIndex(i => i.productId.toString() === productId);
  if (existingIdx >= 0) {
    cart.items[existingIdx].quantity += quantity;
  } else {
    cart.items.push({ productId, quantity, price: product.price });
  }

  cart.totalPrice = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  await cart.save();

  res.json({ success: true, data: cart });
}));

// ── PUT /api/cart/:productId — Update quantity ──
router.put('/:productId', protect, asyncHandler(async (req, res) => {
  const { quantity } = req.body;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const cart = db.prepare('SELECT * FROM carts WHERE userId = ?').get(req.user.id);
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

    let items = JSON.parse(cart.items || '[]');
    const idx = items.findIndex(i => i.productId === req.params.productId);
    if (idx < 0) return res.status(404).json({ success: false, message: 'Item not in cart' });

    if (quantity <= 0) items.splice(idx, 1);
    else items[idx].quantity = quantity;

    const totalPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    db.prepare("UPDATE carts SET items = ?, totalPrice = ?, updatedAt = datetime('now') WHERE userId = ?")
      .run(JSON.stringify(items), totalPrice, req.user.id);

    return res.json({ success: true, data: { items, totalPrice } });
  }

  const cart = await Cart.findOne({ userId: req.user.id });
  if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

  const idx = cart.items.findIndex(i => i.productId.toString() === req.params.productId);
  if (idx < 0) return res.status(404).json({ success: false, message: 'Item not in cart' });

  if (quantity <= 0) cart.items.splice(idx, 1);
  else cart.items[idx].quantity = quantity;

  cart.totalPrice = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  await cart.save();
  res.json({ success: true, data: cart });
}));

// ── DELETE /api/cart/:productId — Remove item ──
router.delete('/:productId', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const cart = db.prepare('SELECT * FROM carts WHERE userId = ?').get(req.user.id);
    if (!cart) return res.json({ success: true, data: { items: [], totalPrice: 0 } });
    let items = JSON.parse(cart.items || '[]');
    items = items.filter(i => i.productId !== req.params.productId);
    const totalPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    db.prepare("UPDATE carts SET items = ?, totalPrice = ?, updatedAt = datetime('now') WHERE userId = ?")
      .run(JSON.stringify(items), totalPrice, req.user.id);
    return res.json({ success: true, data: { items, totalPrice } });
  }

  const cart = await Cart.findOne({ userId: req.user.id });
  if (!cart) return res.json({ success: true, data: { items: [], totalPrice: 0 } });
  cart.items = cart.items.filter(i => i.productId.toString() !== req.params.productId);
  cart.totalPrice = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  await cart.save();
  res.json({ success: true, data: cart });
}));

// ── DELETE /api/cart — Clear cart ──
router.delete('/', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('DELETE FROM carts WHERE userId = ?').run(req.user.id);
    return res.json({ success: true, data: { items: [], totalPrice: 0 } });
  }
  await Cart.findOneAndDelete({ userId: req.user.id });
  res.json({ success: true, data: { items: [], totalPrice: 0 } });
}));

export default router;
