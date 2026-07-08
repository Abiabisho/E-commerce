/**
 * @component WishlistPage
 * @description User's saved/wishlist products page with remove and add-to-cart actions.
 */

import { useState, useEffect } from 'react';
import './WishlistPage.css';
import { useAuth } from '../context/AuthContext';
import { wishlistAPI } from '../services/api';
import toast from 'react-hot-toast';

function WishlistPage({ onAddToCart, onViewDetail }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) { setLoading(false); return; }
    const fetch = async () => {
      try {
        const { data } = await wishlistAPI.getAll();
        setItems(data.data || []);
      } catch { /* silent */ } finally { setLoading(false); }
    };
    fetch();
  }, [isAuthenticated]);

  const handleRemove = async (productId) => {
    try {
      await wishlistAPI.remove(productId);
      setItems(prev => prev.filter(i => (i._id || i.id) !== productId));
      toast.success('Removed from wishlist');
    } catch { toast.error('Failed to remove'); }
  };

  const pImg = (p) => Array.isArray(p.images) ? p.images[0] : p.image;

  if (!isAuthenticated) {
    return (
      <div className="wishlist-container">
        <div className="wishlist-empty">
          <span className="wishlist-empty-icon">❤️</span>
          <h3>Sign in to view your wishlist</h3>
        </div>
      </div>
    );
  }

  return (
    <div className="wishlist-container">
      <h2 className="wishlist-title">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        My Wishlist
        {items.length > 0 && <span className="wishlist-count">{items.length} items</span>}
      </h2>

      {loading ? (
        <div className="wishlist-loading">Loading wishlist...</div>
      ) : items.length === 0 ? (
        <div className="wishlist-empty">
          <span className="wishlist-empty-icon">💫</span>
          <h3>Your wishlist is empty</h3>
          <p>Browse products and tap the heart icon to save items here.</p>
        </div>
      ) : (
        <div className="wishlist-grid">
          {items.map((product) => (
            <div key={product._id || product.id} className="wishlist-card">
              <div className="wishlist-card-image" onClick={() => onViewDetail && onViewDetail(product)}>
                <img src={pImg(product)} alt={product.name} />
                <button className="wishlist-remove-btn" onClick={(e) => { e.stopPropagation(); handleRemove(product._id || product.id); }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <div className="wishlist-card-info">
                <span className="wishlist-card-category">{product.category}</span>
                <h3>{product.name}</h3>
                <div className="wishlist-card-price">
                  <span className="wishlist-price">{product.price?.toLocaleString()} ETB</span>
                  {product.oldPrice && <span className="wishlist-old-price">{product.oldPrice.toLocaleString()} ETB</span>}
                </div>
                <button className="wishlist-cart-btn" onClick={() => onAddToCart && onAddToCart(product)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default WishlistPage;
