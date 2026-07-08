// ======================== DATABASE ADAPTER ========================
// Unified interface for MongoDB and SQLite operations.
// Routes use this adapter so they work with either database seamlessly.

import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { getSQLiteDB } from './sqlite.js';
import logger from '../utils/logger.js';

let dbType = 'mongodb'; // 'mongodb' or 'sqlite'

export function setDbType(type) {
  dbType = type;
  logger.info(`📦 Database adapter set to: ${type}`);
}

export function getDbType() {
  return dbType;
}

// Explicit collection → Mongoose model name mapping
const MODEL_MAP = {
  users: 'User',
  products: 'Product',
  orders: 'Order',
  carts: 'Cart',
  categories: 'Category',
  reviews: 'Review',
  chats: 'Chat',
  notifications: 'Notification',
  sellers: 'Seller',
  wishlists: 'Wishlist',
  addresses: 'Address',
  reports: 'Report',
};

function getModel(collection) {
  const name = MODEL_MAP[collection] || collection.charAt(0).toUpperCase() + collection.slice(1, -1);
  return mongoose.model(name);
}

// ── SQLite Helpers ──

function sqliteFind(table, query = {}, options = {}) {
  const db = getSQLiteDB();
  let sql = `SELECT * FROM ${table}`;
  const params = [];
  const conditions = [];

  for (const [key, value] of Object.entries(query)) {
    if (value && typeof value === 'object') {
      if (value.$gte !== undefined) { conditions.push(`${key} >= ?`); params.push(value.$gte); }
      if (value.$lte !== undefined) { conditions.push(`${key} <= ?`); params.push(value.$lte); }
      if (value.$in && Array.isArray(value.$in)) {
        conditions.push(`${key} IN (${value.$in.map(() => '?').join(',')})`);
        params.push(...value.$in);
      }
      if (value.$regex) {
        conditions.push(`${key} LIKE ?`);
        params.push(`%${value.$regex}%`);
      }
    } else {
      conditions.push(`${key} = ?`);
      params.push(value);
    }
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  if (options.sort) {
    const sortParts = [];
    for (const [key, dir] of Object.entries(options.sort)) {
      sortParts.push(`${key} ${dir === -1 ? 'DESC' : 'ASC'}`);
    }
    sql += ' ORDER BY ' + sortParts.join(', ');
  }

  if (options.limit) {
    sql += ' LIMIT ?';
    params.push(options.limit);
  }

  if (options.skip) {
    sql += ' OFFSET ?';
    params.push(options.skip);
  }

  const rows = db.prepare(sql).all(...params);
  // Parse JSON fields
  return rows.map(row => parseJsonFields(row, table));
}

function sqliteFindOne(table, query) {
  const results = sqliteFind(table, query, { limit: 1 });
  return results[0] || null;
}

function sqliteCreate(table, data) {
  const db = getSQLiteDB();
  const id = data.id || uuidv4();
  const entry = { id, ...data };

  // Stringify any objects/arrays for SQLite storage
  const processed = {};
  for (const [key, value] of Object.entries(entry)) {
    if (Array.isArray(value) || (value && typeof value === 'object' && !(value instanceof Date))) {
      processed[key] = JSON.stringify(value);
    } else {
      processed[key] = value;
    }
  }

  const keys = Object.keys(processed);
  const placeholders = keys.map(() => '?').join(', ');
  const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`;

  try {
    db.prepare(sql).run(...Object.values(processed));
    return { id, ...data, _id: id };
  } catch (error) {
    logger.error(`SQLite create error in ${table}:`, error.message);
    throw error;
  }
}

function sqliteUpdate(table, query, data) {
  const db = getSQLiteDB();
  const setParts = [];
  const setParams = [];

  for (const [key, value] of Object.entries(data)) {
    setParts.push(`${key} = ?`);
    if (Array.isArray(value) || (value && typeof value === 'object' && !(value instanceof Date))) {
      setParams.push(JSON.stringify(value));
    } else {
      setParams.push(value);
    }
  }

  // Add updatedAt
  setParts.push('updatedAt = ?');
  setParams.push(new Date().toISOString());

  const conditions = [];
  const whereParams = [];
  for (const [key, value] of Object.entries(query)) {
    conditions.push(`${key} = ?`);
    whereParams.push(value);
  }

  const sql = `UPDATE ${table} SET ${setParts.join(', ')} WHERE ${conditions.join(' AND ')}`;
  db.prepare(sql).run(...setParams, ...whereParams);

  return sqliteFindOne(table, query);
}

function sqliteDelete(table, query) {
  const db = getSQLiteDB();
  const conditions = [];
  const params = [];
  for (const [key, value] of Object.entries(query)) {
    conditions.push(`${key} = ?`);
    params.push(value);
  }
  const sql = `DELETE FROM ${table} WHERE ${conditions.join(' AND ')}`;
  const result = db.prepare(sql).run(...params);
  return { deletedCount: result.changes };
}

function sqliteCount(table, query = {}) {
  const db = getSQLiteDB();
  let sql = `SELECT COUNT(*) as count FROM ${table}`;
  const params = [];
  const conditions = [];

  for (const [key, value] of Object.entries(query)) {
    if (value && typeof value === 'object') {
      if (value.$regex) {
        conditions.push(`${key} LIKE ?`);
        params.push(`%${value.$regex}%`);
      }
    } else {
      conditions.push(`${key} = ?`);
      params.push(value);
    }
  }

  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  return db.prepare(sql).get(...params).count;
}

function parseJsonFields(row, table) {
  if (!row) return row;
  const jsonFields = {
    products: ['images', 'tags'],
    carts: ['items'],
    orders: ['items', 'shippingAddress', 'paymentResult', 'statusHistory'],
    chats: ['participants'],
    reviews: ['images'],
  };

  const fields = jsonFields[table] || [];
  const parsed = { ...row, _id: row.id };

  for (const field of fields) {
    if (parsed[field] && typeof parsed[field] === 'string') {
      try { parsed[field] = JSON.parse(parsed[field]); } catch { /* keep as string */ }
    }
  }

  return parsed;
}

// ── Exported Adapter ──

const dbAdapter = {
  async find(collection, query = {}, options = {}) {
    if (dbType === 'sqlite') {
      return sqliteFind(collection, query, options);
    }
    // MongoDB
    const Model = getModel(collection);
    let q = Model.find(query);
    if (options.sort) q = q.sort(options.sort);
    if (options.skip) q = q.skip(options.skip);
    if (options.limit) q = q.limit(options.limit);
    if (options.populate) q = q.populate(options.populate);
    if (options.select) q = q.select(options.select);
    return q.lean();
  },

  async findOne(collection, query, options = {}) {
    if (dbType === 'sqlite') {
      return sqliteFindOne(collection, query);
    }
    const Model = getModel(collection);
    let q = Model.findOne(query);
    if (options.populate) q = q.populate(options.populate);
    if (options.select) q = q.select(options.select);
    return q.lean();
  },

  async create(collection, data) {
    if (dbType === 'sqlite') {
      return sqliteCreate(collection, data);
    }
    const Model = getModel(collection);
    const doc = await Model.create(data);
    return doc.toObject();
  },

  async update(collection, query, data) {
    if (dbType === 'sqlite') {
      return sqliteUpdate(collection, query, data);
    }
    const Model = getModel(collection);
    return Model.findOneAndUpdate(query, data, { new: true }).lean();
  },

  async delete(collection, query) {
    if (dbType === 'sqlite') {
      return sqliteDelete(collection, query);
    }
    const Model = getModel(collection);
    return Model.deleteOne(query);
  },

  async count(collection, query = {}) {
    if (dbType === 'sqlite') {
      return sqliteCount(collection, query);
    }
    const Model = getModel(collection);
    return Model.countDocuments(query);
  },
};

export default dbAdapter;
