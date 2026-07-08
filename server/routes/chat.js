// ======================== CHAT ROUTES ========================
import { Router } from 'express';
import Chat from '../models/Chat.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDbType } from '../config/dbAdapter.js';
import { getSQLiteDB } from '../config/sqlite.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// ── GET /api/chat — User's conversations ──
router.get('/', protect, asyncHandler(async (req, res) => {
  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const chats = db.prepare("SELECT c.*, (SELECT COUNT(*) FROM messages m WHERE m.chatId = c.id AND m.isRead = 0 AND m.sender != ?) as unreadCount FROM chats c WHERE c.participants LIKE ? ORDER BY c.lastMessageAt DESC").all(req.user.id, `%${req.user.id}%`);
    return res.json({
      success: true,
      data: chats.map(c => ({
        ...c, _id: c.id,
        participants: JSON.parse(c.participants || '[]'),
        unreadCount: c.unreadCount || 0,
      })),
    });
  }

  const chats = await Chat.find({ participants: req.user.id })
    .populate('participants', 'fullName avatar')
    .populate('productId', 'name images')
    .sort({ lastMessageAt: -1 }).lean();

  res.json({ success: true, data: chats });
}));

// ── GET /api/chat/:id/messages ──
router.get('/:id/messages', protect, asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const skip = (page - 1) * limit;

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    const total = db.prepare('SELECT COUNT(*) as count FROM messages WHERE chatId = ?').get(req.params.id).count;
    const messages = db.prepare('SELECT m.*, u.fullName as senderName, u.avatar as senderAvatar FROM messages m JOIN users u ON m.sender = u.id WHERE m.chatId = ? ORDER BY m.createdAt DESC LIMIT ? OFFSET ?')
      .all(req.params.id, limit, skip);

    // Mark as read
    db.prepare('UPDATE messages SET isRead = 1 WHERE chatId = ? AND sender != ? AND isRead = 0')
      .run(req.params.id, req.user.id);

    return res.json({
      success: true,
      data: messages.reverse().map(m => ({ ...m, _id: m.id })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  }

  const chat = await Chat.findById(req.params.id).lean();
  if (!chat) return res.status(404).json({ success: false, message: 'Chat not found' });

  const messages = chat.messages.slice(-skip - limit, skip ? -skip : undefined);

  // Mark messages as read
  await Chat.updateOne(
    { _id: req.params.id },
    { $set: { 'messages.$[msg].isRead': true } },
    { arrayFilters: [{ 'msg.sender': { $ne: req.user.id }, 'msg.isRead': false }] }
  );

  res.json({
    success: true,
    data: messages,
    pagination: { page, limit, total: chat.messages.length, pages: Math.ceil(chat.messages.length / limit) },
  });
}));

// ── POST /api/chat/start — Start new conversation ──
router.post('/start', protect, asyncHandler(async (req, res) => {
  const { sellerId, productId, message } = req.body;

  if (!sellerId) return res.status(400).json({ success: false, message: 'Seller ID is required' });

  if (getDbType() === 'sqlite') {
    const db = getSQLiteDB();
    // Check if chat already exists
    const existingChats = db.prepare("SELECT * FROM chats WHERE participants LIKE ? AND participants LIKE ?")
      .all(`%${req.user.id}%`, `%${sellerId}%`);
    let existingChat = productId
      ? existingChats.find(c => c.productId === productId)
      : existingChats[0];

    if (existingChat) {
      if (message) {
        const msgId = uuidv4();
        db.prepare('INSERT INTO messages (id, chatId, sender, text) VALUES (?,?,?,?)')
          .run(msgId, existingChat.id, req.user.id, message);
        db.prepare("UPDATE chats SET lastMessage = ?, lastMessageAt = datetime('now') WHERE id = ?")
          .run(message, existingChat.id);
      }
      return res.json({ success: true, data: { ...existingChat, _id: existingChat.id } });
    }

    const chatId = uuidv4();
    const participants = JSON.stringify([req.user.id, sellerId]);
    db.prepare('INSERT INTO chats (id, participants, productId, lastMessage, lastMessageAt) VALUES (?,?,?,?,datetime("now"))')
      .run(chatId, participants, productId || null, message || '');

    if (message) {
      const msgId = uuidv4();
      db.prepare('INSERT INTO messages (id, chatId, sender, text) VALUES (?,?,?,?)')
        .run(msgId, chatId, req.user.id, message);
    }

    return res.status(201).json({ success: true, data: { _id: chatId, id: chatId, participants: [req.user.id, sellerId], productId } });
  }

  // MongoDB — check existing
  let chat = await Chat.findOne({
    participants: { $all: [req.user.id, sellerId] },
    ...(productId && { productId }),
  });

  if (chat) {
    if (message) {
      chat.messages.push({ sender: req.user.id, text: message });
      chat.lastMessage = message;
      chat.lastMessageAt = new Date();
      await chat.save();
    }
    return res.json({ success: true, data: chat });
  }

  chat = await Chat.create({
    participants: [req.user.id, sellerId],
    productId: productId || undefined,
    messages: message ? [{ sender: req.user.id, text: message }] : [],
    lastMessage: message || '',
    lastMessageAt: new Date(),
  });

  res.status(201).json({ success: true, data: chat });
}));

export default router;
