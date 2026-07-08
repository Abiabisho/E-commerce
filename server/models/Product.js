// ======================== PRODUCT MODEL ========================
import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Product name is required'], trim: true, minlength: 3 },
  description: { type: String, required: [true, 'Description is required'], trim: true, minlength: 10 },
  price: { type: Number, required: [true, 'Price is required'], min: [1, 'Price must be greater than 0'] },
  oldPrice: { type: Number },
  category: { type: String, required: [true, 'Category is required'], trim: true },
  images: [{ type: String }],
  stock: { type: Number, default: 50, min: 0 },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller' },
  numReviews: { type: Number, default: 0 },
  averageRating: { type: Number, default: 0, min: 0, max: 5 },
  tags: [{ type: String }],
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true,
});

// Text index for search
productSchema.index({ name: 'text', description: 'text', tags: 'text' });
productSchema.index({ category: 1, price: 1 });

const Product = mongoose.model('Product', productSchema);
export default Product;
