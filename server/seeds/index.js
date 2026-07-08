// ======================== SEED RUNNER ========================
// Seeds database with sellers, products, categories, and admin user.
// Supports both MongoDB and SQLite.

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import sellersData from './sellers.js';
import productsData from './products.js';
import categoriesData from './categories.js';
import logger from '../utils/logger.js';

async function seedDatabase() {
  logger.info('🌱 Detecting database for seeding...');
  const { connectMongoDB } = await import('../config/db.js');
  const mongoConnected = await connectMongoDB();
  let dbType = 'sqlite';

  if (mongoConnected) {
    logger.info('🌱 MongoDB is online. Seeding MongoDB...');
    dbType = 'mongodb';
    await seedMongoDB();
  } else {
    logger.info('🌱 MongoDB offline. Seeding SQLite database...');
    await seedSQLite();
  }

  logger.info(`✅ Database (${dbType}) seeded successfully!`);
  process.exit(0);
}

async function seedMongoDB() {
  const User = (await import('../models/User.js')).default;
  const Seller = (await import('../models/Seller.js')).default;
  const Product = (await import('../models/Product.js')).default;
  const Category = (await import('../models/Category.js')).default;

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Seller.deleteMany({}),
    Product.deleteMany({}),
    Category.deleteMany({}),
  ]);
  logger.info('  Cleared existing data');

  // Create admin user
  const adminUser = await User.create({
    fullName: 'Admin User',
    email: 'admin@merkato.et',
    password: 'Admin@123',
    role: 'admin',
    isVerified: true,
    wizardCompleted: true,
  });
  logger.info(`  Admin user created: admin@merkato.et / Admin@123`);

  // Create a test buyer user
  await User.create({
    fullName: 'Test Buyer',
    email: 'buyer@merkato.et',
    password: 'Buyer@123',
    role: 'user',
    isVerified: true,
    wizardCompleted: false,
  });
  logger.info(`  Test buyer created: buyer@merkato.et / Buyer@123`);

  // Seed categories
  await Category.insertMany(categoriesData);
  logger.info(`  ${categoriesData.length} categories seeded`);

  // Seed sellers (create user for each, then seller)
  const sellerDocs = [];
  for (let i = 0; i < sellersData.length; i++) {
    const s = sellersData[i];
    const user = await User.create({
      fullName: s.storeName.split(' ').slice(0, 2).join(' '),
      email: s.email,
      password: 'Seller@123',
      role: 'seller',
      isVerified: true,
      wizardCompleted: true,
    });

    const seller = await Seller.create({
      userId: user._id,
      storeName: s.storeName,
      storeDescription: s.storeDescription,
      rating: s.rating,
      totalSales: s.totalSales,
      isVerified: s.isVerified,
      isTrusted: s.isTrusted,
      location: s.location,
      phone: s.phone,
      email: s.email,
    });
    sellerDocs.push(seller);
  }
  logger.info(`  ${sellerDocs.length} sellers seeded`);

  // Seed products
  const productDocs = productsData.map(p => ({
    name: p.name,
    description: p.description,
    price: p.price,
    oldPrice: p.oldPrice,
    category: p.category,
    images: p.images,
    stock: p.stock,
    sellerId: sellerDocs[p.sellerIndex % sellerDocs.length]._id,
    tags: p.tags,
    averageRating: (Math.random() * 2 + 3).toFixed(1),
    numReviews: Math.floor(Math.random() * 50) + 5,
  }));
  await Product.insertMany(productDocs);
  logger.info(`  ${productDocs.length} products seeded`);

  // Update category product counts
  for (const cat of categoriesData) {
    const count = await Product.countDocuments({ category: cat.name });
    await Category.updateOne({ name: cat.name }, { productCount: count });
  }
}

