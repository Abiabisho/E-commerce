/**
 * @component AdminDashboard
 * @description Professional admin dashboard with real-time stats, user/seller management,
 * order tracking, reports review, and CRUD operations.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import './AdminDashboard.css';
import { useAuth } from '../context/AuthContext';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

function AdminDashboard() {
  const { user, isAuthenticated } = useAuth();
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reports, setReports] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // ═══ ADS STATE ═══
  const [ads, setAds] = useState([]);
  const [adForm, setAdForm] = useState({ title: '', highlight: '', subtitle: '', image: '', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' });
  const adFileRef = useRef(null);

  // Load ads from localStorage
  useEffect(() => {
    try { setAds(JSON.parse(localStorage.getItem('merkato_ads') || '[]')); } catch {}
  }, []);

  const saveAds = (newAds) => {
    setAds(newAds);
    localStorage.setItem('merkato_ads', JSON.stringify(newAds));
    window.dispatchEvent(new Event('merkato_ads_updated'));
  };

  const handleAdImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return; }
    const reader = new FileReader();
    reader.onload = () => setAdForm(prev => ({ ...prev, image: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleCreateAd = () => {
    if (!adForm.title || !adForm.image) { toast.error('Title and image are required'); return; }
    const newAd = { ...adForm, id: Date.now(), active: true, createdAt: new Date().toISOString() };
    const updated = [newAd, ...ads];
    saveAds(updated);
    setAdForm({ title: '', highlight: '', subtitle: '', image: '', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' });
    if (adFileRef.current) adFileRef.current.value = '';
    toast.success('Ad created! It will appear on the homepage banner.');
  };

  const toggleAd = (id) => {
    const updated = ads.map(a => a.id === id ? { ...a, active: !a.active } : a);
    saveAds(updated);
    toast.success('Ad updated');
  };

  const deleteAd = (id) => {
    saveAds(ads.filter(a => a.id !== id));
    toast.success('Ad deleted');
  };

  const fetchAll = useCallback(async () => {
    if (!isAuthenticated || user?.role !== 'admin') return;
    setLoading(true);
    try {
      const [statsRes, usersRes, ordersRes, reportsRes] = await Promise.allSettled([
        adminAPI.getDashboard(),
        adminAPI.getUsers(),
        adminAPI.getOrders(),
        adminAPI.getReports(),
      ]);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data.data);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data.data || []);
      if (ordersRes.status === 'fulfilled') setOrders(ordersRes.value.data.data || []);
      if (reportsRes.status === 'fulfilled') setReports(reportsRes.value.data.data || []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [isAuthenticated, user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Auto-refresh every 30s
  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') return;
    const interval = setInterval(fetchAll, 30000);
    return () => clearInterval(interval);
  }, [fetchAll, isAuthenticated, user]);

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="admin-denied">
        <span className="admin-denied-icon">🔒</span>
        <h2>Admin Access Required</h2>
        <p>Sign in with an admin account to access this panel.</p>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: '📊 Overview', count: null },
    { id: 'users', label: '👥 Users', count: users.length },
    { id: 'orders', label: '📦 Orders', count: orders.length },
    { id: 'ads', label: '📢 Ads', count: ads.length },
    { id: 'reports', label: '🚩 Reports', count: reports.length },
  ];

  const buyerCount = users.filter(u => u.role === 'buyer' || u.role === 'user' || !u.role).length;
  const sellerCount = users.filter(u => u.role === 'seller').length;
  const adminCount = users.filter(u => u.role === 'admin').length;

  const filteredUsers = users.filter(u =>
    !searchTerm || u.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) || u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDeleteUser = async (userId) => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    try {
      await adminAPI.deleteUser(userId);
      setUsers(prev => prev.filter(u => (u._id || u.id) !== userId));
      toast.success('User deleted');
    } catch { toast.error('Failed to delete user'); }
  };

  const handleRestrictUser = async (userId, restricted) => {
    try {
      await adminAPI.updateUser(userId, { restricted: !restricted });
      setUsers(prev => prev.map(u => (u._id || u.id) === userId ? { ...u, restricted: !restricted } : u));
      toast.success(restricted ? 'User unrestricted' : 'User restricted');
    } catch { toast.error('Failed to update user'); }
  };

  const handleResolveReport = async (reportId) => {
    try {
      await adminAPI.resolveReport(reportId, 'resolved');
      setReports(prev => prev.map(r => (r._id || r.id) === reportId ? { ...r, status: 'resolved' } : r));
      toast.success('Report marked as resolved');
    } catch { toast.error('Failed to resolve report'); }
  };

  const handleDismissReport = async (reportId) => {
    try {
      await adminAPI.deleteReport(reportId);
      setReports(prev => prev.filter(r => (r._id || r.id) !== reportId));
      toast.success('Report dismissed');
    } catch { toast.error('Failed to dismiss report'); }
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    try {
      await adminAPI.updateOrderStatus(orderId, { status });
      setOrders(prev => prev.map(o => (o._id || o.id) === orderId ? { ...o, status } : o));
      toast.success(`Order ${status}!`);
    } catch { toast.error('Failed to update order'); }
  };

  return (
    <div className="admin-container">
      {/* ═══ Admin Header ═══ */}
      <div className="admin-header">
        <div className="admin-header-left">
          <h1>🏪 Admin Dashboard</h1>
          <span className="admin-badge">Merkato Store</span>
        </div>
        <div className="admin-header-right">
          <span className="admin-live-dot" />
          <span className="admin-live-text">Live</span>
          <button className="admin-refresh-btn" onClick={fetchAll} disabled={loading}>
            {loading ? '⏳' : '🔄'} Refresh
          </button>
        </div>
      </div>

      {/* ═══ Tab Navigation ═══ */}
      <div className="admin-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`admin-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            {tab.count !== null && <span className="tab-badge">{tab.count}</span>}
          </button>
        ))}
      </div>

      {/* ═══ Overview Tab ═══ */}
      {activeTab === 'overview' && (
        <div className="admin-overview">
          <div className="stats-grid">
            <div className="stat-card stat-primary">
              <div className="stat-icon">👥</div>
              <div className="stat-info">
                <span className="stat-number">{stats?.totalUsers || users.length}</span>
                <span className="stat-label">Total Users</span>
              </div>
            </div>
            <div className="stat-card stat-success">
              <div className="stat-icon">📦</div>
              <div className="stat-info">
                <span className="stat-number">{stats?.totalOrders || orders.length}</span>
                <span className="stat-label">Total Orders</span>
              </div>
            </div>
            <div className="stat-card stat-warning">
              <div className="stat-icon">🛍️</div>
              <div className="stat-info">
                <span className="stat-number">{stats?.totalProducts || '—'}</span>
                <span className="stat-label">Products</span>
              </div>
            </div>
            <div className="stat-card stat-danger">
              <div className="stat-icon">💰</div>
              <div className="stat-info">
                <span className="stat-number">{stats?.totalRevenue ? `${Number(stats.totalRevenue).toLocaleString()} ETB` : '—'}</span>
                <span className="stat-label">Revenue</span>
              </div>
            </div>
          </div>

          {/* User Breakdown */}
          <div className="admin-breakdown">
            <h3>User Breakdown</h3>
            <div className="breakdown-grid">
              <div className="breakdown-item">
                <span className="breakdown-emoji">🛒</span>
                <span className="breakdown-count">{buyerCount}</span>
                <span className="breakdown-label">Buyers</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-emoji">🏪</span>
                <span className="breakdown-count">{sellerCount}</span>
                <span className="breakdown-label">Sellers</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-emoji">👑</span>
                <span className="breakdown-count">{adminCount}</span>
                <span className="breakdown-label">Admins</span>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-emoji">🚩</span>
                <span className="breakdown-count">{reports.filter(r => r.status === 'pending').length}</span>
                <span className="breakdown-label">Open Reports</span>
              </div>
            </div>
          </div>

          {/* Recent Orders */}
          <div className="admin-section-card">
            <h3>📦 Recent Orders</h3>
            {orders.length > 0 ? (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr><th>Order ID</th><th>Customer</th><th>Amount</th><th>Status</th><th>Date</th></tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 10).map(order => (
                      <tr key={order._id || order.id}>
                        <td className="order-id-cell">#{(order._id || order.id)?.slice(-8)}</td>
                        <td>{order.userEmail || order.userId || '—'}</td>
                        <td className="amount-cell">{Number(order.totalPrice || 0).toLocaleString()} ETB</td>
                        <td><span className={`status-badge status-${order.status || 'pending'}`}>{order.status || 'pending'}</span></td>
                        <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="admin-empty">No orders yet</p>}
          </div>
        </div>
      )}

      {/* ═══ Users Tab ═══ */}
      {activeTab === 'users' && (
        <div className="admin-users">
          <div className="admin-search-bar">
            <input type="text" placeholder="🔍 Search users by name or email..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>User</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filteredUsers.map(u => (
                  <tr key={u._id || u.id} className={u.restricted ? 'row-restricted' : ''}>
                    <td>
                      <div className="user-cell">
                        <div className="user-cell-avatar">{u.fullName?.charAt(0)?.toUpperCase() || '?'}</div>
                        <span>{u.fullName || 'Unknown'}</span>
                      </div>
                    </td>
                    <td className="email-cell">{u.email}</td>
                    <td><span className={`role-badge role-${u.role || 'user'}`}>{u.role || 'user'}</span></td>
                    <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                    <td>{u.restricted ? <span className="status-badge status-restricted">Restricted</span> : <span className="status-badge status-active">Active</span>}</td>
                    <td className="actions-cell">
                      <button className="action-btn view-btn" onClick={() => setSelectedUser(u)} title="View Details">👁️</button>
                      <button className="action-btn restrict-btn" onClick={() => handleRestrictUser(u._id || u.id, u.restricted)} title={u.restricted ? 'Unrestrict' : 'Restrict'}>
                        {u.restricted ? '✅' : '🚫'}
                      </button>
                      {u.role !== 'admin' && (
                        <button className="action-btn delete-btn" onClick={() => handleDeleteUser(u._id || u.id)} title="Delete">🗑️</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* User Detail Modal */}
          {selectedUser && (
            <div className="user-detail-overlay" onClick={() => setSelectedUser(null)}>
              <div className="user-detail-modal" onClick={e => e.stopPropagation()}>
                <button className="modal-close" onClick={() => setSelectedUser(null)}>✕</button>
                <div className="user-detail-header">
                  <div className="user-detail-avatar">{selectedUser.fullName?.charAt(0)?.toUpperCase() || '?'}</div>
                  <div>
                    <h3>{selectedUser.fullName || 'Unknown'}</h3>
                    <p>{selectedUser.email}</p>
                  </div>
                </div>
                <div className="user-detail-grid">
                  <div className="detail-item"><span>Role</span><strong>{selectedUser.role || 'user'}</strong></div>
                  <div className="detail-item"><span>Phone</span><strong>{selectedUser.phone || 'Not set'}</strong></div>
                  <div className="detail-item"><span>Joined</span><strong>{selectedUser.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString() : '—'}</strong></div>
                  <div className="detail-item"><span>Status</span><strong>{selectedUser.restricted ? '🚫 Restricted' : '✅ Active'}</strong></div>
                  <div className="detail-item"><span>User ID</span><strong className="id-text">{selectedUser._id || selectedUser.id}</strong></div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ Orders Tab ═══ */}
      {activeTab === 'orders' && (
        <div className="admin-orders">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {orders.map(order => {
                  const oid = order._id || order.id;
                  return (
                    <tr key={oid}>
                      <td className="order-id-cell">#{order.trackingNumber || oid?.slice(-8)}</td>
                      <td>{order.userEmail || order.userId || '—'}</td>
                      <td>{order.items?.length || 0} items</td>
                      <td className="amount-cell">{Number(order.totalPrice || 0).toLocaleString()} ETB</td>
                      <td><span className={`status-badge status-${order.status || 'pending'}`}>{order.status || 'pending'}</span></td>
                      <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}</td>
                      <td className="actions-cell">
                        {order.status === 'pending' && (
                          <button className="action-btn confirm-btn" onClick={() => handleUpdateOrderStatus(oid, 'confirmed')} title="Confirm Order">✅ Confirm</button>
                        )}
                        {order.status === 'confirmed' && (
                          <button className="action-btn ship-btn" onClick={() => handleUpdateOrderStatus(oid, 'processing')} title="Start Processing">⚙️ Process</button>
                        )}
                        {order.status === 'processing' && (
                          <button className="action-btn ship-btn" onClick={() => handleUpdateOrderStatus(oid, 'shipped')} title="Ship Order">🚚 Ship</button>
                        )}
                        {order.status === 'shipped' && (
                          <button className="action-btn deliver-btn" onClick={() => handleUpdateOrderStatus(oid, 'delivered')} title="Mark Delivered">📦 Deliver</button>
                        )}
                        {(order.status === 'pending' || order.status === 'confirmed') && (
                          <button className="action-btn delete-btn" onClick={() => handleUpdateOrderStatus(oid, 'cancelled')} title="Cancel Order">❌</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {orders.length === 0 && <p className="admin-empty">No orders yet</p>}
        </div>
      )}

      {/* ═══ Reports Tab ═══ */}
      {activeTab === 'reports' && (
        <div className="admin-reports">
          <h3>🚩 Seller Reports</h3>
          {reports.length > 0 ? (
            <div className="reports-list">
              {reports.map((report) => (
                <div key={report._id || report.id} className={`report-card report-${report.status || 'pending'}`}>
                  <div className="report-card-header">
                    <div>
                      <strong>Seller: {report.sellerName}</strong>
                      <span className={`status-badge status-${report.status}`}>{report.status}</span>
                    </div>
                    <span className="report-date">{(report.createdAt || report.date) ? new Date(report.createdAt || report.date).toLocaleDateString() : '—'}</span>
                  </div>
                  <div className="report-card-body">
                    <p><strong>Reason:</strong> {report.reason?.replace(/_/g, ' ')}</p>
                    {report.description && <p><strong>Details:</strong> {report.description}</p>}
                    {report.userEmail && <p className="report-reporter">Reported by: {report.userEmail}</p>}
                  </div>
                  {report.status === 'pending' && (
                    <div className="report-card-actions">
                      <button className="report-resolve-btn" onClick={() => handleResolveReport(report._id || report.id)}>✅ Resolve</button>
                      <button className="report-dismiss-btn" onClick={() => handleDismissReport(report._id || report.id)}>❌ Dismiss</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="admin-empty-state">
              <span>✅</span>
              <p>No reports — all clear!</p>
            </div>
          )}
        </div>
      )}

      {/* ═══ ADS TAB ═══ */}
      {activeTab === 'ads' && (
        <div className="admin-section">
          <h2 className="section-title">📢 Manage Ads / Banners</h2>

          {/* Create Ad Form */}
          <div className="ad-create-form" style={{ background: 'var(--glass-bg)', borderRadius: 16, padding: 24, marginBottom: 24, border: '1px solid var(--glass-border)' }}>
            <h3 style={{ marginBottom: 16 }}>Create New Ad</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <input placeholder="Ad Title (e.g. Big Friday Sale)" value={adForm.title} onChange={e => setAdForm(p => ({ ...p, title: e.target.value }))} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--glass-border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 14 }} />
              <input placeholder="Highlight text (e.g. 50% OFF)" value={adForm.highlight} onChange={e => setAdForm(p => ({ ...p, highlight: e.target.value }))} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--glass-border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 14 }} />
            </div>
            <input placeholder="Subtitle (e.g. Limited time only)" value={adForm.subtitle} onChange={e => setAdForm(p => ({ ...p, subtitle: e.target.value }))} style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--glass-border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 14, marginBottom: 12, boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
              <label style={{ flex: 1, padding: '12px 16px', borderRadius: 10, border: '2px dashed var(--accent)', textAlign: 'center', cursor: 'pointer', fontSize: 14, color: 'var(--accent)' }}>
                {adForm.image ? '✅ Image selected — click to change' : '📁 Upload Ad Image from Device'}
                <input ref={adFileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAdImageUpload} />
              </label>
              <select value={adForm.gradient} onChange={e => setAdForm(p => ({ ...p, gradient: e.target.value }))} style={{ padding: '10px 14px', borderRadius: 10, border: '1px solid var(--glass-border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 13 }}>
                <option value="linear-gradient(135deg, #667eea 0%, #764ba2 100%)">Purple</option>
                <option value="linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">Pink</option>
                <option value="linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">Blue</option>
                <option value="linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">Green</option>
                <option value="linear-gradient(135deg, #fa709a 0%, #fee140 100%)">Sunset</option>
                <option value="linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)">Lavender</option>
              </select>
            </div>
            {adForm.image && (
              <div style={{ marginBottom: 12, borderRadius: 10, overflow: 'hidden', maxHeight: 200 }}>
                <img src={adForm.image} alt="Preview" style={{ width: '100%', height: 200, objectFit: 'cover' }} />
              </div>
            )}
            <button onClick={handleCreateAd} style={{ width: '100%', padding: '12px', borderRadius: 10, background: 'var(--accent)', color: 'white', border: 'none', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>🚀 Create Ad</button>
          </div>

          {/* Ad List */}
          {ads.length > 0 ? (
            <div style={{ display: 'grid', gap: 16 }}>
              {ads.map(ad => (
                <div key={ad.id} style={{ display: 'flex', gap: 16, padding: 16, borderRadius: 12, background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', alignItems: 'center' }}>
                  <img src={ad.image} alt={ad.title} style={{ width: 120, height: 70, objectFit: 'cover', borderRadius: 8 }} />
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: 0, fontSize: 15 }}>{ad.title} {ad.highlight && <em style={{ color: 'var(--accent)' }}>{ad.highlight}</em>}</h4>
                    <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--gray-400)' }}>{ad.subtitle || 'No subtitle'} • {new Date(ad.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 12, padding: '4px 10px', borderRadius: 8, background: ad.active ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)', color: ad.active ? '#22c55e' : '#ef4444' }}>
                      {ad.active ? 'Active' : 'Paused'}
                    </span>
                    <button onClick={() => toggleAd(ad.id)} style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: 'var(--glass-bg)', cursor: 'pointer', fontSize: 14 }}>
                      {ad.active ? '⏸️' : '▶️'}
                    </button>
                    <button onClick={() => deleteAd(ad.id)} style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: 'rgba(239,68,68,0.1)', cursor: 'pointer', fontSize: 14, color: '#ef4444' }}>🗑️</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="admin-empty-state">
              <span>📢</span>
              <p>No ads yet — create one above!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
