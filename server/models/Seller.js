// ======================== SELLER MODEL ========================
import mongoose from 'mongoose';

const sellerSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  storeName: { type: String, required: true, trim: true },
  storeDescription: { type: String, trim: true },
  logo: { type: String, default: '' },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  totalSales: { type: Number, default: 0 },
  isVerified: { type: Boolean, default: false },
  isTrusted: { type: Boolean, default: false },
  location: { type: String, trim: true },
  phone: { type: String, trim: true },
  email: { type: String, trim: true },
  joinDate: { type: Date, default: Date.now },
}, {
  timestamps: true,
});

const Seller = mongoose.model('Seller', sellerSchema);
export default Seller;
