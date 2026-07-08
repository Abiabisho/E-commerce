/**
 * @component Footer
 * @description Site-wide footer with multiple sections:
 * - Store information and description
 * - Quick navigation links
 * - Customer service links
 * - Payment methods (Ethiopian + International)
 * - Download mobile app section with QR code
 * - Social media links
 * - Copyright and legal links
 */

import './Footer.css';

function Footer({ onNavClick }) {
  return (
    <footer className="footer">
      {/* ─── DOWNLOAD APP BANNER ─── */}
      <div className="app-download-banner">
        <div className="app-download-container">
          <div className="app-download-text">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
              <line x1="12" y1="18" x2="12.01" y2="18"></line>
            </svg>
            <div>
              <h3>Download the Merkato App</h3>
              <p>Shop faster, get exclusive app-only deals and real-time order tracking.</p>
            </div>
          </div>
          <div className="app-download-buttons">
            {/* Google Play Store Button */}
            <button className="app-store-btn">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92zm10.89 10.893l2.302 2.302-10.937 6.333 8.635-8.635zm3.199-1.707l2.644 1.531c.576.334.576 1.165 0 1.498L17.7 15.56l-2.509-2.509 2.509-2.051zM5.864 2.658L16.8 8.99l-2.302 2.302L5.864 2.658z"/>
              </svg>
              <div>
                <span className="store-label">GET IT ON</span>
                <span className="store-name">Google Play</span>
              </div>
            </button>
            {/* Apple App Store Button */}
            <button className="app-store-btn">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
              </svg>
              <div>
                <span className="store-label">Download on the</span>
                <span className="store-name">App Store</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* ─── MAIN FOOTER CONTENT ─── */}
      <div className="footer-main">
        <div className="footer-container">
          {/* Column 1: Store Info */}
          <div className="footer-col">
            <div className="footer-logo">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <path d="M16 10a4 4 0 0 1-8 0"></path>
              </svg>
              <span>Merkato<strong>.com</strong></span>
            </div>
            <p className="footer-desc">Ethiopia's premier online marketplace. Quality products, fast delivery, and trusted payments.</p>
            {/* Social Media Icons */}
            <div className="footer-social">
              {/* Facebook */}
              <a href="#" className="social-link" aria-label="Facebook">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
              </a>
              {/* Instagram */}
              <a href="#" className="social-link" aria-label="Instagram">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
              </a>
              {/* Twitter/X */}
              <a href="#" className="social-link" aria-label="Twitter">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              {/* Telegram */}
              <a href="#" className="social-link" aria-label="Telegram">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0h-.056zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.479.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul>
              <li><button onClick={() => onNavClick('home')}>Home</button></li>
              <li><button onClick={() => onNavClick('products')}>Products</button></li>
              <li><button onClick={() => onNavClick('sell')}>Sell on Merkato</button></li>
              <li><button onClick={() => onNavClick('wishlist')}>My Wishlist</button></li>
              <li><button onClick={() => onNavClick('profile')}>My Account</button></li>
            </ul>
          </div>

          {/* Column 3: Customer Service */}
          <div className="footer-col">
            <h4>Customer Service</h4>
            <ul>
              <li><button>Help Center</button></li>
              <li><button onClick={() => onNavClick('orders')}>Track Order</button></li>
              <li><button>Return Policy</button></li>
              <li><button>Become a Seller</button></li>
              <li><button>FAQs</button></li>
            </ul>
          </div>

          {/* Column 4: Payment Methods */}
          <div className="footer-col">
            <h4>We Accept</h4>
            <div className="payment-methods">
              {/* Chapa — Only Payment Method */}
              <div className="payment-badge chapa">Chapa ✓</div>
              <p className="chapa-note">Pay via TeleBirr, CBE Birr, M-Pesa & more through Chapa</p>
            </div>
            <div className="payment-secure">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
              <span>Secured by 256-bit SSL Encryption</span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── BOTTOM BAR ─── */}
      <div className="footer-bottom">
        <div className="footer-bottom-container">
          <p>&copy; 2026 Merkato.com — All rights reserved.</p>
          <div className="footer-legal">
            <button>Privacy Policy</button>
            <button>Terms of Service</button>
            <button>Cookie Policy</button>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
