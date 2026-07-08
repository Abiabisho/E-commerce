/**
 * @module App
 * @description Root application component for Merkato Store.
 * Now powered by backend API with real-time Socket.io and full-stack features.
 */

import { useState, useEffect, useCallback } from 'react';
import './App.css';

// ── Component Imports ──
import Header from './components/Header';
import Home from './components/Home';
import ProductGrid from './components/ProductGrid';
import Sidebar from './components/Sidebar';
import Cart from './components/Cart';
import SupportChat from './components/SupportChat';
import Footer from './components/Footer';
import ProductDetail from './components/ProductDetail';
import AuthModal from './components/AuthModal';
import FomoToast from './components/FomoToast';
import OnboardingWizard from './components/OnboardingWizard';
import Pagination from './components/Pagination';
import { ProductGridSkeleton } from './components/Skeleton';
import ChatWidget from './components/ChatWidget';
import OrderTracking from './components/OrderTracking';
import MobileBottomNav from './components/MobileBottomNav';
import UserProfile from './components/UserProfile';
import WishlistPage from './components/WishlistPage';
import SellPage from './components/BecomeSellerForm';
import AdminDashboard from './components/AdminDashboard';

// ── Context Hooks ──
import { useAuth } from './context/AuthContext';
import { useCart } from './context/CartContext';

// ── API ──
import { productAPI, categoryAPI, orderAPI, paymentAPI } from './services/api';
import toast from 'react-hot-toast';

