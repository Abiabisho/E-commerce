// ======================== SQLITE SETUP (sql.js — pure WebAssembly) ========================
// Uses sql.js instead of better-sqlite3 to avoid native compilation.
// Provides a compatibility wrapper matching better-sqlite3's API so all
// existing routes work unchanged: db.prepare(sql).get(), .all(), .run(), db.exec()

import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'data', 'merkato.db');

let db = null;
let wrappedDb = null;

/**
 * Compatibility wrapper that makes sql.js behave like better-sqlite3.
 * Routes use: db.prepare(sql).get(...params), .all(...params), .run(...params)
 */
class SQLiteWrapper {
  constructor(database) {
    this._db = database;
  }

  prepare(sql) {
    const database = this._db;
    return {
      /**
       * Returns a single row as an object, or undefined if no match.
       */
      get(...params) {
        try {
          const stmt = database.prepare(sql);
          if (params.length > 0) stmt.bind(params);
          const result = stmt.step() ? stmt.getAsObject() : undefined;
          stmt.free();
          return result;
        } catch (error) {
          logger.error(`SQLite GET error: ${sql}`, error.message);
          throw error;
        }
      },

      /**
       * Returns all matching rows as an array of objects.
       */
      all(...params) {
        try {
          const stmt = database.prepare(sql);
          if (params.length > 0) stmt.bind(params);
          const rows = [];
          while (stmt.step()) {
            rows.push(stmt.getAsObject());
          }
          stmt.free();
          return rows;
        } catch (error) {
          logger.error(`SQLite ALL error: ${sql}`, error.message);
          throw error;
        }
      },

      /**
       * Executes a statement (INSERT/UPDATE/DELETE). Returns { changes }.
       */
      run(...params) {
        try {
          const stmt = database.prepare(sql);
          if (params.length > 0) stmt.bind(params);
          stmt.step();
          stmt.free();
          const changes = database.getRowsModified();
          // Auto-save after writes
          _saveDatabase();
          return { changes };
        } catch (error) {
          logger.error(`SQLite RUN error: ${sql}`, error.message);
          throw error;
        }
      },
    };
  }

  /**
   * Execute raw SQL (multiple statements).
   */
  exec(sql) {
    try {
      this._db.run(sql);
      _saveDatabase();
    } catch (error) {
      logger.error(`SQLite EXEC error`, error.message);
      throw error;
    }
  }

  /**
   * Pragma support (no-op for sql.js, WAL not applicable).
   */
  pragma(value) {
    try {
      this._db.run(`PRAGMA ${value}`);
    } catch {
      // Some pragmas don't work in sql.js, that's ok
    }
  }

  /**
   * Transaction wrapper.
   */
  transaction(fn) {
    const self = this;
    return function (...args) {
      self._db.run('BEGIN TRANSACTION');
      try {
        const result = fn(...args);
        self._db.run('COMMIT');
        _saveDatabase();
        return result;
      } catch (error) {
        self._db.run('ROLLBACK');
        throw error;
      }
    };
  }
}

// Debounced save to prevent excessive disk writes
let saveTimeout = null;
function _saveDatabase() {
  if (!db) return;
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    try {
      const data = db.export();
      const buffer = Buffer.from(data);
      // Ensure data dir exists
      const dir = path.dirname(DB_PATH);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(DB_PATH, buffer);
    } catch (error) {
      logger.error('SQLite save error:', error.message);
    }
  }, 100);
}

// Force save (used on shutdown)
function forceSave() {
  if (!db) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DB_PATH, buffer);
  } catch (error) {
    logger.error('SQLite force save error:', error.message);
  }
}

