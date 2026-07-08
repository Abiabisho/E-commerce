// ======================== SOCKET.IO SERVER ========================
// Real-time features: chat, notifications, FOMO toasts, order status updates.

import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import logger from '../utils/logger.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import { v4 as uuidv4 } from 'uuid';

let io = null;

export function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // ── JWT Auth Middleware for Socket.io ──
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = decoded;
        next();
      } catch {
        // Allow anonymous connections for FOMO broadcasts
        socket.user = null;
        next();
      }
    } else {
      socket.user = null;
      next();
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user?.id;
    if (userId) {
      socket.join(`user:${userId}`);
      logger.debug(`Socket connected: ${userId}`);
    }

    // ── Join chat room ──
    socket.on('join_chat', (chatId) => {
      socket.join(`chat:${chatId}`);
      logger.debug(`User joined chat: ${chatId}`);
    });

    // ── Leave chat room ──
    socket.on('leave_chat', (chatId) => {
      socket.leave(`chat:${chatId}`);
    });

    // ── Send chat message ──
    socket.on('send_message', async (data) => {
      const { chatId, text } = data;
      if (!userId || !chatId || !text) return;

      try {
        if (getDbType() === 'sqlite') {
          const db = getSQLiteDB();
          const msgId = uuidv4();
          db.prepare('INSERT INTO messages (id, chatId, sender, text) VALUES (?,?,?,?)')
            .run(msgId, chatId, userId, text);
          db.prepare("UPDATE chats SET lastMessage = ?, lastMessageAt = datetime('now') WHERE id = ?")
            .run(text, chatId);

          const message = {
            _id: msgId, id: msgId, chatId, sender: userId,
            senderName: socket.user.fullName, text,
            createdAt: new Date().toISOString(), isRead: false,
          };

          io.to(`chat:${chatId}`).emit('new_message', message);

          // Send notification to other participant
          const chat = db.prepare('SELECT participants FROM chats WHERE id = ?').get(chatId);
          if (chat) {
            const participants = JSON.parse(chat.participants || '[]');
            const otherUser = participants.find(p => p !== userId);
            if (otherUser) {
              const notifId = uuidv4();
              db.prepare('INSERT INTO notifications (id, userId, type, title, message, link) VALUES (?,?,?,?,?,?)')
                .run(notifId, otherUser, 'chat', 'New Message', `${socket.user.fullName}: ${text.substring(0, 50)}`, `/chat/${chatId}`);

              io.to(`user:${otherUser}`).emit('notification', {
                _id: notifId, type: 'chat', title: 'New Message',
                message: `${socket.user.fullName}: ${text.substring(0, 50)}`,
                link: `/chat/${chatId}`, createdAt: new Date().toISOString(),
              });
            }
          }
        } else {
          const Chat = (await import('../models/Chat.js')).default;
          const Notification = (await import('../models/Notification.js')).default;

          const chat = await Chat.findById(chatId);
          if (!chat) return;

          chat.messages.push({ sender: userId, text });
          chat.lastMessage = text;
          chat.lastMessageAt = new Date();
          await chat.save();

          const newMsg = chat.messages[chat.messages.length - 1];
          io.to(`chat:${chatId}`).emit('new_message', {
            ...newMsg.toObject(), senderName: socket.user.fullName,
          });

          // Notify other participant
          const otherUser = chat.participants.find(p => p.toString() !== userId);
          if (otherUser) {
            const notif = await Notification.create({
              userId: otherUser, type: 'chat', title: 'New Message',
              message: `${socket.user.fullName}: ${text.substring(0, 50)}`,
              link: `/chat/${chatId}`,
            });
            io.to(`user:${otherUser}`).emit('notification', notif);
          }
        }
      } catch (error) {
        logger.error('Socket send_message error:', error);
      }
    });

    // ── Typing indicator ──
    socket.on('typing', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('user_typing', {
        userId, name: socket.user?.fullName,
      });
    });

    // ── Stop typing ──
    socket.on('stop_typing', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('user_stop_typing', { userId });
    });

    // ── Message read ──
    socket.on('message_read', ({ chatId, messageId }) => {
      socket.to(`chat:${chatId}`).emit('message_marked_read', { messageId, readBy: userId });
    });

    socket.on('disconnect', () => {
      if (userId) logger.debug(`Socket disconnected: ${userId}`);
    });
  });

  logger.info('🔌 Socket.io initialized');
  return io;
}

export function getIO() {
  return io;
}

/**
 * Broadcast a FOMO notification to all connected clients.
 */
export function broadcastFomo(data) {
  if (io) {
    io.emit('fomo_notification', data);
  }
}

/**
 * Send a notification to a specific user via socket.
 */
export function sendUserNotification(userId, notification) {
  if (io) {
    io.to(`user:${userId}`).emit('notification', notification);
  }
}

/**
 * Send order status update to a specific user.
 */
export function sendOrderUpdate(userId, orderData) {
  if (io) {
    io.to(`user:${userId}`).emit('order_update', orderData);
  }
}

export default { initSocket, getIO, broadcastFomo, sendUserNotification, sendOrderUpdate };