async function seedSQLite() {
  const { initSQLite, getSQLiteDB } = await import('../config/sqlite.js');
  await initSQLite();
  const db = getSQLiteDB();

  // Clear existing data
  db.exec('DELETE FROM products');
  db.exec('DELETE FROM sellers');
  db.exec('DELETE FROM categories');
  db.exec('DELETE FROM users');
  db.exec('DELETE FROM notifications');
  db.exec('DELETE FROM carts');
  db.exec('DELETE FROM orders');
  db.exec('DELETE FROM reviews');
  db.exec('DELETE FROM wishlists');
  try { db.exec('DELETE FROM chats'); db.exec('DELETE FROM messages'); } catch {}
  logger.info('  Cleared existing data');

  // Create admin user
  const adminId = uuidv4();
  const salt = await bcrypt.genSalt(12);
  const adminHash = await bcrypt.hash('Admin@123', salt);
  db.prepare("INSERT INTO users (id, fullName, email, password, role, isVerified, wizardCompleted) VALUES (?,?,?,?,?,?,?)")
    .run(adminId, 'Admin User', 'admin@merkato.et', adminHash, 'admin', 1, 1);
  logger.info('  Admin: admin@merkato.et / Admin@123');

  // Create test buyer
  const buyerId = uuidv4();
  const buyerHash = await bcrypt.hash('Buyer@123', salt);
  db.prepare("INSERT INTO users (id, fullName, email, password, role, isVerified, wizardCompleted) VALUES (?,?,?,?,?,?,?)")
    .run(buyerId, 'Test Buyer', 'buyer@merkato.et', buyerHash, 'user', 1, 0);
  logger.info('  Buyer: buyer@merkato.et / Buyer@123');

  // Seed categories
  const catInsert = db.prepare('INSERT INTO categories (id, name, slug, icon, description) VALUES (?,?,?,?,?)');
  for (const cat of categoriesData) {
    catInsert.run(uuidv4(), cat.name, cat.slug, cat.icon, cat.description);
  }
  logger.info(`  ${categoriesData.length} categories seeded`);

  // Seed sellers
  const sellerIds = [];
  const sellerHash = await bcrypt.hash('Seller@123', salt);
  const sellerUserInsert = db.prepare("INSERT INTO users (id, fullName, email, password, role, isVerified, wizardCompleted) VALUES (?,?,?,?,?,?,?)");
  const sellerInsert = db.prepare("INSERT INTO sellers (id, userId, storeName, storeDescription, rating, totalSales, isVerified, isTrusted, location, phone, email) VALUES (?,?,?,?,?,?,?,?,?,?,?)");

  const insertSellers = db.transaction(() => {
    for (const s of sellersData) {
      const userId = uuidv4();
      const sellerId = uuidv4();
      sellerUserInsert.run(userId, s.storeName.split(' ').slice(0, 2).join(' '), s.email, sellerHash, 'seller', 1, 1);
      sellerInsert.run(sellerId, userId, s.storeName, s.storeDescription, s.rating, s.totalSales, s.isVerified ? 1 : 0, s.isTrusted ? 1 : 0, s.location, s.phone, s.email);
      sellerIds.push(sellerId);
    }
  });
  insertSellers();
  logger.info(`  ${sellerIds.length} sellers seeded`);

  // Seed products
  const prodInsert = db.prepare("INSERT INTO products (id, name, description, price, oldPrice, category, images, stock, sellerId, tags, averageRating, numReviews) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)");
  const insertProducts = db.transaction(() => {
    for (const p of productsData) {
      prodInsert.run(
        uuidv4(), p.name, p.description, p.price, p.oldPrice || null,
        p.category, JSON.stringify(p.images), p.stock,
        sellerIds[p.sellerIndex % sellerIds.length],
        JSON.stringify(p.tags),
        parseFloat((Math.random() * 2 + 3).toFixed(1)),
        Math.floor(Math.random() * 50) + 5
      );
    }
  });
  insertProducts();
  logger.info(`  ${productsData.length} products seeded`);

  // Update category product counts
  for (const cat of categoriesData) {
    const count = db.prepare('SELECT COUNT(*) as count FROM products WHERE category = ?').get(cat.name).count;
    db.prepare('UPDATE categories SET productCount = ? WHERE name = ?').run(count, cat.name);
  }
}

seedDatabase().catch((err) => {
  logger.error('Seed failed:', err);
  process.exit(1);
});
