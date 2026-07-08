// ======================== CATEGORY MODEL ========================
import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  icon: { type: String },
  image: { type: String },
  description: { type: String, trim: true },
  productCount: { type: Number, default: 0 },
});

const Category = mongoose.model('Category', categorySchema);
export default Category;
