// ======================== PRODUCT DETAIL — Full Overhaul ========================
import { useState, useEffect } from 'react';
import './ProductDetail.css';
import { reviewAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

// Demo reviews for products that have no real reviews yet
const DEMO_REVIEWS = [
  { _id: 'd1', user: { fullName: 'Abebe Tadesse' }, rating: 5, comment: 'Excellent quality! Arrived faster than expected. Highly recommend this seller.', createdAt: '2026-06-28T10:00:00Z' },
  { _id: 'd2', user: { fullName: 'Sara Mohammed' }, rating: 4, comment: 'Good product for the price. Packaging was nice. Will buy again.', createdAt: '2026-06-25T14:30:00Z' },
  { _id: 'd3', user: { fullName: 'Dawit Kebede' }, rating: 5, comment: 'This is exactly what I was looking for. Great value!', createdAt: '2026-06-20T09:15:00Z' },
  { _id: 'd4', user: { fullName: 'Meron Hailu' }, rating: 3, comment: 'Decent product. Took a while to arrive but quality is okay.', createdAt: '2026-06-18T16:45:00Z' },
  { _id: 'd5', user: { fullName: 'Yonas Girma' }, rating: 5, comment: 'Amazing! Better than I expected. My friends want one too now 😊', createdAt: '2026-06-15T11:20:00Z' },
];

function ProductDetail({ product, onClose, onAddToCart, onBuyNow, onChatSeller }) {
  const { isAuthenticated } = useAuth();
  const [selectedImg, setSelectedImg] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [activeTab, setActiveTab] = useState('details');
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submitting, setSubmitting] = useState(false);

  const pid = product._id || product.id;
  const images = Array.isArray(product.images) ? product.images : [product.image];
  const rating = product.rating || (((typeof pid === 'string' ? pid.charCodeAt(0) : pid) * 7 + 3) % 10 / 10 * 1.5 + 3.5).toFixed(1);
  const sold = Math.floor((((typeof pid === 'string' ? pid.charCodeAt(2) || 50 : pid) * 13 + 7) % 500) + 50);
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const sellerName = product.seller?.name || product.sellerName || 'Merkato Seller';
  const sellerRating = product.seller?.rating || 4.6;

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const { data } = await reviewAPI.getByProduct(pid);
        const real = data.data || [];
        setReviews(real.length > 0 ? real : DEMO_REVIEWS);
      } catch { setReviews(DEMO_REVIEWS); }
    };
    fetchReviews();
  }, [pid]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) { toast.error('Please sign in to review'); return; }
    if (!reviewForm.comment.trim()) { toast.error('Write a comment'); return; }
    setSubmitting(true);
    try {
      await reviewAPI.create(pid, reviewForm);
      toast.success('Review posted!');
      setReviewForm({ rating: 5, comment: '' });
      const { data } = await reviewAPI.getByProduct(pid);
      setReviews(data.data || DEMO_REVIEWS);
    } catch { toast.error('Failed to post review'); }
    finally { setSubmitting(false); }
  };

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : rating;

  return (
    <div className="pd-overlay" onClick={onClose}>
      <div className="pd-modal" onClick={e => e.stopPropagation()}>
        <button className="pd-close" onClick={onClose}>✕</button>

        <div className="pd-body">
          {/* ═══ LEFT: Image Gallery ═══ */}
          <div className="pd-gallery">
            <div className="pd-main-img">
              <img src={images[selectedImg] || images[0]} alt={product.name} />
              <div className="pd-watermark">MERKATO STORE</div>
              {discount > 0 && <span className="pd-discount-badge">-{discount}%</span>}
            </div>
            {images.length > 1 && (
              <div className="pd-thumbs">
                {images.map((img, i) => (
                  <button key={i} className={`pd-thumb ${i === selectedImg ? 'active' : ''}`} onClick={() => setSelectedImg(i)}>
                    <img src={img} alt={`thumb ${i}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ═══ RIGHT: Product Info ═══ */}
          <div className="pd-info">
            <span className="pd-category">{product.category}</span>
            <h1 className="pd-name">{product.name}</h1>

            {/* Rating + Sold */}
            <div className="pd-rating-row">
              <span className="pd-stars">{'★'.repeat(Math.floor(avgRating))}{'☆'.repeat(5 - Math.floor(avgRating))}</span>
              <span className="pd-rating-num">{avgRating}</span>
              <span className="pd-reviews-count">({reviews.length} reviews)</span>
              <span className="pd-sold">{sold}+ sold</span>
            </div>

            {/* Price */}
            <div className="pd-price-block">
              <span className="pd-price">{product.price?.toLocaleString()} ETB</span>
              {product.oldPrice && <span className="pd-old-price">{product.oldPrice.toLocaleString()} ETB</span>}
              {discount > 0 && <span className="pd-save">Save {discount}%</span>}
            </div>

            {/* Seller Info */}
            <div className="pd-seller-card">
              <div className="pd-seller-avatar">{sellerName.charAt(0)}</div>
              <div className="pd-seller-info">
                <span className="pd-seller-name">{sellerName}</span>
                <span className="pd-seller-rating">★ {sellerRating} • Verified Seller</span>
              </div>
              <button className="pd-chat-seller" onClick={() => onChatSeller && onChatSeller(product)}>
                💬 Chat
              </button>
            </div>

            {/* Quantity + Add to Cart */}
            <div className="pd-actions">
              <div className="pd-qty">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))}>−</button>
                <span>{quantity}</span>
                <button onClick={() => setQuantity(q => q + 1)}>+</button>
              </div>
              <button className="pd-add-cart" onClick={() => { onAddToCart && onAddToCart(product, quantity); toast.success('Added to cart!'); }}>
                🛒 Add to Cart
              </button>
              <button className="pd-buy-now" onClick={() => { if (typeof onBuyNow === 'function') onBuyNow(product, quantity); else { onAddToCart && onAddToCart(product, quantity); toast.success('Added to cart!'); } }}>
                ⚡ Buy Now
              </button>
            </div>

            {/* Trust badges */}
            <div className="pd-trust">
              <span>🚚 Free Shipping</span>
              <span>🛡️ Buyer Protection</span>
              <span>↩️ 30-Day Returns</span>
            </div>
          </div>
        </div>

        {/* ═══ TABS: Details / Reviews ═══ */}
        <div className="pd-tabs">
          <button className={`pd-tab ${activeTab === 'details' ? 'active' : ''}`} onClick={() => setActiveTab('details')}>Description</button>
          <button className={`pd-tab ${activeTab === 'reviews' ? 'active' : ''}`} onClick={() => setActiveTab('reviews')}>Reviews ({reviews.length})</button>
        </div>

        {activeTab === 'details' && (
          <div className="pd-description">
            <p>{product.description || `Premium quality ${product.name}. Carefully selected and verified by Merkato Store. Fast shipping across Ethiopia with buyer protection guarantee.`}</p>
            <div className="pd-specs">
              <div className="pd-spec"><span>Category</span><strong>{product.category}</strong></div>
              <div className="pd-spec"><span>Stock</span><strong>{product.stock || 'In Stock'}</strong></div>
              <div className="pd-spec"><span>Shipping</span><strong>Free (2-5 days)</strong></div>
              <div className="pd-spec"><span>Seller</span><strong>{sellerName}</strong></div>
            </div>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="pd-reviews-section">
            {/* Review Summary */}
            <div className="pd-review-summary">
              <div className="pd-review-big">
                <span className="big-rating">{avgRating}</span>
                <span className="big-stars">{'★'.repeat(Math.floor(avgRating))}</span>
                <span className="big-count">{reviews.length} reviews</span>
              </div>
              <div className="pd-rating-bars">
                {[5,4,3,2,1].map(star => {
                  const count = reviews.filter(r => Math.floor(r.rating) === star).length;
                  const pct = reviews.length > 0 ? (count / reviews.length * 100) : 0;
                  return (
                    <div key={star} className="rating-bar-row">
                      <span>{star}★</span>
                      <div className="rating-bar"><div className="rating-bar-fill" style={{ width: `${pct}%` }} /></div>
                      <span className="rating-bar-count">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Review List */}
            <div className="pd-review-list">
              {reviews.map(review => (
                <div key={review._id} className="pd-review-item">
                  <div className="review-avatar">{review.user?.fullName?.charAt(0) || 'U'}</div>
                  <div className="review-content">
                    <div className="review-header">
                      <strong>{review.user?.fullName || 'User'}</strong>
                      <span className="review-stars">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
                      <span className="review-date">{new Date(review.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p>{review.comment}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Write Review Form */}
            {isAuthenticated && (
              <form className="pd-review-form" onSubmit={handleSubmitReview}>
                <h4>Write a Review</h4>
                <div className="review-form-stars">
                  {[1,2,3,4,5].map(star => (
                    <button key={star} type="button" className={`star-select ${reviewForm.rating >= star ? 'filled' : ''}`}
                      onClick={() => setReviewForm(p => ({ ...p, rating: star }))}>★</button>
                  ))}
                </div>
                <textarea value={reviewForm.comment} onChange={e => setReviewForm(p => ({ ...p, comment: e.target.value }))}
                  placeholder="Share your experience with this product..." rows={3} maxLength={500} />
                <button type="submit" className="submit-review-btn" disabled={submitting}>
                  {submitting ? 'Posting...' : 'Post Review'}
                </button>
              </form>
            )}

            {/* Report Seller */}
            {isAuthenticated && (
              <ReportSellerButton sellerName={sellerName} productId={product._id || product.id} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Report Seller Sub-Component ──
function ReportSellerButton({ sellerName, productId }) {
  const [showReport, setShowReport] = useState(false);
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [sending, setSending] = useState(false);

  const handleReport = async () => {
    if (!reason) { toast.error('Please select a reason'); return; }
    setSending(true);
    try {
      const { userAPI } = await import('../services/api');
      await userAPI.reportSeller({ sellerName, productId, reason, description });
      toast.success('Report submitted! Admin will review it.');
      setShowReport(false);
      setReason(''); setDescription('');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to submit report. Please try again.');
    } finally { setSending(false); }
  };

  return (
    <>
      <button className="report-seller-btn" onClick={() => setShowReport(true)}>🚩 Report Seller</button>
      {showReport && (
        <div className="report-modal-overlay" onClick={() => setShowReport(false)}>
          <div className="report-modal" onClick={e => e.stopPropagation()}>
            <h4>🚩 Report Seller: {sellerName}</h4>
            <select value={reason} onChange={e => setReason(e.target.value)} className="report-select">
              <option value="">Select reason...</option>
              <option value="fake_product">Fake / Counterfeit Product</option>
              <option value="scam">Scam / Fraud</option>
              <option value="not_delivered">Never Delivered</option>
              <option value="wrong_item">Wrong Item Sent</option>
              <option value="abusive">Abusive Behavior</option>
              <option value="other">Other</option>
            </select>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe the issue..." rows={3} className="report-textarea" />
            <div className="report-actions">
              <button className="report-cancel" onClick={() => setShowReport(false)}>Cancel</button>
              <button className="report-submit" onClick={handleReport} disabled={sending}>{sending ? 'Sending...' : 'Submit Report'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ProductDetail;
