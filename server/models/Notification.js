// ======================== NOTIFICATION MODEL ========================
import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['order', 'chat', 'promo', 'fomo', 'system', 'stock'],
    required: true,
  },
  title: { type: String, required: true },
  message: { type: String },
  isRead: { type: Boolean, default: false },
  link: { type: String },
}, {
  timestamps: true,
});

notificationSchema.index({ userId: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
