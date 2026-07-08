import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  userEmail: { type: String },
  sellerName: { type: String, required: true },
  productId: { type: String },
  reason: { type: String, required: true },
  description: { type: String, default: '' },
  status: { type: String, default: 'pending', enum: ['pending', 'resolved', 'dismissed'] },
}, { timestamps: true });

const Report = mongoose.model('Report', reportSchema);
export default Report;
