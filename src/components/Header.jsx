// ======================== HEADER COMPONENT ========================
// Top navigation bar with notification bell, user menu, and cart badge

import { useState, useRef, useEffect } from 'react';
import './Header.css';
import NotificationBell from './NotificationBell';

function Header({ cartCount, onCartClick, onNavClick, currentPage, theme, onToggleTheme, onAuthClick, isAuthenticated, user, onLogout }) {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Get profile picture from localStorage (per-user)
  const uid = user?.id || user?._id || '';
  const profilePic = (() => { try { return localStorage.getItem(`merkato_profile_img_${uid}`) || null; } catch { return null; } })();

  useEffect(() => {
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <header className="header">
      <div className="header-container">
        {/* ── LOGO ── */}
        <div className="header-logo" onClick={() => onNavClick('home')}>
          <svg className="logo-svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <path d="M16 10a4 4 0 0 1-8 0"></path>
          </svg>
          <h2>Merkato<span className="logo-accent">.com</span></h2>
        </div>
        
        {/* ── HAMBURGER (mobile only) ── */}
        <button className="hamburger-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Toggle menu">
          {mobileMenuOpen ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          )}
        </button>

        {/* ── NAVIGATION ── */}
        <nav className={`navbar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
          <button className={`nav-link ${currentPage === 'home' ? 'active' : ''}`} onClick={() => { onNavClick('home'); setMobileMenuOpen(false); }}>Home</button>
          <button className={`nav-link ${currentPage === 'products' ? 'active' : ''}`} onClick={() => { onNavClick('products'); setMobileMenuOpen(false); }}>Products</button>
          <button className={`nav-link ${currentPage === 'sell' ? 'active' : ''}`} onClick={() => { onNavClick('sell'); setMobileMenuOpen(false); }}>Sell</button>
          <button className={`nav-link mobile-only ${currentPage === 'support' ? 'active' : ''}`} onClick={() => { onNavClick('support'); setMobileMenuOpen(false); }}>🎧 Support</button>
          <button className={`nav-link mobile-only ${currentPage === 'orders' ? 'active' : ''}`} onClick={() => { onNavClick('orders'); setMobileMenuOpen(false); }}>📦 Orders</button>
          <button className={`nav-link mobile-only ${currentPage === 'wishlist' ? 'active' : ''}`} onClick={() => { onNavClick('wishlist'); setMobileMenuOpen(false); }}>❤️ Wishlist</button>
          <button className={`nav-link mobile-only ${currentPage === 'profile' ? 'active' : ''}`} onClick={() => { isAuthenticated ? (() => { onNavClick('profile'); setMobileMenuOpen(false); })() : (() => { onAuthClick(); setMobileMenuOpen(false); })(); }}>👤 {isAuthenticated ? 'Profile' : 'Sign In'}</button>
        </nav>

        {/* ── Mobile overlay ── */}
        {mobileMenuOpen && <div className="mobile-nav-overlay" onClick={() => setMobileMenuOpen(false)} />}

        {/* ── RIGHT SIDE ── */}
        <div className="header-right">
          {/* Theme toggle */}
          <button className="header-icon-btn theme-toggle" onClick={onToggleTheme} title={theme === 'light' ? 'Dark Mode' : 'Light Mode'} aria-label="Toggle theme">
            {theme === 'light' ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
            )}
          </button>

          {/* Support headset icon */}
          <button className="header-icon-btn support-btn" onClick={() => onNavClick('support')} title="Customer Support" aria-label="Support">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"></path><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path></svg>
          </button>

          {/* Notification Bell (only when logged in) */}
          {isAuthenticated && <NotificationBell />}

          {/* User Account */}
          {isAuthenticated ? (
            <div className="user-menu-wrap" ref={menuRef}>
              <button className="header-icon-btn user-btn user-logged-in" onClick={() => setShowUserMenu(!showUserMenu)} title={user?.fullName || 'Account'}>
                <div className="user-avatar-sm">
                  {profilePic ? <img src={profilePic} alt="" className="avatar-img" /> : (user?.fullName?.charAt(0)?.toUpperCase() || 'U')}
                </div>
              </button>
              {showUserMenu && (
                <div className="user-dropdown">
                  <div className="user-dropdown-header">
                    <div className="user-avatar-lg">{profilePic ? <img src={profilePic} alt="" className="avatar-img" /> : (user?.fullName?.charAt(0)?.toUpperCase() || 'U')}</div>
                    <div>
                      <p className="user-dropdown-name">{user?.fullName}</p>
                      <p className="user-dropdown-email">{user?.email}</p>
                    </div>
                  </div>
                  <div className="user-dropdown-divider" />
                  <button className="user-dropdown-item" onClick={() => { setShowUserMenu(false); onNavClick('profile'); }}>
                    👤 My Profile
                  </button>
                  <button className="user-dropdown-item" onClick={() => { setShowUserMenu(false); onNavClick('orders'); }}>
                    📦 My Orders
                  </button>
                  <button className="user-dropdown-item" onClick={() => { setShowUserMenu(false); onNavClick('wishlist'); }}>
                    ❤️ Wishlist
                  </button>
                  <button className="user-dropdown-item" onClick={() => { setShowUserMenu(false); onNavClick('sell'); }}>
                    🏪 Sell / Post Ad
                  </button>
                  {user?.role === 'admin' && (
                    <button className="user-dropdown-item" onClick={() => { setShowUserMenu(false); onNavClick('admin'); }}>
                      ⚙️ Admin Dashboard
                    </button>
                  )}
                  <div className="user-dropdown-divider" />
                  <button className="user-dropdown-item logout-item" onClick={() => { setShowUserMenu(false); onLogout(); }}>
                    🚪 Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button className="header-icon-btn user-btn" onClick={onAuthClick} title="Sign In / Register" aria-label="Account">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </button>
          )}

          {/* Cart */}
          <button className="header-icon-btn cart-icon" onClick={onCartClick} title="Shopping Cart" aria-label="Shopping Cart">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="21" r="1"></circle>
              <circle cx="20" cy="21" r="1"></circle>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
            {cartCount > 0 && <span className="cart-count" key={cartCount}>{cartCount}</span>}
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;
