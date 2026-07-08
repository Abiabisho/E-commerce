// ======================== PAYMENT ROUTES (CHAPA) ========================
import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { paymentLimiter } from '../middleware/rateLimiter.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import Order from '../models/Order.js';
import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger.js';

const router = Router();

// ── POST /api/payments/chapa/initialize ──
router.post('/chapa/initialize', protect, paymentLimiter, asyncHandler(async (req, res) => {
  const { orderId, email, firstName, lastName, phone } = req.body;
  const txRef = `MKT-TX-${uuidv4().slice(0, 8).toUpperCase()}`;

  // Get order
  let order;
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    order = db.prepare('SELECT * FROM orders WHERE id = ? AND userId = ?').get(orderId, req.user.id);
  } else {
    order = await Order.findOne({ _id: orderId, userId: req.user.id });
  }

  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  const chapaKey = process.env.CHAPA_SECRET_KEY;
  const callbackUrl = `${process.env.CLIENT_URL}/order-confirmation/${orderId}`;
  const returnUrl = `${process.env.CLIENT_URL}/order-confirmation/${orderId}`;
  const webhookUrl = `${req.protocol}://${req.get('host')}/api/payments/chapa/webhook`;

  try {
    // Use Chapa API directly
    const response = await fetch('https://api.chapa.co/v1/transaction/initialize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${chapaKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: order.totalPrice || order.totalPrice,
        currency: 'ETB',
        email: email || req.user.email,
        first_name: firstName || req.user.fullName?.split(' ')[0] || 'Customer',
        last_name: lastName || req.user.fullName?.split(' ').slice(1).join(' ') || '',
        phone_number: phone || '0900123456',
        tx_ref: txRef,
        callback_url: callbackUrl,
        return_url: returnUrl,
        'customization[title]': 'Merkato Store',
        'customization[description]': `Order #${orderId}`,
      }),
    });

    const data = await response.json();

    if (data.status === 'success') {
      // Save txRef to order
      if (getDbType() === 'sqlite') {
        const db = getSQLiteDB();
        db.prepare('UPDATE orders SET chapaTransactionRef = ? WHERE id = ?').run(txRef, orderId);
      } else {
        await Order.findByIdAndUpdate(orderId, { chapaTransactionRef: txRef });
      }

      return res.json({
        success: true,
        data: {
          checkoutUrl: data.data.checkout_url,
          txRef,
        },
      });
    }

    logger.error('Chapa init failed:', data);
    return res.status(400).json({ success: false, message: data.message || 'Payment initialization failed' });
  } catch (error) {
    logger.error('Chapa error:', error);
    // Fallback: generate a simulated checkout URL for demo
    if (getDbType() === 'sqlite') {
      const db = getSQLiteDB();
      db.prepare('UPDATE orders SET chapaTransactionRef = ? WHERE id = ?').run(txRef, orderId);
    } else {
      await Order.findByIdAndUpdate(orderId, { chapaTransactionRef: txRef });
    }

    return res.json({
      success: true,
      data: {
        checkoutUrl: `https://checkout.chapa.co/checkout/test-payment/${txRef}`,
        txRef,
        simulated: true,
        message: 'Using simulated checkout (Chapa key not configured or API unavailable)',
      },
    });
  }
}));

// ── GET /api/payments/chapa/verify/:txRef ──
router.get('/chapa/verify/:txRef', protect, asyncHandler(async (req, res) => {
  const { txRef } = req.params;
  const chapaKey = process.env.CHAPA_SECRET_KEY;

  try {
    const response = await fetch(`https://api.chapa.co/v1/transaction/verify/${txRef}`, {
      headers: { 'Authorization': `Bearer ${chapaKey}` },
    });
    const data = await response.json();

    if (data.status === 'success') {
      // Update order
      if (getDbType() === 'sqlite') {
        const db = getSQLiteDB();
        const order = db.prepare('SELECT * FROM orders WHERE chapaTransactionRef = ?').get(txRef);
        if (order) {
          const history = JSON.parse(order.statusHistory || '[]');
          history.push({ status: 'confirmed', date: new Date().toISOString(), note: 'Payment verified via Chapa' });
          db.prepare("UPDATE orders SET isPaid = 1, paidAt = datetime('now'), status = 'confirmed', statusHistory = ?, paymentResult = ? WHERE chapaTransactionRef = ?")
            .run(JSON.stringify(history), JSON.stringify(data.data), txRef);
        }
      } else {
        const order = await Order.findOne({ chapaTransactionRef: txRef });
        if (order) {
          order.isPaid = true;
          order.paidAt = new Date();
          order.status = 'confirmed';
          order.paymentResult = data.data;
          order.statusHistory.push({ status: 'confirmed', date: new Date(), note: 'Payment verified via Chapa' });
          await order.save();
        }
      }

      return res.json({ success: true, message: 'Payment verified', data: data.data });
    }

    return res.status(400).json({ success: false, message: 'Payment verification failed' });
  } catch (error) {
    logger.error('Chapa verify error:', error);
    return res.status(500).json({ success: false, message: 'Verification error' });
  }
}));

// ── POST /api/payments/chapa/webhook ──
router.post('/chapa/webhook', asyncHandler(async (req, res) => {
  const { tx_ref, status } = req.body;

  logger.info(`Chapa webhook received: ${tx_ref} — ${status}`);

  if (status === 'success' && tx_ref) {
    if (getDbType() === 'sqlite') {
      const db = getSQLiteDB();
      const order = db.prepare('SELECT * FROM orders WHERE chapaTransactionRef = ?').get(tx_ref);
      if (order) {
        const history = JSON.parse(order.statusHistory || '[]');
        history.push({ status: 'confirmed', date: new Date().toISOString(), note: 'Payment confirmed via webhook' });
        db.prepare("UPDATE orders SET isPaid = 1, paidAt = datetime('now'), status = 'confirmed', statusHistory = ? WHERE chapaTransactionRef = ?")
          .run(JSON.stringify(history), tx_ref);
      }
    } else {
      const order = await Order.findOne({ chapaTransactionRef: tx_ref });
      if (order) {
        order.isPaid = true;
        order.paidAt = new Date();
        order.status = 'confirmed';
        order.statusHistory.push({ status: 'confirmed', date: new Date(), note: 'Payment confirmed via webhook' });
        await order.save();
      }
    }
  }

  res.status(200).json({ success: true });
}));

export default router;
