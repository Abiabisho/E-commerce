// ======================== CART — Chapa Only + Promo Code + Address Selection ========================
import { useState, useEffect } from 'react';
import './Cart.css';
import { useAuth } from '../context/AuthContext';
import { orderAPI, paymentAPI } from '../services/api';
import toast from 'react-hot-toast';

const PROMO_CODES = {
  'MERKATO2026': { discount: 10, type: 'percent' },
  'WELCOME': { discount: 15, type: 'percent' },
  'SAVE500': { discount: 500, type: 'flat' },
  'FREESHIP': { discount: 0, type: 'freeship' },
};

function Cart({ items, total, onRemoveItem, onUpdateQuantity }) {
  const { isAuthenticated, user } = useAuth();
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);

  // Load saved addresses from localStorage
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('merkato_addresses') || '[]');
      setAddresses(saved);
      const def = saved.find(a => a.isDefault) || saved[0];
      if (def) setSelectedAddress(def);
    } catch { /* ignore */ }
  }, []);

  // Apply promo code
  const applyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    const promo = PROMO_CODES[code];
    if (promo) {
      setAppliedPromo({ code, ...promo });
      toast.success(`Promo "${code}" applied! ${promo.type === 'percent' ? `${promo.discount}% off` : promo.type === 'flat' ? `${promo.discount} ETB off` : 'Free shipping!'}`);
    } else {
      toast.error('Invalid promo code');
    }
  };

  // Calculations
  const shipping = total > 2750 || appliedPromo?.type === 'freeship' ? 0 : 350;
  const promoDiscount = appliedPromo ? (appliedPromo.type === 'percent' ? Math.round(total * appliedPromo.discount / 100) : appliedPromo.type === 'flat' ? appliedPromo.discount : 0) : 0;
  const grandTotal = Math.max(0, total - promoDiscount + shipping);

  // Chapa checkout
  const handleChapaCheckout = async () => {
    if (!isAuthenticated) { toast.error('Please sign in first'); return; }
    if (items.length === 0) { toast.error('Cart is empty'); return; }
    if (!selectedAddress) { toast.error('Please add a shipping address in your profile first'); return; }
    setProcessing(true);
    try {
      const addrStr = selectedAddress
        ? `${selectedAddress.street || ''}, ${selectedAddress.subCity || ''}, ${selectedAddress.city || 'Addis Ababa'}`
        : 'Addis Ababa, Ethiopia';

      const orderData = {
        items: items.map(i => ({ productId: i.productId || i._id || i.id, quantity: i.quantity || 1, price: i.price })),
        totalPrice: grandTotal,
        promoCode: appliedPromo?.code || null,
        shippingAddress: addrStr,
        fromCart: true,
      };
      const { data: orderRes } = await orderAPI.create(orderData);
      const orderId = orderRes.data?._id || orderRes.data?.id;

      const { data: payRes } = await paymentAPI.initializeChapa({ orderId });
      const checkoutUrl = payRes.data?.checkoutUrl;

      if (checkoutUrl) {
        window.location.href = checkoutUrl;
      } else {
        toast.success('Order placed! Check your phone for Chapa payment prompt.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Checkout failed. Try again.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="cart-container">
      <div className="cart-header-row">
        <h2>🛒 Shopping Cart</h2>
        {items.length > 0 && <span className="cart-item-total">{items.length} {items.length === 1 ? 'item' : 'items'}</span>}
      </div>

      {items.length > 0 ? (
        <div className="cart-layout">
          {/* ── Cart Items ── */}
          <div className="cart-items">
            {items.map((item, index) => (
              <div key={index} className="cart-item">
                <div className="cart-item-image"><img src={item.image} alt={item.name} /></div>
                <div className="cart-item-info">
                  <h4>{item.name}</h4>
                  <p className="cart-item-category">{item.category}</p>
                  <span className="cart-item-price">{item.price?.toLocaleString()} ETB</span>
                </div>
                <div className="cart-item-actions">
                  <div className="cart-qty-controls">
                    <button className="cart-qty-btn" onClick={() => onUpdateQuantity && onUpdateQuantity(index, -1)}>−</button>
                    <span className="cart-qty-value">{item.quantity || 1}</span>
                    <button className="cart-qty-btn" onClick={() => onUpdateQuantity && onUpdateQuantity(index, 1)}>+</button>
                  </div>
                  <button className="remove-btn" onClick={() => onRemoveItem(index)} title="Remove">🗑️</button>
                </div>
              </div>
            ))}
          </div>

          {/* ── Order Summary ── */}
          <div className="cart-summary">
            <h3>Order Summary</h3>

            {/* ── Shipping Address Selection ── */}
            {isAuthenticated && addresses.length > 0 && (
              <div className="cart-address-section">
                <p className="cart-address-label">📍 Shipping Address</p>
                {addresses.map((addr, i) => (
                  <label key={i} className={`cart-address-card${selectedAddress === addr ? ' selected' : ''}`} onClick={() => setSelectedAddress(addr)}>
                    <input type="radio" name="shipping_addr" checked={selectedAddress === addr} onChange={() => setSelectedAddress(addr)} />
                    <div className="cart-address-info">
                      <strong>{addr.label || 'Address'} {addr.isDefault ? '⭐' : ''}</strong>
                      <span>{addr.street}{addr.subCity ? `, ${addr.subCity}` : ''}{addr.city ? `, ${addr.city}` : ''}</span>
                    </div>
                  </label>
                ))}
              </div>
            )}
            {isAuthenticated && addresses.length === 0 && (
              <p className="cart-no-address">📍 No saved addresses — <em>add one in Profile → Shipping Addresses</em></p>
            )}

            {/* Promo Code */}
            <div className="promo-section">
              <div className="promo-input-row">
                <input type="text" placeholder="Enter promo code" value={promoCode} onChange={e => setPromoCode(e.target.value)} onKeyDown={e => e.key === 'Enter' && applyPromo()} />
                <button onClick={applyPromo} disabled={!promoCode.trim()}>Apply</button>
              </div>
              {appliedPromo && (
                <div className="promo-applied">
                  ✅ {appliedPromo.code} — {appliedPromo.type === 'percent' ? `${appliedPromo.discount}% off` : appliedPromo.type === 'flat' ? `${appliedPromo.discount} ETB off` : 'Free shipping!'}
                  <button className="promo-remove" onClick={() => setAppliedPromo(null)}>✕</button>
                </div>
              )}
            </div>

            <div className="summary-divider" />

            <div className="summary-row"><span>Subtotal</span><span className="summary-value">{total.toLocaleString()} ETB</span></div>
            {promoDiscount > 0 && <div className="summary-row discount"><span>Promo Discount</span><span className="summary-value">-{promoDiscount.toLocaleString()} ETB</span></div>}
            <div className="summary-row"><span>Shipping</span><span className="summary-value">{shipping === 0 ? <span className="free-shipping">FREE</span> : `${shipping} ETB`}</span></div>
            {shipping > 0 && <div className="shipping-hint">Add {(2750 - total).toLocaleString()} ETB more for free shipping!</div>}
            <div className="summary-divider" />
            <div className="summary-row total"><span>Total</span><span className="summary-value">{grandTotal.toLocaleString()} ETB</span></div>

            {/* Chapa Checkout Button */}
            <button className="chapa-checkout-btn" onClick={handleChapaCheckout} disabled={processing}>
              {processing ? (
                <span>⏳ Processing...</span>
              ) : (
                <>
                  <span className="chapa-logo">Chapa</span>
                  <span>Pay with Chapa</span>
                </>
              )}
            </button>
            <p className="chapa-desc">Pay securely via TeleBirr, CBE Birr, M-Pesa, Amole or bank transfer.</p>

            <div className="trust-badges">
              <span>🔒 Secure Payment</span>
              <span>🛡️ Buyer Protection</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="empty-cart">
          <span style={{ fontSize: 56 }}>🛒</span>
          <h3>Your cart is empty</h3>
          <p className="empty-cart-hint">Add some products to get started!</p>
        </div>
      )}
    </div>
  );
}

export default Cart;
