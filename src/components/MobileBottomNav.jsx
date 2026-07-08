/**
 * @component MobileBottomNav
 * @description Fixed bottom navigation bar for mobile devices.
 * Shows Home, Products, Cart, Orders, and Profile tabs.
 */

import './MobileBottomNav.css';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

function MobileBottomNav({ currentPage, onNavClick, onAuthClick }) {
  const { isAuthenticated } = useAuth();
  const { cartCount } = useCart();

  const tabs = [
    { id: 'home', label: 'Home', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
    { id: 'products', label: 'Shop', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg> },
    { id: 'cart', label: 'Cart', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>, badge: cartCount },
    { id: 'orders', label: 'Orders', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg> },
    { id: 'profile', label: 'Me', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> },
  ];

  const handleTabClick = (tabId) => {
    if (tabId === 'profile' && !isAuthenticated) {
      onAuthClick();
      return;
    }
    onNavClick(tabId);
  };

  return (
    <nav className="mobile-bottom-nav">
      {tabs.map(tab => (
        <button
          key={tab.id}
          className={`mobile-nav-tab ${currentPage === tab.id ? 'active' : ''}`}
          onClick={() => handleTabClick(tab.id)}
        >
          <div className="mobile-nav-icon">
            {tab.icon}
            {tab.badge > 0 && <span className="mobile-nav-badge">{tab.badge}</span>}
          </div>
          <span className="mobile-nav-label">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}

export default MobileBottomNav;
