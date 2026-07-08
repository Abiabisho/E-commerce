// ======================== CHAT MODEL ========================
import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true },
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

const chatSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  messages: [messageSchema],
  lastMessage: { type: String },
  lastMessageAt: { type: Date, default: Date.now },
}, {
  timestamps: true,
});

chatSchema.index({ participants: 1 });

const Chat = mongoose.model('Chat', chatSchema);
export default Chat;
