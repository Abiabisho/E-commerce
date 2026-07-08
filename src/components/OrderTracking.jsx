/**
 * @component OrderTracking
 * @description Order tracking page with visual stepper and order details.
 */

import { useState, useEffect } from 'react';
import './OrderTracking.css';
import { useAuth } from '../context/AuthContext';
import { orderAPI } from '../services/api';

const STATUS_STEPS = [
  { key: 'pending', label: 'Order Placed', icon: '📋' },
  { key: 'confirmed', label: 'Confirmed', icon: '✅' },
  { key: 'processing', label: 'Processing', icon: '⚙️' },
  { key: 'shipped', label: 'Shipped', icon: '🚚' },
  { key: 'delivered', label: 'Delivered', icon: '📦' },
];

function OrderTracking() {
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchOrders = async () => {
    try {
      const { data } = await orderAPI.getAll();
      setOrders(data.data || []);
    } catch { /* silent */ } finally { setLoading(false); }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchOrders();
    // Auto-refresh every 30s to see live tracking updates
    const interval = setInterval(fetchOrders, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="order-tracking-container">
        <div className="order-empty">
          <span className="order-empty-icon">🔒</span>
          <h3>Sign in to view orders</h3>
          <p>Track your orders and delivery status after signing in.</p>
        </div>
      </div>
    );
  }

  const getStepIndex = (status) => STATUS_STEPS.findIndex(s => s.key === status);

  return (
    <div className="order-tracking-container">
      <h2 className="order-tracking-title">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>
        My Orders
      </h2>

      {loading ? (
        <div className="order-loading">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="order-empty">
          <span className="order-empty-icon">📭</span>
          <h3>No orders yet</h3>
          <p>Your order history will appear here once you make a purchase.</p>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map(order => {
            const currentStep = getStepIndex(order.status);
            const isExpanded = selectedOrder === order._id;

            return (
              <div key={order._id} className={`order-card ${isExpanded ? 'expanded' : ''}`}>
                <div className="order-card-header" onClick={() => setSelectedOrder(isExpanded ? null : order._id)}>
                  <div className="order-header-left">
                    <span className="order-id">#{order.trackingNumber || order._id?.slice(-8)}</span>
                    <span className={`order-status-badge status-${order.status}`}>{order.status}</span>
                  </div>
                  <div className="order-header-right">
                    <span className="order-total">{(order.totalPrice || order.total || 0).toLocaleString()} ETB</span>
                    <span className="order-date">{new Date(order.createdAt).toLocaleDateString()}</span>
                    <svg className={`order-chevron ${isExpanded ? 'rotated' : ''}`} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
                  </div>
                </div>

                {isExpanded && (
                  <div className="order-card-body">
                    {/* Stepper */}
                    <div className="order-stepper">
                      {STATUS_STEPS.map((step, i) => (
                        <div key={step.key} className={`stepper-step ${i <= currentStep ? 'completed' : ''} ${i === currentStep ? 'current' : ''}`}>
                          <div className="stepper-circle">
                            {i <= currentStep ? step.icon : <span className="stepper-num">{i + 1}</span>}
                          </div>
                          <span className="stepper-label">{step.label}</span>
                          {i < STATUS_STEPS.length - 1 && <div className={`stepper-line ${i < currentStep ? 'filled' : ''}`} />}
                        </div>
                      ))}
                    </div>

                    {/* Order Items */}
                    <div className="order-items">
                      {(order.items || []).map((item, i) => (
                        <div key={i} className="order-item">
                          <div className="order-item-info">
                            <span className="order-item-name">{item.name}</span>
                            <span className="order-item-qty">x{item.quantity}</span>
                          </div>
                          <span className="order-item-price">{(item.price * item.quantity).toLocaleString()} ETB</span>
                        </div>
                      ))}
                    </div>

                    {/* Status History */}
                    {order.statusHistory && order.statusHistory.length > 0 && (
                      <div className="order-history">
                        <h4>Status History</h4>
                        {order.statusHistory.map((h, i) => (
                          <div key={i} className="history-item">
                            <span className="history-dot" />
                            <span className="history-status">{h.status}</span>
                            <span className="history-date">{new Date(h.date || h.changedAt || h.timestamp).toLocaleString()}</span>
                            {h.note && <span className="history-note">{h.note}</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default OrderTracking;