function App() {
  const { user, isAuthenticated, logout } = useAuth();
  const { addToCart, cartItems, cartTotal, cartCount, updateQuantity, removeFromCart, fetchCart } = useCart();

  // ── Theme ──
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('merkato_theme') || 'dark'; } catch { return 'dark'; }
  });

  // ── Navigation ──
  const [currentPage, setCurrentPage] = useState('home');
  const [selectedCategory, setSelectedCategory] = useState('All Products');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // ── Handle Chapa redirect URL: /order-confirmation/:orderId ──
  useEffect(() => {
    const path = window.location.pathname;
    if (path.startsWith('/order-confirmation')) {
      setCurrentPage('orders');
      window.history.replaceState({}, '', '/');
      // Refresh cart — server already cleared it after payment
      fetchCart();
    }
  }, []);

  // ── Products from API ──
  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState('newest');

  // ── Categories from API ──
  const [categories, setCategories] = useState([]);

  // ── Wizard ──
  const [showWizard, setShowWizard] = useState(false);

  // Wizard trigger: show for authenticated users who haven't completed it
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const userId = user.id || user._id;
    const wizardDone = localStorage.getItem(`merkato_wizard_done_${userId}`);
    if (wizardDone === 'true') return;
    // Show wizard after a short delay for smooth page load
    const timer = setTimeout(() => setShowWizard(true), 1500);
    return () => clearTimeout(timer);
  }, [isAuthenticated, user]);

  // ══════════════ EFFECTS ══════════════

  // Theme persistence
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('merkato_theme', theme); } catch {}
  }, [theme]);

  // Scroll-to-top button
  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Check wizard status for new users — show 1.5s after login
  useEffect(() => {
    if (isAuthenticated && user) {
      const userId = user.id || user._id;
      const wizardDone = localStorage.getItem(`merkato_wizard_done_${userId}`);
      if (!wizardDone) {
        const timer = setTimeout(() => setShowWizard(true), 1500);
        return () => clearTimeout(timer);
      }
    } else {
      setShowWizard(false);
    }
  }, [isAuthenticated, user]);

  // Fetch categories on mount
  useEffect(() => {
    fetchCategories();
    fetchHomeProducts();
  }, []);

  // Fetch products when filters change (debounced search)
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (currentPage === 'products') {
      fetchProducts();
    }
  }, [currentPage, selectedCategory, debouncedSearch, page, sortBy]);

  // ══════════════ API CALLS ══════════════

  const fetchCategories = async () => {
    try {
      const { data } = await categoryAPI.getAll();
      setCategories(data.data || []);
    } catch { /* use fallback */ }
  };

  const fetchHomeProducts = async () => {
    try {
      const { data } = await productAPI.getAll({ limit: 200, sort: 'popular' });
      setAllProducts(data.data || []);
    } catch { /* silent */ }
  };

  const fetchProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const params = {
        page,
        limit: 12,
        sort: sortBy,
      };
      if (selectedCategory && selectedCategory !== 'All Products') {
        params.category = selectedCategory;
      }
      if (debouncedSearch) {
        params.search = debouncedSearch;
      }

      const { data } = await productAPI.getAll(params);
      setProducts(data.data || []);
      setTotalPages(data.pagination?.pages || 1);
    } catch {
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }, [page, selectedCategory, debouncedSearch, sortBy]);

  // ══════════════ HANDLERS ══════════════

  const handleNavClick = (page) => {
    setCurrentPage(page);
    setPage(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToProducts = () => handleNavClick('products');
  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  const handleCategorySelect = (cat) => {
    setSelectedCategory(cat);
    setPage(1);
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    setPage(1);
  };

  const handleViewDetail = async (product) => {
    try {
      const { data } = await productAPI.getById(product._id || product.id);
      setSelectedProduct(data.data || product);
    } catch {
      setSelectedProduct(product);
    }
  };

  const handleAddToCart = (product) => {
    addToCart(product);
  };

  const handleRemoveFromCart = (index) => {
    const item = cartItems[index];
    if (item) {
      removeFromCart(item.productId || item._id || item.id);
    }
  };

  const handleUpdateQuantity = (index, change) => {
    const item = cartItems[index];
    if (item) {
      const newQty = (item.quantity || 1) + change;
      updateQuantity(item.productId || item._id || item.id, newQty);
    }
  };

  // ══════════════ RENDER ══════════════

  return (
    <div className="app">
      {/* ── Global Header ── */}
      <Header
        cartCount={cartCount}
        onCartClick={() => handleNavClick('cart')}
        onNavClick={handleNavClick}
        currentPage={currentPage}
        theme={theme}
        onToggleTheme={toggleTheme}
        onAuthClick={() => setShowAuthModal(true)}
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={logout}
      />

      {/* ── FOMO Toast ── */}
      <FomoToast />

      {/* ── Page Router ── */}
      {currentPage === 'home' && (
        <Home
          onNavigateToProducts={navigateToProducts}
          products={allProducts.length > 0 ? allProducts : products}
          onAddToCart={handleAddToCart}
          onViewDetail={handleViewDetail}
        />
      )}

      {currentPage === 'products' && (
        <main className="main-content">
          <aside className="left-section">
            <Sidebar
              selectedCategory={selectedCategory}
              onSelectCategory={handleCategorySelect}
              products={allProducts}
              categories={categories}
            />
          </aside>
          <section className="center-section">
            {productsLoading ? (
              <ProductGridSkeleton count={12} />
            ) : (
              <>
                <ProductGrid
                  products={products}
                  searchQuery={searchQuery}
                  onSearchChange={handleSearch}
                  onAddToCart={handleAddToCart}
                  onViewDetail={handleViewDetail}
                  allProducts={allProducts}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                />
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onPageChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                />
              </>
            )}
          </section>
        </main>
      )}

      {currentPage === 'cart' && (
        <main className="main-content">
          <section className="center-section">
            <Cart
              items={cartItems}
              total={cartTotal}
              onRemoveItem={handleRemoveFromCart}
              onUpdateQuantity={handleUpdateQuantity}
            />
          </section>
        </main>
      )}

      {currentPage === 'contact' && <SupportChat />}

      {currentPage === 'support' && <SupportChat />}

      {currentPage === 'orders' && <OrderTracking />}

      {currentPage === 'profile' && <UserProfile onNavigate={handleNavClick} />}

      {currentPage === 'wishlist' && (
        <WishlistPage onAddToCart={handleAddToCart} onViewDetail={handleViewDetail} />
      )}

      {currentPage === 'sell' && <SellPage onAuthClick={() => setShowAuthModal(true)} />}

      {currentPage === 'admin' && <AdminDashboard />}

      {/* ── Footer ── */}
      <Footer onNavClick={handleNavClick} />

      {/* ── Product Detail Modal ── */}
      {selectedProduct && (
        <ProductDetail
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
          onChatSeller={(product) => {
            setSelectedProduct(null);
            setCurrentPage('support');
            toast.success(`Opening chat about "${product.name}"...`);
          }}
          onBuyNow={async (product, qty) => {
            if (!isAuthenticated) { setShowAuthModal(true); return; }
            const addresses = JSON.parse(localStorage.getItem('merkato_addresses') || '[]');
            const addr = addresses.find(a => a.isDefault) || addresses[0];
            if (!addr) {
              toast.error('Please add a shipping address in your profile first');
              setCurrentPage('profile');
              return;
            }
            const addrStr = `${addr.street || ''}, ${addr.subCity ? addr.subCity + ', ' : ''}${addr.city || 'Addis Ababa'}`;
            try {
              const orderData = {
                items: [{ productId: product._id || product.id, quantity: qty || 1, price: product.price }],
                totalPrice: product.price * (qty || 1),
                shippingAddress: addrStr,
              };
              const { data: orderRes } = await orderAPI.create(orderData);
              const orderId = orderRes.data?._id || orderRes.data?.id;
              const { data: payRes } = await paymentAPI.initializeChapa({ orderId });
              if (payRes.data?.checkoutUrl) { window.location.href = payRes.data.checkoutUrl; }
              else { setSelectedProduct(null); setCurrentPage('orders'); }
            } catch (err) {
              const toast = (await import('react-hot-toast')).default;
              toast.error(err.response?.data?.message || 'Checkout failed');
            }
          }}
        />
      )}

      {/* ── Auth Modal ── */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
      />

      {/* ── Onboarding Wizard ── */}
      {showWizard && (
        <OnboardingWizard onComplete={() => { setShowWizard(false); const uid = user?.id || user?._id || ''; localStorage.setItem(`merkato_wizard_done_${uid}`, 'true'); }} />
      )}

      {/* ── Chat Widget ── */}
      <ChatWidget />

      {/* ── Mobile Bottom Nav ── */}
      <MobileBottomNav
        currentPage={currentPage}
        onNavClick={handleNavClick}
        onAuthClick={() => setShowAuthModal(true)}
      />

      {/* ── Scroll to Top ── */}
      {showScrollTop && (
        <button className="scroll-top-btn" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Scroll to top">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15"></polyline></svg>
        </button>
      )}
    </div>
  );
}

export default App;
