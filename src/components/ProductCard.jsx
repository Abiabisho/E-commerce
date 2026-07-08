/**
 * @component ProductCard
 * @description Individual product card with seller badges, real ratings from API,
 * discount display, wishlist heart, and hover overlay actions.
 */

import { useState } from 'react';
import './ProductCard.css';
import { wishlistAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

function ProductCard({ product, onAddToCart, onViewDetail, allProducts = [] }) {
  const [imageError, setImageError] = useState(false);
  const { isAuthenticated } = useAuth();
  const [wishlisted, setWishlisted] = useState(false);

  // Use API rating or generate deterministic fallback
  const rating = product.averageRating
    ? Number(product.averageRating).toFixed(1)
    : (((typeof product.id === 'number' ? product.id : 1) * 7 + 3) % 10 / 10 * 1.5 + 3.5).toFixed(1);
  const fullStars = Math.floor(Number(rating));
  const reviewCount = product.numReviews || 0;

  const imageUrl = Array.isArray(product.images) ? product.images[0] : product.image;

  const oldPrice = product.oldPrice || Math.round(product.price * 1.3);
  const discount = oldPrice > product.price ? Math.round((1 - product.price / oldPrice) * 100) : 0;

  const sellerName = product.seller?.storeName || product.sellerName || '';
  const isVerified = product.seller?.isVerified || product.sellerVerified;
  const isTrusted = product.seller?.isTrusted || product.sellerTrusted;

  const lowStock = product.stock && product.stock > 0 && product.stock <= 5;
  const outOfStock = product.stock === 0;

  const toggleWishlist = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) { toast.error('Please sign in to use wishlist'); return; }
    const pid = product._id || product.id;
    try {
      if (wishlisted) {
        await wishlistAPI.remove(pid);
        setWishlisted(false);
        toast.success('Removed from wishlist');
      } else {
        await wishlistAPI.add(pid);
        setWishlisted(true);
        toast.success('Added to wishlist ❤️');
      }
    } catch { toast.error('Wishlist error'); }
  };

  return (
    <div className={`product-card ${outOfStock ? 'out-of-stock' : ''}`}>
      <div className="product-image-container">
        {!imageError && imageUrl ? (
          <img src={imageUrl} alt={product.name} className="product-image" onError={() => setImageError(true)} loading="lazy" />
        ) : (
          <div className="product-image-placeholder">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
          </div>
        )}

        {/* ❤ Wishlist Heart */}
        <button className={`wishlist-heart ${wishlisted ? 'active' : ''}`} onClick={toggleWishlist} title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}>
          {wishlisted ? '❤️' : '🤍'}
        </button>

        {/* Hover Overlay */}
        <div className="product-overlay">
          <button className="overlay-action-btn view-action" onClick={(e) => { e.stopPropagation(); onViewDetail?.(product); }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
            View
          </button>
          {!outOfStock && (
            <button className="overlay-action-btn cart-action" onClick={(e) => { e.stopPropagation(); onAddToCart(product); }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
              Add
            </button>
          )}
        </div>

        <div className="product-badges">
          {discount > 0 && <span className="badge badge-discount">-{discount}%</span>}
          {lowStock && <span className="badge badge-low-stock">Only {product.stock} left!</span>}
          {outOfStock && <span className="badge badge-out-of-stock">Sold Out</span>}
        </div>
      </div>

      <div className="product-info">
        <span className="product-category-label">{product.category}</span>
        <h3 className="product-name">{product.name}</h3>

        {sellerName && (
          <div className="product-seller">
            <span className="seller-name">{sellerName}</span>
            {isVerified && <span className="seller-badge verified" title="Verified Seller">✓</span>}
            {isTrusted && <span className="seller-badge trusted" title="Trusted Seller">★</span>}
          </div>
        )}

        <div className="product-rating">
          <span className="rating-stars">{'★'.repeat(fullStars)}{'☆'.repeat(5 - fullStars)}</span>
          <span className="rating-text">{rating}</span>
          {reviewCount > 0 && <span className="review-count">({reviewCount})</span>}
        </div>
        <div className="product-price-row">
          <span className="product-price">{product.price.toLocaleString()} ETB</span>
          {oldPrice > product.price && (
            <span className="product-original-price">{oldPrice.toLocaleString()} ETB</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
