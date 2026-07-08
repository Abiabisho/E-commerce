// ======================== AUTH ROUTES ========================
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import validate from '../middleware/validate.js';
import { registerValidator, loginValidator, forgotPasswordValidator, resetPasswordValidator } from '../validators/authValidator.js';
import { sendPasswordResetEmail } from '../utils/email.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger.js';

const router = Router();

// Helper: generate tokens
function generateAccessToken(user) {
  return jwt.sign(
    { id: user._id || user.id, email: user.email, role: user.role, fullName: user.fullName },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '15m' }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { id: user._id || user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' }
  );
}

// ── POST /api/auth/register ──
router.post('/register', authLimiter, registerValidator, validate, asyncHandler(async (req, res) => {
  const { fullName, email, password, phone } = req.body;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);
    const id = uuidv4();
    db.prepare('INSERT INTO users (id, fullName, email, password, phone) VALUES (?, ?, ?, ?, ?)')
      .run(id, fullName, email.toLowerCase(), hashedPassword, phone || '');

    const user = { id, _id: id, fullName, email: email.toLowerCase(), role: 'user' };
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    db.prepare('UPDATE users SET refreshToken = ? WHERE id = ?').run(refreshToken, id);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: {
        user: { id, fullName, email: email.toLowerCase(), role: 'user', phone },
        accessToken,
        refreshToken,
      },
    });
  }

  // MongoDB
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return res.status(400).json({ success: false, message: 'Email already registered' });
  }

  const user = await User.create({ fullName, email, password, phone });
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshToken = refreshToken;
  await user.save();

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: {
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role, phone: user.phone },
      accessToken,
      refreshToken,
    },
  });
}));

// ── POST /api/auth/login ──
router.post('/login', authLimiter, loginValidator, validate, asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const accessToken = generateAccessToken({ ...user, _id: user.id });
    const refreshToken = generateRefreshToken({ ...user, _id: user.id });
    db.prepare('UPDATE users SET refreshToken = ? WHERE id = ?').run(refreshToken, user.id);

    return res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role, phone: user.phone, avatar: user.avatar, wizardCompleted: !!user.wizardCompleted },
        accessToken,
        refreshToken,
      },
    });
  }

  // MongoDB
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  user.refreshToken = refreshToken;
  await user.save();

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role, phone: user.phone, avatar: user.avatar, wizardCompleted: user.wizardCompleted },
      accessToken,
      refreshToken,
    },
  });
}));

// ── POST /api/auth/logout ──
router.post('/logout', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    db.prepare('UPDATE users SET refreshToken = NULL WHERE id = ?').run(req.user.id);
  } else {
    await User.findByIdAndUpdate(req.user.id, { refreshToken: null });
  }
  res.json({ success: true, message: 'Logged out successfully' });
}));

// ── POST /api/auth/refresh ──
router.post('/refresh', asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(401).json({ success: false, message: 'Refresh token required' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    let user;

    if (getDbType() === 'sqlite') {
      const db = getSQLiteDB();
      user = db.prepare('SELECT * FROM users WHERE id = ? AND refreshToken = ?').get(decoded.id, refreshToken);
      if (user) user._id = user.id;
    } else {
      user = await User.findOne({ _id: decoded.id, refreshToken }).select('+refreshToken');
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    if (getDbType() === 'sqlite') {
      const db = getSQLiteDB();
      db.prepare('UPDATE users SET refreshToken = ? WHERE id = ?').run(newRefreshToken, user.id);
    } else {
      user.refreshToken = newRefreshToken;
      await user.save();
    }

    res.json({
      success: true,
      data: { accessToken: newAccessToken, refreshToken: newRefreshToken },
    });
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
  }
}));

// ── POST /api/auth/forgot-password ──
router.post('/forgot-password', authLimiter, forgotPasswordValidator, validate, asyncHandler(async (req, res) => {
  const { email } = req.body;
  const resetToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  const expire = new Date(Date.now() + 3600000).toISOString(); // 1 hour

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (user) {
      db.prepare('UPDATE users SET resetPasswordToken = ?, resetPasswordExpire = ? WHERE id = ?')
        .run(hashedToken, expire, user.id);
      await sendPasswordResetEmail(email, resetToken);
    }
  } else {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (user) {
      user.resetPasswordToken = hashedToken;
      user.resetPasswordExpire = new Date(Date.now() + 3600000);
      await user.save();
      await sendPasswordResetEmail(email, resetToken);
    }
  }

  // Always return success to prevent email enumeration
  res.json({ success: true, message: 'If an account exists with that email, a reset link has been sent.' });
}));

// ── POST /api/auth/reset-password/:token ──
router.post('/reset-password/:token', resetPasswordValidator, validate, asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const { password } = req.body;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const user = db.prepare('SELECT * FROM users WHERE resetPasswordToken = ? AND resetPasswordExpire > ?')
      .get(hashedToken, new Date().toISOString());
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
    }
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);
    db.prepare('UPDATE users SET password = ?, resetPasswordToken = NULL, resetPasswordExpire = NULL WHERE id = ?')
      .run(hashedPassword, user.id);
  } else {
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    }).select('+password');
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
    }
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();
  }

  res.json({ success: true, message: 'Password reset successful. You can now log in.' });
}));

export default router;
