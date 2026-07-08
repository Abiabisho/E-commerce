// ======================== SELL PAGE — Become Seller + Post Ad ========================
import { useState } from 'react';
import './BecomeSellerForm.css';
import { useAuth } from '../context/AuthContext';
import { adAPI } from '../services/api';
import toast from 'react-hot-toast';

function SellPage({ onAuthClick }) {
  const { isAuthenticated, user } = useAuth();
  const [activeTab, setActiveTab] = useState('become');
  const [sellerForm, setSellerForm] = useState({ businessName: '', phone: '', city: '', description: '', category: 'Electronics' });
  const [adForm, setAdForm] = useState({ name: '', description: '', price: '', category: 'Electronics', images: '' });
  const [submitting, setSubmitting] = useState(false);

  const categories = ['Electronics', 'Clothing', 'Home & Living', 'Food & Beverage', 'Beauty & Health', 'Sports & Outdoors'];

  const handleSellerSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) { onAuthClick(); return; }
    setSubmitting(true);
    try {
      await adAPI.apply(sellerForm);
      toast.success('Application submitted! We\'ll review it within 24-48 hours.');
      setSellerForm({ businessName: '', phone: '', city: '', description: '', category: 'Electronics' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit. Try again.');
    } finally { setSubmitting(false); }
  };

  const handleAdSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) { onAuthClick(); return; }
    setSubmitting(true);
    try {
      const payload = { ...adForm, price: parseFloat(adForm.price), images: adForm.images.split(',').map(s => s.trim()).filter(Boolean) };
      await adAPI.postAd(payload);
      toast.success('Ad posted successfully!');
      setAdForm({ name: '', description: '', price: '', category: 'Electronics', images: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post ad. Try again.');
    } finally { setSubmitting(false); }
  };

  return (
    <div className="sell-container">
      <div className="sell-hero">
        <h1>🏪 Sell on Merkato</h1>
        <p>Join thousands of Ethiopian sellers and reach millions of buyers</p>
      </div>

      {!isAuthenticated && (
        <div className="sell-auth-prompt">
          <p>You need to sign in first to become a seller or post an ad.</p>
          <button className="sell-auth-btn" onClick={onAuthClick}>Sign In / Register</button>
        </div>
      )}

      <div className="sell-tabs">
        <button className={`sell-tab ${activeTab === 'become' ? 'active' : ''}`} onClick={() => setActiveTab('become')}>
          🚀 Become a Seller
        </button>
        <button className={`sell-tab ${activeTab === 'post' ? 'active' : ''}`} onClick={() => setActiveTab('post')}>
          📢 Post Your Ad
        </button>
      </div>

      {activeTab === 'become' && (
        <form className="sell-form" onSubmit={handleSellerSubmit}>
          <div className="sell-form-header">
            <h2>Seller Application</h2>
            <p>Fill in your details. We review applications within 24-48 hours.</p>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Business / Shop Name *</label>
              <input type="text" value={sellerForm.businessName} onChange={e => setSellerForm(p => ({ ...p, businessName: e.target.value }))} placeholder="e.g. Abebe's Electronics" required />
            </div>
            <div className="form-group">
              <label>Phone Number *</label>
              <input type="tel" value={sellerForm.phone} onChange={e => setSellerForm(p => ({ ...p, phone: e.target.value }))} placeholder="+251-9XX-XXX-XXX" required />
            </div>
            <div className="form-group">
              <label>City / Location *</label>
              <input type="text" value={sellerForm.city} onChange={e => setSellerForm(p => ({ ...p, city: e.target.value }))} placeholder="e.g. Addis Ababa, Bole" required />
            </div>
            <div className="form-group">
              <label>Main Category</label>
              <select value={sellerForm.category} onChange={e => setSellerForm(p => ({ ...p, category: e.target.value }))}>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group full">
            <label>Tell us about your business</label>
            <textarea value={sellerForm.description} onChange={e => setSellerForm(p => ({ ...p, description: e.target.value }))} placeholder="What do you sell? How long have you been in business?" rows={4} />
          </div>
          <button type="submit" className="sell-submit-btn" disabled={submitting}>
            {submitting ? 'Submitting...' : '🚀 Submit Application'}
          </button>
        </form>
      )}

      {activeTab === 'post' && (
        <form className="sell-form" onSubmit={handleAdSubmit}>
          <div className="sell-form-header">
            <h2>Post Your Ad</h2>
            <p>List your product for millions of buyers to see.</p>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Product Name *</label>
              <input type="text" value={adForm.name} onChange={e => setAdForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Samsung Galaxy S24" required />
            </div>
            <div className="form-group">
              <label>Price (ETB) *</label>
              <input type="number" value={adForm.price} onChange={e => setAdForm(p => ({ ...p, price: e.target.value }))} placeholder="e.g. 45000" required min="1" />
            </div>
            <div className="form-group">
              <label>Category</label>
              <select value={adForm.category} onChange={e => setAdForm(p => ({ ...p, category: e.target.value }))}>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Image URLs (comma-separated)</label>
              <input type="text" value={adForm.images} onChange={e => setAdForm(p => ({ ...p, images: e.target.value }))} placeholder="https://example.com/image1.jpg, ..." />
            </div>
          </div>
          <div className="form-group full">
            <label>Product Description *</label>
            <textarea value={adForm.description} onChange={e => setAdForm(p => ({ ...p, description: e.target.value }))} placeholder="Describe your product in detail..." rows={4} required />
          </div>
          <button type="submit" className="sell-submit-btn" disabled={submitting}>
            {submitting ? 'Posting...' : '📢 Post Ad'}
          </button>
        </form>
      )}

      {/* Benefits */}
      <div className="sell-benefits">
        <div className="benefit-card"><span>💰</span><h4>Low Fees</h4><p>Only 3% commission on each sale</p></div>
        <div className="benefit-card"><span>👥</span><h4>Millions of Buyers</h4><p>Reach customers across Ethiopia</p></div>
        <div className="benefit-card"><span>🚚</span><h4>Logistics Support</h4><p>We handle delivery for you</p></div>
        <div className="benefit-card"><span>💳</span><h4>Secure Payments</h4><p>Get paid through Chapa</p></div>
      </div>
    </div>
  );
}

export default SellPage;
