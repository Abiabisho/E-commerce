/**
 * @component PostAdForm
 * @description Seller product listing form with multi-step wizard.
 * Allows sellers to post new products with images, pricing, and descriptions.
 */

import { useState } from 'react';
import './PostAdForm.css';
import { useAuth } from '../context/AuthContext';
import { adAPI } from '../services/api';
import toast from 'react-hot-toast';

function PostAdForm({ onClose, onSuccess }) {
  const { isAuthenticated, user } = useAuth();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '', description: '', price: '', oldPrice: '',
    category: 'Electronics', stock: '10',
    images: [''], tags: '',
  });

  const categories = ['Electronics', 'Clothing', 'Home & Living', 'Food & Beverage', 'Beauty & Health', 'Sports & Outdoors'];

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleImageChange = (index, value) => {
    const newImages = [...formData.images];
    newImages[index] = value;
    setFormData(prev => ({ ...prev, images: newImages }));
  };

  const addImageField = () => {
    if (formData.images.length < 5) {
      setFormData(prev => ({ ...prev, images: [...prev.images, ''] }));
    }
  };

  const validateStep = () => {
    if (step === 1) {
      if (formData.name.length < 10) { toast.error('Product name must be 10+ characters'); return false; }
      if (formData.description.length < 50) { toast.error('Description must be 50+ characters'); return false; }
    }
    if (step === 2) {
      if (!formData.price || Number(formData.price) <= 0) { toast.error('Enter a valid price'); return false; }
      if (formData.images.filter(i => i.trim()).length < 1) { toast.error('Add at least 1 image URL'); return false; }
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!isAuthenticated) { toast.error('Please sign in first'); return; }
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        price: Number(formData.price),
        oldPrice: formData.oldPrice ? Number(formData.oldPrice) : undefined,
        stock: Number(formData.stock),
        images: formData.images.filter(i => i.trim()),
        tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
      };
      await adAPI.apply(payload);
      toast.success('Product listed successfully! 🎉');
      onSuccess && onSuccess();
      onClose && onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to list product');
    } finally { setSubmitting(false); }
  };

  if (!isAuthenticated) {
    return (
      <div className="postad-container">
        <div className="postad-empty">
          <span className="postad-empty-icon">🏪</span>
          <h3>Sign in to sell on Merkato</h3>
          <p>Create an account and start listing your products.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="postad-container">
      <h2 className="postad-title">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
        Post New Product
      </h2>

      {/* Step Indicator */}
      <div className="postad-steps">
        {['Details', 'Pricing & Images', 'Review'].map((label, i) => (
          <div key={label} className={`postad-step ${step > i + 1 ? 'done' : ''} ${step === i + 1 ? 'active' : ''}`}>
            <span className="postad-step-num">{step > i + 1 ? '✓' : i + 1}</span>
            <span className="postad-step-label">{label}</span>
          </div>
        ))}
      </div>

      {/* Step 1: Details */}
      {step === 1 && (
        <div className="postad-form-section">
          <div className="postad-field">
            <label>Product Name *</label>
            <input value={formData.name} onChange={(e) => handleChange('name', e.target.value)} placeholder="e.g. Wireless Bluetooth Headphones" maxLength={120} />
            <span className="field-hint">{formData.name.length}/120 (min 10)</span>
          </div>
          <div className="postad-field">
            <label>Description *</label>
            <textarea value={formData.description} onChange={(e) => handleChange('description', e.target.value)} placeholder="Describe your product in detail..." rows={5} maxLength={2000} />
            <span className="field-hint">{formData.description.length}/2000 (min 50)</span>
          </div>
          <div className="postad-field">
            <label>Category</label>
            <select value={formData.category} onChange={(e) => handleChange('category', e.target.value)}>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="postad-field">
            <label>Tags (comma-separated)</label>
            <input value={formData.tags} onChange={(e) => handleChange('tags', e.target.value)} placeholder="wireless, audio, bluetooth" />
          </div>
        </div>
      )}

      {/* Step 2: Pricing & Images */}
      {step === 2 && (
        <div className="postad-form-section">
          <div className="postad-row">
            <div className="postad-field">
              <label>Price (ETB) *</label>
              <input type="number" value={formData.price} onChange={(e) => handleChange('price', e.target.value)} placeholder="1500" min="1" />
            </div>
            <div className="postad-field">
              <label>Original Price (ETB)</label>
              <input type="number" value={formData.oldPrice} onChange={(e) => handleChange('oldPrice', e.target.value)} placeholder="2000" min="0" />
            </div>
            <div className="postad-field">
              <label>Stock Quantity</label>
              <input type="number" value={formData.stock} onChange={(e) => handleChange('stock', e.target.value)} placeholder="10" min="1" />
            </div>
          </div>
          <div className="postad-field">
            <label>Image URLs *</label>
            {formData.images.map((url, i) => (
              <input key={i} value={url} onChange={(e) => handleImageChange(i, e.target.value)} placeholder={`Image URL ${i + 1}`} className="image-url-input" />
            ))}
            {formData.images.length < 5 && (
              <button type="button" className="add-image-btn" onClick={addImageField}>+ Add Another Image</button>
            )}
          </div>
        </div>
      )}

      {/* Step 3: Review */}
      {step === 3 && (
        <div className="postad-form-section">
          <div className="postad-review-card">
            <h4>📋 Product Summary</h4>
            <div className="review-row"><span>Name:</span> <strong>{formData.name}</strong></div>
            <div className="review-row"><span>Category:</span> {formData.category}</div>
            <div className="review-row"><span>Price:</span> <strong>{Number(formData.price).toLocaleString()} ETB</strong></div>
            {formData.oldPrice && <div className="review-row"><span>Original:</span> {Number(formData.oldPrice).toLocaleString()} ETB</div>}
            <div className="review-row"><span>Stock:</span> {formData.stock} units</div>
            <div className="review-row"><span>Images:</span> {formData.images.filter(i => i.trim()).length} uploaded</div>
            <div className="review-row"><span>Description:</span></div>
            <p className="review-desc">{formData.description}</p>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="postad-nav">
        {step > 1 && <button className="postad-back-btn" onClick={() => setStep(step - 1)}>← Back</button>}
        <div className="postad-nav-right">
          {onClose && <button className="postad-cancel-btn" onClick={onClose}>Cancel</button>}
          {step < 3 ? (
            <button className="postad-next-btn" onClick={() => validateStep() && setStep(step + 1)}>Next →</button>
          ) : (
            <button className="postad-submit-btn" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Publishing...' : '🚀 Publish Product'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default PostAdForm;