export async function initSQLite() {
  try {
    const SQL = await initSqlJs();

    // Load existing database or create new one
    if (fs.existsSync(DB_PATH)) {
      const fileBuffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(fileBuffer);
      logger.info('📦 Loaded existing SQLite database');
    } else {
      db = new SQL.Database();
      logger.info('📦 Created new SQLite database');
    }

    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    // Create tables
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        fullName TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        phone TEXT,
        avatar TEXT,
        isVerified INTEGER DEFAULT 0,
        refreshToken TEXT,
        wizardCompleted INTEGER DEFAULT 0,
        wizardData TEXT,
        resetPasswordToken TEXT,
        resetPasswordExpire TEXT,
        createdAt TEXT DEFAULT (datetime('now')),
        updatedAt TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS addresses (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        fullName TEXT NOT NULL,
        street TEXT NOT NULL,
        city TEXT NOT NULL,
        region TEXT,
        postalCode TEXT,
        phone TEXT,
        isDefault INTEGER DEFAULT 0,
        label TEXT DEFAULT 'home',
        createdAt TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS sellers (
        id TEXT PRIMARY KEY,
        userId TEXT,
        storeName TEXT NOT NULL,
        storeDescription TEXT,
        logo TEXT,
        rating REAL DEFAULT 0,
        totalSales INTEGER DEFAULT 0,
        isVerified INTEGER DEFAULT 0,
        isTrusted INTEGER DEFAULT 0,
        location TEXT,
        phone TEXT,
        email TEXT,
        joinDate TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (userId) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        icon TEXT,
        image TEXT,
        description TEXT,
        productCount INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        price REAL NOT NULL,
        oldPrice REAL,
        category TEXT NOT NULL,
        images TEXT,
        stock INTEGER DEFAULT 0,
        sellerId TEXT,
        numReviews INTEGER DEFAULT 0,
        averageRating REAL DEFAULT 0,
        tags TEXT,
        isActive INTEGER DEFAULT 1,
        createdAt TEXT DEFAULT (datetime('now')),
        updatedAt TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (sellerId) REFERENCES sellers(id)
      );

      CREATE TABLE IF NOT EXISTS reviews (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        productId TEXT NOT NULL,
        rating INTEGER NOT NULL,
        title TEXT,
        comment TEXT,
        images TEXT,
        isVerifiedPurchase INTEGER DEFAULT 0,
        createdAt TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (userId) REFERENCES users(id),
        FOREIGN KEY (productId) REFERENCES products(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS carts (
        id TEXT PRIMARY KEY,
        userId TEXT UNIQUE NOT NULL,
        items TEXT NOT NULL,
        totalPrice REAL DEFAULT 0,
        updatedAt TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (userId) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        items TEXT NOT NULL,
        shippingAddress TEXT NOT NULL,
        paymentMethod TEXT,
        paymentResult TEXT,
        totalPrice REAL NOT NULL,
        taxPrice REAL DEFAULT 0,
        shippingPrice REAL DEFAULT 0,
        status TEXT DEFAULT 'pending',
        statusHistory TEXT,
        trackingNumber TEXT,
        chapaTransactionRef TEXT,
        isPaid INTEGER DEFAULT 0,
        paidAt TEXT,
        deliveredAt TEXT,
        createdAt TEXT DEFAULT (datetime('now')),
        updatedAt TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (userId) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS chats (
        id TEXT PRIMARY KEY,
        participants TEXT NOT NULL,
        productId TEXT,
        lastMessage TEXT,
        lastMessageAt TEXT DEFAULT (datetime('now')),
        createdAt TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        chatId TEXT NOT NULL,
        sender TEXT NOT NULL,
        text TEXT NOT NULL,
        isRead INTEGER DEFAULT 0,
        createdAt TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (chatId) REFERENCES chats(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        message TEXT,
        isRead INTEGER DEFAULT 0,
        link TEXT,
        createdAt TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS wishlists (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        productId TEXT NOT NULL,
        createdAt TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (userId) REFERENCES users(id),
        FOREIGN KEY (productId) REFERENCES products(id),
        UNIQUE(userId, productId)
      );
    `);

    // Create indexes
    try {
      db.run('CREATE INDEX IF NOT EXISTS idx_products_category ON products(category)');
      db.run('CREATE INDEX IF NOT EXISTS idx_products_seller ON products(sellerId)');
      db.run('CREATE INDEX IF NOT EXISTS idx_products_price ON products(price)');
      db.run('CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(userId)');
      db.run('CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(productId)');
      db.run('CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(userId)');
      db.run('CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages(chatId)');
    } catch {
      // Indexes may already exist
    }

    // Add restricted column if not exists (migration)
    try {
      db.run('ALTER TABLE users ADD COLUMN restricted INTEGER DEFAULT 0');
    } catch {
      // Column already exists
    }

    wrappedDb = new SQLiteWrapper(db);

    // Save to disk
    forceSave();

    // Save on process exit
    process.on('exit', forceSave);
    process.on('SIGINT', () => { forceSave(); process.exit(0); });

    logger.info('✅ SQLite database initialized');
    return wrappedDb;
  } catch (error) {
    logger.error('SQLite init error:', error);
    throw error;
  }
}

export function getSQLiteDB() {
  return wrappedDb;
}

export default { initSQLite, getSQLiteDB };
