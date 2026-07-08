// ======================== ADDRESS MODEL ========================
import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  fullName: { type: String, required: [true, 'Full name is required'], trim: true },
  street: { type: String, required: [true, 'Street address is required'], trim: true },
  city: { type: String, required: [true, 'City is required'], trim: true },
  region: { type: String, trim: true },
  postalCode: { type: String, trim: true },
  phone: { type: String, trim: true },
  isDefault: { type: Boolean, default: false },
  label: {
    type: String,
    enum: ['home', 'work', 'other'],
    default: 'home',
  },
}, {
  timestamps: true,
});

const Address = mongoose.model('Address', addressSchema);
export default Address;
