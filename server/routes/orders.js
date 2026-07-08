// ======================== ORDER ROUTES ========================
import { Router } from 'express';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/admin.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Generate tracking number: MKT-XXXXXX
function generateTrackingNumber() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'MKT-';
  for (let i = 0; i < 6; i++) result += chars[Math.floor(Math.random() * chars.length)];
  return result;
}

// ── POST /api/orders — Create order from cart or direct buy ──
router.post('/', protect, asyncHandler(async (req, res) => {
  let { shippingAddress, items: directItems, totalPrice: directTotal, paymentMethod = 'chapa', promoCode, fromCart } = req.body;

  // Accept shippingAddress as string OR object
  if (!shippingAddress) {
    return res.status(400).json({ success: false, message: 'Shipping address is required' });
  }
  // Normalize: if it's a string, convert to object
  if (typeof shippingAddress === 'string') {
    const parts = shippingAddress.split(',').map(s => s.trim());
    shippingAddress = { street: parts[0] || 'N/A', city: parts[parts.length - 1] || 'Addis Ababa', subCity: parts[1] || '' };
  }
  if (!shippingAddress.street && !shippingAddress.city) {
    shippingAddress = { street: 'N/A', city: 'Addis Ababa' };
  }

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    let items;

    // Buy Now: direct items provided
    if (directItems && directItems.length > 0) {
      items = directItems;
    } else {
      // Cart checkout
      const cart = db.prepare('SELECT * FROM carts WHERE userId = ?').get(req.user.id);
      if (!cart || JSON.parse(cart.items || '[]').length === 0) {
        return res.status(400).json({ success: false, message: 'Cart is empty' });
      }
      items = JSON.parse(cart.items);
    }

    const enrichedItems = items.map(item => {
      const product = db.prepare('SELECT name, images, price FROM products WHERE id = ?').get(item.productId);
      return { ...item, name: product?.name || 'Product', image: product?.images ? JSON.parse(product.images)[0] : '', price: product?.price || item.price };
    });

    const totalPrice = directTotal || enrichedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shippingPrice = totalPrice > 2750 ? 0 : 350;
    const trackingNumber = generateTrackingNumber();
    const id = uuidv4();
    const statusHistory = [{ status: 'pending', date: new Date().toISOString(), note: 'Order placed' }];

    db.prepare('INSERT INTO orders (id, userId, items, shippingAddress, paymentMethod, totalPrice, shippingPrice, trackingNumber, statusHistory) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(id, req.user.id, JSON.stringify(enrichedItems), JSON.stringify(shippingAddress), paymentMethod, totalPrice + shippingPrice, shippingPrice, trackingNumber, JSON.stringify(statusHistory));

    // Update stock
    for (const item of items) {
      db.prepare('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?').run(item.quantity || 1, item.productId);
    }

    // Clear cart only if cart checkout
    if (fromCart || !directItems) {
      db.prepare('DELETE FROM carts WHERE userId = ?').run(req.user.id);
    }

    // Create notification for user
    const notifId = uuidv4();
    db.prepare('INSERT INTO notifications (id, userId, type, title, message, link) VALUES (?,?,?,?,?,?)')
      .run(notifId, req.user.id, 'order', '🎉 Order Placed!', `Your order #${trackingNumber} has been placed successfully! We'll notify you when it's confirmed.`, '/orders');
    try {
      const { sendUserNotification } = await import('../socket/index.js');
      sendUserNotification(req.user.id, { type: 'order', title: '🎉 Order Placed!', message: `Order #${trackingNumber} placed!` });
    } catch {}

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    return res.status(201).json({
      success: true,
      data: { ...order, _id: id, items: enrichedItems, shippingAddress, statusHistory },
    });
  }

  // MongoDB
  let items;

  if (directItems && directItems.length > 0) {
    items = directItems;
  } else {
    const cart = await Cart.findOne({ userId: req.user.id });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }
    items = cart.items;
  }

  const enrichedItems = [];
  for (const item of items) {
    const product = await Product.findById(item.productId);
    if (product) {
      enrichedItems.push({
        productId: item.productId, name: product.name,
        image: product.images?.[0] || '', price: product.price, quantity: item.quantity || 1,
      });
      product.stock = Math.max(0, product.stock - (item.quantity || 1));
      await product.save();
    } else {
      // Product not found in DB — use data from request
      enrichedItems.push({
        productId: item.productId, name: 'Product', image: '', price: item.price, quantity: item.quantity || 1,
      });
    }
  }

  const totalPrice = directTotal || enrichedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const shippingPrice = totalPrice > 2750 ? 0 : 350;

  const order = await Order.create({
    userId: req.user.id, items: enrichedItems, shippingAddress, paymentMethod,
    totalPrice: totalPrice + shippingPrice, shippingPrice,
    trackingNumber: generateTrackingNumber(),
    statusHistory: [{ status: 'pending', date: new Date(), note: 'Order placed' }],
  });

  // Clear cart only for cart checkout
  if (fromCart || !directItems) {
    await Cart.findOneAndDelete({ userId: req.user.id });
  }

  res.status(201).json({ success: true, data: order });
}));

