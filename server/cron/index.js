// ======================== CRON JOBS ========================
// Scheduled tasks: FAST order tracking, promotional notifications, FOMO, low stock.

import cron from 'node-cron';
import logger from '../utils/logger.js';
import { broadcastFomo, sendUserNotification } from '../socket/index.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import { v4 as uuidv4 } from 'uuid';

// Ethiopian cities for FOMO
const cities = ['Addis Ababa', 'Dire Dawa', 'Hawassa', 'Bahir Dar', 'Adama', 'Mekelle', 'Jimma', 'Gondar', 'Harar', 'Dessie', 'Debre Berhan', 'Jijiga', 'Nekemte', 'Arba Minch', 'Shashamane'];

// Ethiopian location checkpoints for delivery tracking
const DELIVERY_CHECKPOINTS = [
  '📦 Package picked up from warehouse',
  '🏭 Arrived at sorting center — Merkato Hub',
  '🚛 In transit — left Merkato distribution center',
  '📍 Arrived at local hub — 4 Kilo',
  '🛵 Out for delivery — your area',
  '✅ Delivered to your address!',
];

// Promotional notification templates
const PROMO_NOTIFICATIONS = [
  { title: '🔥 Big Friday Sale!', message: 'Up to 50% OFF on Electronics! Don\'t miss out — today only!', type: 'promo' },
  { title: '🎉 Flash Deal Alert!', message: 'Habesha Kemis now only 2,499 ETB! Limited stock!', type: 'promo' },
  { title: '💰 New Discount!', message: 'Use code MERKATO2026 for 10% OFF your next order!', type: 'promo' },
  { title: '🆕 Just Arrived!', message: 'New products added! Check out the latest in Fashion & Beauty.', type: 'promo' },
  { title: '⚡ Lightning Deal!', message: 'Gaming Keyboard only 1,899 ETB for the next 2 hours!', type: 'promo' },
  { title: '🎁 Free Shipping!', message: 'Orders over 2,750 ETB get FREE shipping. Shop now!', type: 'promo' },
  { title: '👑 Premium Picks', message: 'Our top-rated products are on sale! Up to 35% OFF.', type: 'promo' },
  { title: '🏷️ Weekend Special', message: 'Extra 15% OFF everything with code WELCOME! Ends Sunday.', type: 'promo' },
  { title: '📦 Merkato Exclusive', message: 'Ethiopian Silver Cross Pendant — handcrafted, only 3 left!', type: 'promo' },
  { title: '🌟 Customer Favorite', message: 'Charcoal Face Wash is trending! Over 200 sold this week.', type: 'promo' },
];

// Helper: create notification in DB + send via socket
async function createNotification(userId, title, message, type = 'system', link = '') {
  try {
    if (getDbType() === 'sqlite') {
      const db = getSQLiteDB();
      const id = uuidv4();
      db.prepare('INSERT INTO notifications (id, userId, type, title, message, link) VALUES (?,?,?,?,?,?)')
        .run(id, userId, type, title, message, link);
    } else {
      const Notification = (await import('../models/Notification.js')).default;
      await Notification.create({ userId, type, title, message, link });
    }
    sendUserNotification(userId, { type, title, message });
  } catch (err) {
    logger.error('Create notification error:', err.message);
  }
}

// Helper: get all user IDs
function getAllUserIds() {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    return db.prepare('SELECT id FROM users').all().map(u => u.id);
  }
  return []; // MongoDB handled separately
}

