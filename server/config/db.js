// ======================== MONGODB CONNECTION ========================
// Attempts to connect to MongoDB. Returns connection status.
// If MongoDB is unavailable, the app falls back to SQLite.

import mongoose from 'mongoose';
import logger from '../utils/logger.js';

let isConnected = false;

export async function connectMongoDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/merkato_store';

  try {
    mongoose.set('strictQuery', false);
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, // Fail fast if MongoDB not available
    });

    isConnected = true;
    logger.info(`✅ MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    logger.warn(`⚠️ MongoDB unavailable: ${error.message}`);
    logger.info('🔄 Falling back to SQLite...');
    return false;
  }
}

export function isMongoConnected() {
  return isConnected;
}

export default connectMongoDB;
