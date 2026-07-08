// ======================== CART CONTEXT ========================
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartAPI } from '../services/api';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // Fetch cart on auth
  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
    } else {
      // Load from localStorage for guests
      try {
        const stored = JSON.parse(localStorage.getItem('guestCart') || '[]');
        setCartItems(stored);
        recalculate(stored);
      } catch { setCartItems([]); }
    }
  }, [isAuthenticated]);

  const recalculate = (items) => {
    const total = items.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0);
    const count = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
    setCartTotal(total);
    setCartCount(count);
  };

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const { data } = await cartAPI.get();
      const items = data.data?.items || [];
      setCartItems(items);
      recalculate(items);
    } catch {
      setCartItems([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const addToCart = useCallback(async (product, quantity = 1) => {
    if (isAuthenticated) {
      try {
        const { data } = await cartAPI.addItem(product._id || product.id, quantity);
        const items = data.data?.items || [];
        setCartItems(items);
        recalculate(items);
        toast.success(`${product.name} added to cart!`);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to add to cart');
      }
    } else {
      // Guest cart (localStorage)
      setCartItems(prev => {
        const existing = prev.find(i => (i.productId || i._id || i.id) === (product._id || product.id));
        let updated;
        if (existing) {
          updated = prev.map(i =>
            (i.productId || i._id || i.id) === (product._id || product.id)
              ? { ...i, quantity: (i.quantity || 1) + quantity }
              : i
          );
        } else {
          updated = [...prev, { ...product, productId: product._id || product.id, quantity }];
        }
        localStorage.setItem('guestCart', JSON.stringify(updated));
        recalculate(updated);
        toast.success(`${product.name} added to cart!`);
        return updated;
      });
    }
  }, [isAuthenticated]);

  const updateQuantity = useCallback(async (productId, quantity) => {
    if (quantity < 1) return removeFromCart(productId);

    if (isAuthenticated) {
      try {
        const { data } = await cartAPI.updateQuantity(productId, quantity);
        const items = data.data?.items || [];
        setCartItems(items);
        recalculate(items);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to update');
      }
    } else {
      setCartItems(prev => {
        const updated = prev.map(i =>
          (i.productId || i._id || i.id) === productId ? { ...i, quantity } : i
        );
        localStorage.setItem('guestCart', JSON.stringify(updated));
        recalculate(updated);
        return updated;
      });
    }
  }, [isAuthenticated]);

  const removeFromCart = useCallback(async (productId) => {
    if (isAuthenticated) {
      try {
        const { data } = await cartAPI.removeItem(productId);
        const items = data.data?.items || [];
        setCartItems(items);
        recalculate(items);
        toast.success('Item removed from cart');
      } catch { toast.error('Failed to remove'); }
    } else {
      setCartItems(prev => {
        const updated = prev.filter(i => (i.productId || i._id || i.id) !== productId);
        localStorage.setItem('guestCart', JSON.stringify(updated));
        recalculate(updated);
        toast.success('Item removed from cart');
        return updated;
      });
    }
  }, [isAuthenticated]);

  const clearCart = useCallback(async () => {
    if (isAuthenticated) {
      try {
        await cartAPI.clear();
        setCartItems([]);
        setCartTotal(0);
        setCartCount(0);
      } catch { /* silent */ }
    } else {
      localStorage.removeItem('guestCart');
      setCartItems([]);
      setCartTotal(0);
      setCartCount(0);
    }
  }, [isAuthenticated]);

  return (
    <CartContext.Provider value={{
      cartItems,
      cartTotal,
      cartCount,
      loading,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      fetchCart,
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}

export default CartContext;