export function initCronJobs() {
  // ── FOMO Notifications — Every 3 minutes ──
  cron.schedule('*/3 * * * *', async () => {
    try {
      let product;
      if (getDbType() === 'sqlite') {
        const db = getSQLiteDB();
        const products = db.prepare('SELECT id, name, price, images, category FROM products WHERE isActive = 1 ORDER BY RANDOM() LIMIT 1').all();
        if (products.length > 0) {
          product = products[0];
          product.images = JSON.parse(product.images || '[]');
        }
      } else {
        const Product = (await import('../models/Product.js')).default;
        const count = await Product.countDocuments({ isActive: true });
        if (count > 0) {
          const random = Math.floor(Math.random() * count);
          product = await Product.findOne({ isActive: true }).skip(random).lean();
        }
      }

      if (product) {
        const city = cities[Math.floor(Math.random() * cities.length)];
        const minutesAgo = Math.floor(Math.random() * 10) + 1;
        broadcastFomo({
          type: 'fomo',
          productName: product.name,
          productImage: product.images?.[0] || '',
          city,
          timeAgo: `${minutesAgo} min ago`,
          message: `Someone in ${city} just bought ${product.name}`,
        });
        logger.debug(`FOMO broadcast: ${product.name} — ${city}`);
      }
    } catch (error) {
      logger.error('FOMO cron error:', error);
    }
  });

  // ── 🔥 FAST Order Tracking — Every 1 minute (TEST MODE) ──
  // Orders progress quickly so users can see the full delivery experience
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      if (getDbType() === 'sqlite') {
        const db = getSQLiteDB();

        // Confirmed → Processing (after 1 min)
        const confirmed = db.prepare("SELECT id, statusHistory, userId, trackingNumber FROM orders WHERE status = 'confirmed'").all();
        for (const order of confirmed) {
          const history = JSON.parse(order.statusHistory || '[]');
          history.push({ status: 'processing', date: now.toISOString(), note: '🏭 Order is being prepared at our warehouse' });
          db.prepare("UPDATE orders SET status = 'processing', statusHistory = ?, updatedAt = datetime('now') WHERE id = ?")
            .run(JSON.stringify(history), order.id);
          await createNotification(order.userId, '⚙️ Order Processing', `Your order #${order.trackingNumber} is being prepared!`, 'order', `/orders`);
        }

        // Processing → Shipped (after 1 min)
        const processing = db.prepare("SELECT id, statusHistory, userId, trackingNumber FROM orders WHERE status = 'processing'").all();
        for (const order of processing) {
          const history = JSON.parse(order.statusHistory || '[]');
          const lastUpdate = history.length > 0 ? new Date(history[history.length - 1].date) : new Date(0);
          if (now - lastUpdate < 60000) continue; // Wait at least 1 minute

          history.push({ status: 'shipped', date: now.toISOString(), note: '🚛 Your order has left Merkato warehouse!' });
          db.prepare("UPDATE orders SET status = 'shipped', statusHistory = ?, updatedAt = datetime('now') WHERE id = ?")
            .run(JSON.stringify(history), order.id);
          await createNotification(order.userId, '🚚 Order Shipped!', `Your order #${order.trackingNumber} is on its way! Track your delivery.`, 'order', `/orders`);
        }

        // Shipped → Live tracking updates + delivered
        const shipped = db.prepare("SELECT id, statusHistory, userId, trackingNumber FROM orders WHERE status = 'shipped'").all();
        for (const order of shipped) {
          const history = JSON.parse(order.statusHistory || '[]');
          const shippedEntry = history.find(h => h.status === 'shipped');
          if (!shippedEntry) continue;

          const shippedTime = new Date(shippedEntry.date);
          const minutesSinceShipped = Math.floor((now - shippedTime) / 60000);

          // Add checkpoint updates every minute
          const checkpointIndex = Math.min(minutesSinceShipped, DELIVERY_CHECKPOINTS.length - 1);
          const existingCheckpoints = history.filter(h => h.status === 'in_transit' || h.status === 'delivered').length;

          if (checkpointIndex > existingCheckpoints && checkpointIndex < DELIVERY_CHECKPOINTS.length - 1) {
            const checkpoint = DELIVERY_CHECKPOINTS[checkpointIndex];
            history.push({ status: 'in_transit', date: now.toISOString(), note: checkpoint });
            db.prepare("UPDATE orders SET statusHistory = ?, updatedAt = datetime('now') WHERE id = ?")
              .run(JSON.stringify(history), order.id);
            await createNotification(order.userId, '📍 Delivery Update', `${checkpoint} — Order #${order.trackingNumber}`, 'order', `/orders`);
          }

          // Deliver after all checkpoints (5+ minutes)
          if (minutesSinceShipped >= DELIVERY_CHECKPOINTS.length - 1 && !history.find(h => h.status === 'delivered')) {
            history.push({ status: 'delivered', date: now.toISOString(), note: DELIVERY_CHECKPOINTS[DELIVERY_CHECKPOINTS.length - 1] });
            db.prepare("UPDATE orders SET status = 'delivered', statusHistory = ?, deliveredAt = datetime('now'), updatedAt = datetime('now') WHERE id = ?")
              .run(JSON.stringify(history), order.id);
            await createNotification(order.userId, '✅ Order Delivered!', `Your order #${order.trackingNumber} has been delivered! Enjoy your purchase!`, 'order', `/orders`);
          }
        }
      } else {
        // MongoDB
        const Order = (await import('../models/Order.js')).default;

        const confirmed = await Order.find({ status: 'confirmed' });
        for (const order of confirmed) {
          order.status = 'processing';
          order.statusHistory.push({ status: 'processing', date: now, note: '🏭 Order is being prepared' });
          await order.save();
          await createNotification(order.userId.toString(), '⚙️ Order Processing', `Your order is being prepared!`, 'order');
        }

        const processing = await Order.find({ status: 'processing' });
        for (const order of processing) {
          const last = order.statusHistory[order.statusHistory.length - 1];
          if (now - new Date(last.date) < 60000) continue;
          order.status = 'shipped';
          order.statusHistory.push({ status: 'shipped', date: now, note: '🚛 Order shipped from warehouse!' });
          await order.save();
          await createNotification(order.userId.toString(), '🚚 Order Shipped!', 'Your order is on its way!', 'order');
        }

        const shipped = await Order.find({ status: 'shipped' });
        for (const order of shipped) {
          const shippedEntry = order.statusHistory.find(h => h.status === 'shipped');
          if (!shippedEntry) continue;
          const mins = Math.floor((now - new Date(shippedEntry.date)) / 60000);
          const existing = order.statusHistory.filter(h => h.status === 'in_transit' || h.status === 'delivered').length;
          const idx = Math.min(mins, DELIVERY_CHECKPOINTS.length - 1);

          if (idx > existing && idx < DELIVERY_CHECKPOINTS.length - 1) {
            order.statusHistory.push({ status: 'in_transit', date: now, note: DELIVERY_CHECKPOINTS[idx] });
            await order.save();
            await createNotification(order.userId.toString(), '📍 Delivery Update', DELIVERY_CHECKPOINTS[idx], 'order');
          }

          if (mins >= DELIVERY_CHECKPOINTS.length - 1 && !order.statusHistory.find(h => h.status === 'delivered')) {
            order.status = 'delivered';
            order.deliveredAt = now;
            order.statusHistory.push({ status: 'delivered', date: now, note: DELIVERY_CHECKPOINTS[DELIVERY_CHECKPOINTS.length - 1] });
            await order.save();
            await createNotification(order.userId.toString(), '✅ Order Delivered!', 'Your order has been delivered!', 'order');
          }
        }
      }
    } catch (error) {
      logger.error('Fast tracking cron error:', error.message);
    }
  });

  // ── 🎉 Promotional Notifications — Every 4 minutes ──
  cron.schedule('*/4 * * * *', async () => {
    try {
      const promo = PROMO_NOTIFICATIONS[Math.floor(Math.random() * PROMO_NOTIFICATIONS.length)];
      if (getDbType() === 'sqlite') {
        const db = getSQLiteDB();
        const users = db.prepare('SELECT id FROM users').all();
        for (const user of users) {
          await createNotification(user.id, promo.title, promo.message, promo.type);
        }
        logger.debug(`Promo notification sent to ${users.length} users: ${promo.title}`);
      } else {
        const User = (await import('../models/User.js')).default;
        const users = await User.find({}).select('_id').lean();
        for (const user of users) {
          await createNotification(user._id.toString(), promo.title, promo.message, promo.type);
        }
        logger.debug(`Promo notification sent to ${users.length} users: ${promo.title}`);
      }
    } catch (error) {
      logger.error('Promo notification cron error:', error.message);
    }
  });

  // ── Low Stock Alerts — Every 12 hours ──
  cron.schedule('0 */12 * * *', async () => {
    try {
      let lowStockProducts;
      if (getDbType() === 'sqlite') {
        const db = getSQLiteDB();
        lowStockProducts = db.prepare('SELECT name, stock FROM products WHERE stock < 5 AND isActive = 1').all();
      } else {
        const Product = (await import('../models/Product.js')).default;
        lowStockProducts = await Product.find({ stock: { $lt: 5 }, isActive: true }).select('name stock').lean();
      }

      if (lowStockProducts.length > 0) {
        logger.warn(`⚠️ Low stock alert: ${lowStockProducts.length} products`);
        if (getDbType() === 'sqlite') {
          const db = getSQLiteDB();
          const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all();
          for (const admin of admins) {
            await createNotification(admin.id, '⚠️ Low Stock Alert', `${lowStockProducts.length} products running low.`, 'stock');
          }
        }
      }
    } catch (error) {
      logger.error('Low stock cron error:', error);
    }
  });

  logger.info('⏰ Cron jobs initialized (FAST tracking mode — 1 min intervals)');
}

export default initCronJobs;