// ── GET /api/orders — User's orders ──
router.get('/', protect, asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const total = db.prepare('SELECT COUNT(*) as count FROM orders WHERE userId = ?').get(req.user.id).count;
    const orders = db.prepare('SELECT * FROM orders WHERE userId = ? ORDER BY createdAt DESC LIMIT ? OFFSET ?').all(req.user.id, limit, skip);
    return res.json({
      success: true,
      data: orders.map(o => ({ ...o, _id: o.id, items: JSON.parse(o.items || '[]'), shippingAddress: JSON.parse(o.shippingAddress || '{}'), statusHistory: JSON.parse(o.statusHistory || '[]') })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  }

  const total = await Order.countDocuments({ userId: req.user.id });
  const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
  res.json({ success: true, data: orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

// ── GET /api/orders/:id ──
router.get('/:id', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const order = db.prepare('SELECT * FROM orders WHERE id = ? AND userId = ?').get(req.params.id, req.user.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    return res.json({
      success: true,
      data: { ...order, _id: order.id, items: JSON.parse(order.items || '[]'), shippingAddress: JSON.parse(order.shippingAddress || '{}'), statusHistory: JSON.parse(order.statusHistory || '[]'), paymentResult: JSON.parse(order.paymentResult || 'null') },
    });
  }

  const order = await Order.findOne({ _id: req.params.id, userId: req.user.id }).lean();
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  res.json({ success: true, data: order });
}));

// ── PUT /api/orders/:id/status — Admin update ──
router.put('/:id/status', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    const history = JSON.parse(order.statusHistory || '[]');
    const statusNote = note || (status === 'confirmed' ? '✅ Your order has been confirmed by admin!' : `Status changed to ${status}`);
    history.push({ status, date: new Date().toISOString(), note: statusNote });

    const updates = { status, statusHistory: JSON.stringify(history) };
    if (status === 'delivered') { updates.deliveredAt = new Date().toISOString(); }

    db.prepare("UPDATE orders SET status = ?, statusHistory = ?, deliveredAt = ?, updatedAt = datetime('now') WHERE id = ?")
      .run(status, updates.statusHistory, updates.deliveredAt || order.deliveredAt, req.params.id);

    // Create notification for the user
    const notifId = uuidv4();
    const statusEmojis = { confirmed: '✅', processing: '⚙️', shipped: '🚚', delivered: '📦', cancelled: '❌' };
    const emoji = statusEmojis[status] || '📋';
    const notifTitle = `${emoji} Order ${status.charAt(0).toUpperCase() + status.slice(1)}!`;
    const notifMsg = `Your order #${order.trackingNumber || req.params.id.slice(-8)} has been ${status} by admin.`;
    db.prepare('INSERT INTO notifications (id, userId, type, title, message, link) VALUES (?,?,?,?,?,?)')
      .run(notifId, order.userId, 'order', notifTitle, notifMsg, '/orders');

    // Send real-time notification via socket
    const { sendUserNotification } = await import('../socket/index.js');
    sendUserNotification(order.userId, { type: 'order', title: notifTitle, message: notifMsg });

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    return res.json({ success: true, data: { ...updated, _id: updated.id, statusHistory: JSON.parse(updated.statusHistory || '[]') } });
  }

  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  order.status = status;
  order.statusHistory.push({ status, date: new Date(), note: note || `Status changed to ${status}` });
  if (status === 'delivered') order.deliveredAt = new Date();
  await order.save();

  res.json({ success: true, data: order });
}));

// ── GET /api/orders/:id/track ──
router.get('/:id/track', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const order = db.prepare('SELECT id, status, trackingNumber, statusHistory, createdAt FROM orders WHERE id = ? AND userId = ?').get(req.params.id, req.user.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    return res.json({
      success: true,
      data: { trackingNumber: order.trackingNumber, status: order.status, statusHistory: JSON.parse(order.statusHistory || '[]'), createdAt: order.createdAt },
    });
  }

  const order = await Order.findOne({ _id: req.params.id, userId: req.user.id })
    .select('trackingNumber status statusHistory createdAt').lean();
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  res.json({ success: true, data: order });
}));

export default router;
