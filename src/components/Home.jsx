// ======================== HOME PAGE — AliExpress-Inspired ========================
import { useState, useEffect, useRef } from 'react';
import './Home.css';

function Home({ onNavigateToProducts, products = [], onAddToCart, onViewDetail }) {
  const [failedImages, setFailedImages] = useState(new Set());
  const [currentBanner, setCurrentBanner] = useState(0);
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });

  // Helpers
  const pid = (p) => p._id || p.id;
  const pImg = (p) => {
    const img = Array.isArray(p.images) ? p.images[0] : p.image;
    return img || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop';
  };
  const getRating = (p) => {
    const id = typeof pid(p) === 'string' ? pid(p).charCodeAt(0) : pid(p);
    return (((id * 7 + 3) % 10) / 10 * 1.5 + 3.5).toFixed(1);
  };
  const getSold = (p) => {
    const id = typeof pid(p) === 'string' ? pid(p).charCodeAt(2) || 50 : pid(p);
    return Math.floor(((id * 13 + 7) % 500) + 50);
  };
  const getDiscount = (p) => p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;

  // Banner carousel
  // Load admin ads from localStorage
  const [adminAds, setAdminAds] = useState([]);
  useEffect(() => {
    try {
      const ads = JSON.parse(localStorage.getItem('merkato_ads') || '[]');
      const activeAds = ads.filter(a => a.active !== false);
      setAdminAds(activeAds);
    } catch { setAdminAds([]); }
    // Listen for ad updates
    const handler = () => {
      try {
        const ads = JSON.parse(localStorage.getItem('merkato_ads') || '[]');
        setAdminAds(ads.filter(a => a.active !== false));
      } catch {}
    };
    window.addEventListener('storage', handler);
    window.addEventListener('merkato_ads_updated', handler);
    return () => { window.removeEventListener('storage', handler); window.removeEventListener('merkato_ads_updated', handler); };
  }, []);

  // Banner carousel — admin ads first, then defaults
  const defaultBanners = [
    { title: "Your favorite\nshop is", highlight: "here", subtitle: "DISCOUNT 30%", gradient: "linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)", img: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&h=400&fit=crop" },
    { title: "Super Deals\nUp to", highlight: "60% OFF", subtitle: "Limited Time Offer", gradient: "linear-gradient(135deg, #fce4ec 0%, #f8bbd0 100%)", img: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800&h=400&fit=crop" },
    { title: "New Arrivals\nShop", highlight: "Now", subtitle: "Free Shipping on 2750+ ETB", gradient: "linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%)", img: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&h=400&fit=crop" },
  ];
  // Convert admin ads to banner format
  const adBanners = adminAds.map(ad => ({
    title: ad.title || 'Special Offer',
    highlight: ad.highlight || '',
    subtitle: ad.subtitle || '',
    gradient: ad.gradient || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    img: ad.image || '',
    isAd: true,
    link: ad.link || '',
  }));
  const banners = [...adBanners, ...defaultBanners];

  useEffect(() => {
    const timer = setInterval(() => setCurrentBanner(p => (p + 1) % banners.length), 5000);
    return () => clearInterval(timer);
  }, []);

  // Countdown timer
  useEffect(() => {
    const calc = () => {
      const now = new Date();
      const end = new Date(now); end.setHours(23, 59, 59, 999);
      const diff = end - now;
      return { hours: Math.floor((diff / 3600000) % 24), minutes: Math.floor((diff / 60000) % 60), seconds: Math.floor((diff / 1000) % 60) };
    };
    setTimeLeft(calc());
    const t = setInterval(() => setTimeLeft(calc()), 1000);
    return () => clearInterval(t);
  }, []);

  // Scroll animation
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    document.querySelectorAll('.animate-section').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [products]);

  const handleImageError = (id) => setFailedImages(prev => new Set(prev).add(id));

  // Product slices — use ALL products
  const allValid = products.filter(p => !failedImages.has(pid(p)));
  const flashDeals = [...allValid].filter(p => p.oldPrice && p.oldPrice > p.price).slice(0, 10);
  const superDeals = [...allValid].sort((a, b) => a.price - b.price).slice(0, 6);
  const recommended = [...allValid].sort(() => 0.5 - Math.random()).slice(0, 20);
  const topPicks = [...allValid].sort((a, b) => b.price - a.price).slice(0, 12);

  // Categories
  const categories = [
    { name: 'Electronics', emoji: '📱', color: '#e3f2fd' },
    { name: 'Clothing', emoji: '👗', color: '#fce4ec' },
    { name: 'Home & Living', emoji: '🏠', color: '#e8f5e9' },
    { name: 'Food & Beverage', emoji: '🍕', color: '#fff3e0' },
    { name: 'Beauty & Health', emoji: '💄', color: '#f3e5f5' },
    { name: 'Sports & Outdoors', emoji: '⚽', color: '#e0f7fa' },
  ];

  const pad = (n) => String(n).padStart(2, '0');

  return (
    <div className="home-container">

      {/* ═══════ CATEGORY QUICK-LINKS BAR ═══════ */}
      <div className="category-bar animate-section">
        {categories.map(cat => (
          <button key={cat.name} className="category-pill" style={{ '--pill-bg': cat.color }}
            onClick={() => onNavigateToProducts && onNavigateToProducts(cat.name)}>
            <span className="pill-emoji">{cat.emoji}</span>
            <span className="pill-name">{cat.name}</span>
          </button>
        ))}
      </div>

      {/* ═══════ HERO BANNER CAROUSEL ═══════ */}
      <section className="hero-banner animate-section">
        <div className="banner-carousel">
          {banners.map((b, i) => (
            <div key={i} className={`banner-slide ${i === currentBanner ? 'active' : ''}`} style={{ background: b.gradient }}>
              <div className="banner-text">
                <h1>{b.title.split('\n').map((line, j) => <span key={j}>{line}<br/></span>)}
                  <em className="banner-highlight">{b.highlight}</em>
                </h1>
                <p className="banner-sub">*{b.subtitle}</p>
                <button className="banner-cta" onClick={onNavigateToProducts}>Shop Now →</button>
              </div>
              <div className="banner-image">
                <img src={b.img} alt="banner" />
              </div>
            </div>
          ))}
        </div>
        <div className="banner-dots">
          {banners.map((_, i) => (
            <button key={i} className={`banner-dot ${i === currentBanner ? 'active' : ''}`} onClick={() => setCurrentBanner(i)} />
          ))}
        </div>
      </section>

      {/* ═══════ SALE COUNTDOWN STRIP ═══════ */}
      <div className="sale-strip animate-section">
        <div className="sale-strip-left">
          <span className="sale-timer-label">Sale Ends in:</span>
          <div className="sale-timer">
            <span className="timer-box">{pad(timeLeft.hours)}</span>
            <span className="timer-sep">:</span>
            <span className="timer-box">{pad(timeLeft.minutes)}</span>
            <span className="timer-sep">:</span>
            <span className="timer-box">{pad(timeLeft.seconds)}</span>
          </div>
        </div>
        <div className="sale-strip-right">
          <span className="sale-badge">UP TO 60% OFF</span>
          <span className="sale-code">Code: <strong>MERKATO2026</strong></span>
        </div>
      </div>

      {/* ═══════ FLASH DEALS — Horizontal Scroll ═══════ */}
      <section className="home-section animate-section">
        <div className="section-header">
          <div className="section-title-group">
            <h2>⚡ Flash Deals</h2>
            <span className="section-timer">Ends in {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}</span>
          </div>
          <button className="view-all-btn" onClick={onNavigateToProducts}>VIEW ALL →</button>
        </div>
        <div className="flash-scroll">
          {(flashDeals.length > 0 ? flashDeals : superDeals).map(product => (
            <div key={pid(product)} className="flash-card" onClick={() => onViewDetail && onViewDetail(product)}>
              <div className="flash-img-wrap">
                <img src={pImg(product)} alt={product.name} onError={() => handleImageError(pid(product))} />
                {getDiscount(product) > 0 && <span className="flash-discount">-{getDiscount(product)}%</span>}
                <div className="watermark-overlay">Merkato</div>
              </div>
              <div className="flash-info">
                <span className="flash-price">{product.price?.toLocaleString()} ETB</span>
                {product.oldPrice && <span className="flash-old">{product.oldPrice.toLocaleString()} ETB</span>}
                <span className="flash-sold">{getSold(product)} sold</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════ SUPER DEALS GRID ═══════ */}
      <section className="home-section animate-section">
        <div className="section-header">
          <h2>🔥 SuperDeals</h2>
          <button className="view-all-btn" onClick={onNavigateToProducts}>VIEW ALL →</button>
        </div>
        <div className="deals-grid">
          {superDeals.map(product => (
            <div key={pid(product)} className="deal-card" onClick={() => onViewDetail && onViewDetail(product)}>
              <div className="deal-img">
                <img src={pImg(product)} alt={product.name} onError={() => handleImageError(pid(product))} />
                <div className="watermark-overlay">Merkato</div>
                <button className="deal-cart-btn" onClick={(e) => { e.stopPropagation(); onAddToCart && onAddToCart(product); }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                </button>
              </div>
              <div className="deal-info">
                <h3>{product.name}</h3>
                <div className="deal-rating">
                  <span className="stars">{'★'.repeat(Math.floor(getRating(product)))}{'☆'.repeat(5 - Math.floor(getRating(product)))}</span>
                  <span className="rating-num">{getRating(product)}</span>
                  <span className="sold-count">{getSold(product)} sold</span>
                </div>
                <div className="deal-prices">
                  <span className="deal-price">{product.price?.toLocaleString()} ETB</span>
                  {product.oldPrice && <span className="deal-old-price">{product.oldPrice.toLocaleString()} ETB</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════ RECOMMENDED FOR YOU ═══════ */}
      <section className="home-section animate-section">
        <div className="section-header">
          <h2>💎 Recommended for you</h2>
          <button className="view-all-btn" onClick={onNavigateToProducts}>VIEW ALL →</button>
        </div>
        <div className="recommended-grid">
          {recommended.map(product => (
            <div key={pid(product)} className="rec-card" onClick={() => onViewDetail && onViewDetail(product)}>
              <div className="rec-img">
                <img src={pImg(product)} alt={product.name} onError={() => handleImageError(pid(product))} />
                <div className="watermark-overlay">Merkato</div>
              </div>
              <div className="rec-info">
                <h4>{product.name}</h4>
                <div className="rec-price-row">
                  <span className="rec-price">{product.price?.toLocaleString()} ETB</span>
                  {product.oldPrice && <span className="rec-old">{product.oldPrice.toLocaleString()}</span>}
                </div>
                <div className="rec-meta">
                  <span className="rec-stars">★ {getRating(product)}</span>
                  <span className="rec-sold">{getSold(product)} sold</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════ TOP PICKS ═══════ */}
      <section className="home-section animate-section">
        <div className="section-header">
          <h2>🏆 Top Picks</h2>
          <button className="view-all-btn" onClick={onNavigateToProducts}>VIEW ALL →</button>
        </div>
        <div className="recommended-grid">
          {topPicks.map(product => (
            <div key={pid(product)} className="rec-card" onClick={() => onViewDetail && onViewDetail(product)}>
              <div className="rec-img">
                <img src={pImg(product)} alt={product.name} onError={() => handleImageError(pid(product))} />
                <div className="watermark-overlay">Merkato</div>
              </div>
              <div className="rec-info">
                <h4>{product.name}</h4>
                <div className="rec-price-row">
                  <span className="rec-price">{product.price?.toLocaleString()} ETB</span>
                  {product.oldPrice && <span className="rec-old">{product.oldPrice.toLocaleString()}</span>}
                </div>
                <div className="rec-meta">
                  <span className="rec-stars">★ {getRating(product)}</span>
                  <span className="rec-sold">{getSold(product)} sold</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════ TRUST STRIP ═══════ */}
      <div className="trust-strip animate-section">
        <div className="trust-item"><span className="trust-icon">🚚</span><span>Free Shipping</span><small>On orders 2,750+ ETB</small></div>
        <div className="trust-item"><span className="trust-icon">🛡️</span><span>Buyer Protection</span><small>Full refund guarantee</small></div>
        <div className="trust-item"><span className="trust-icon">↩️</span><span>Easy Returns</span><small>30-day return policy</small></div>
        <div className="trust-item"><span className="trust-icon">💬</span><span>24/7 Support</span><small>Chat with us anytime</small></div>
      </div>
    </div>
  );
}

export default Home;
