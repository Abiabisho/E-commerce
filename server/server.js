// ======================== MAIN SERVER ENTRY POINT ========================
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'http';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = createServer(app);

// ── Import utilities ──
import logger from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { initSocket } from './socket/index.js';
import initCronJobs from './cron/index.js';
import { setDbType } from './config/dbAdapter.js';

// ── Import routes ──
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import productRoutes from './routes/products.js';
import sellerRoutes from './routes/sellers.js';
import reviewRoutes from './routes/reviews.js';
import categoryRoutes from './routes/categories.js';
import cartRoutes from './routes/cart.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payments.js';
import chatRoutes from './routes/chat.js';
import notificationRoutes from './routes/notifications.js';
import adminRoutes from './routes/admin.js';
import adRoutes from './routes/ads.js';
import wishlistRoutes from './routes/wishlist.js';

// ══════════════ MIDDLEWARE ══════════════
app.use(cors({
  origin: function(origin, callback) {
    const allowed = (process.env.CLIENT_URL || 'http://localhost:5173,http://localhost:5174').split(',');
    if (!origin || allowed.some(o => o.trim() === origin)) {
      callback(null, true);
    } else {
      callback(null, true); // Allow all origins in dev
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));
app.use(generalLimiter);

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ══════════════ API ROUTES ══════════════
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sellers', sellerRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ads', adRoutes);
app.use('/api/wishlist', wishlistRoutes);

// ── Health check ──
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Merkato Store API is running 🚀',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    dbType: process.env.DB_TYPE || 'sqlite',
  });
});

// ── 404 handler ──
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ── Global error handler ──
app.use(errorHandler);

// ══════════════ DATABASE & START ══════════════
async function startServer() {
  const PORT = process.env.PORT || 5000;
  let dbType = process.env.DB_TYPE || 'sqlite';

  try {
    // Import all Mongoose models so they register with mongoose before adapter uses them
    await Promise.all([
      import('./models/User.js'),
      import('./models/Product.js'),
      import('./models/Order.js'),
      import('./models/Cart.js'),
      import('./models/Category.js'),
      import('./models/Review.js'),
      import('./models/Chat.js'),
      import('./models/Notification.js'),
      import('./models/Seller.js'),
      import('./models/Wishlist.js'),
      import('./models/Address.js'),
      import('./models/Report.js'),
    ]);

    logger.info('🔍 Checking MongoDB availability...');
    const { default: connectMongoDB } = await import('./config/db.js');
    const mongoConnected = await connectMongoDB();

    if (mongoConnected) {
      logger.info('✅ MongoDB connection successful! Running server in MONGODB mode.');
      dbType = 'mongodb';
    } else {
      logger.warn('⚠️ MongoDB connection failed. Falling back to SQLite...');
      dbType = 'sqlite';
      const { initSQLite } = await import('./config/sqlite.js');
      await initSQLite();
      logger.info('💾 SQLite initialized! Running server in SQLITE mode.');
    }

    setDbType(dbType);

    // Initialize Socket.io
    initSocket(server);

    // Initialize Cron Jobs
    initCronJobs();

    server.listen(PORT, () => {
      logger.info(`
╔══════════════════════════════════════════════════╗
║                                                  ║
║   🏪 Merkato Store API Server                   ║
║   📡 Running on: http://localhost:${PORT}          ║
║   🗄️  Database: ${dbType.toUpperCase().padEnd(32)}║
║   🔌 Socket.io: Ready                           ║
║   ⏰ Cron Jobs: Active                           ║
║   📝 API Docs: http://localhost:${PORT}/api/health ║
║                                                  ║
╚══════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

export default app;
