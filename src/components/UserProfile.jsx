// ======================== USER PROFILE — Full Overhaul ========================
import { useState, useEffect, useRef } from 'react';
import './UserProfile.css';
import { useAuth } from '../context/AuthContext';
import { userAPI, orderAPI } from '../services/api';
import toast from 'react-hot-toast';

function UserProfile({ onNavigate }) {
  const { user, isAuthenticated, logout } = useAuth();
  const [stats, setStats] = useState({ orders: 0, wishlist: 0, reviews: 0 });
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ fullName: '', phone: '' });
  const [profileImg, setProfileImg] = useState(null);
  const fileInputRef = useRef(null);

  // Address book
  const [addresses, setAddresses] = useState([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState({ label: 'Home', city: '', subCity: '', woreda: '', street: '', phone: '', isDefault: false });
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    setFormData({ fullName: user?.fullName || '', phone: user?.phone || '' });
    const uid = user?.id || user?._id || '';
    setProfileImg(user?.profileImage || localStorage.getItem(`merkato_profile_img_${uid}`) || null);

    const fetchData = async () => {
      try {
        const [ordersRes, addressRes] = await Promise.allSettled([
          orderAPI.getAll(),
          userAPI.getAddresses(),
        ]);
        if (ordersRes.status === 'fulfilled') setStats(prev => ({ ...prev, orders: ordersRes.value.data.data?.length || 0 }));
        if (addressRes.status === 'fulfilled') {
          const addrs = addressRes.value.data.data || [];
          setAddresses(addrs);
          if (addrs.length > 0) localStorage.setItem('merkato_addresses', JSON.stringify(addrs));
        }
      } catch { /* silent */ }
    };
    fetchData();
  }, [isAuthenticated, user]);

  const handleSave = async () => {
    try {
      await userAPI.updateProfile(formData);
      toast.success('Profile updated!');
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    }
  };

  // Profile image upload
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      setProfileImg(reader.result);
      const uid = user?.id || user?._id || '';
      localStorage.setItem(`merkato_profile_img_${uid}`, reader.result);
      toast.success('Profile image updated!');
    };
    reader.readAsDataURL(file);
  };

  // Geolocation
  const useMyLocation = () => {
    if (!navigator.geolocation) { toast.error('Geolocation not supported'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
          const data = await resp.json();
          setAddressForm(prev => ({
            ...prev,
            city: data.address?.city || data.address?.town || data.address?.state || 'Addis Ababa',
            subCity: data.address?.suburb || data.address?.neighbourhood || '',
            street: data.display_name?.split(',').slice(0, 2).join(', ') || '',
          }));
          toast.success('Location detected!');
        } catch { toast.error('Could not resolve location'); }
        finally { setLocating(false); }
      },
      () => { toast.error('Location permission denied'); setLocating(false); },
      { timeout: 10000 }
    );
  };

  // Sync addresses to localStorage so Cart can read them
  useEffect(() => {
    if (addresses.length > 0) {
      localStorage.setItem('merkato_addresses', JSON.stringify(addresses));
    }
  }, [addresses]);

  // Add address
  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!addressForm.street?.trim() && !addressForm.city?.trim()) { toast.error('Shipping address with street and city is required'); return; }
    try {
      const { data } = await userAPI.addAddress(addressForm);
      const newAddr = data.data || { ...addressForm, _id: Date.now().toString() };
      setAddresses(prev => [...prev, newAddr]);
      setShowAddressForm(false);
      setAddressForm({ label: 'Home', city: '', subCity: '', woreda: '', street: '', phone: '', isDefault: false });
      toast.success('Address added!');
    } catch { 
      // Fallback: store locally
      const localAddr = { ...addressForm, _id: Date.now().toString() };
      setAddresses(prev => [...prev, localAddr]);
      setShowAddressForm(false);
      toast.success('Address saved locally!');
    }
  };

  // Delete address
  const handleDeleteAddress = async (id) => {
    try {
      await userAPI.deleteAddress(id);
    } catch { /* ignore */ }
    const updated = addresses.filter(a => (a._id || a.id) !== id);
    setAddresses(updated);
    localStorage.setItem('merkato_addresses', JSON.stringify(updated));
    toast.success('Address removed');
  };

  if (!isAuthenticated) {
    return (
      <div className="profile-container">
        <div className="profile-empty">
          <span className="profile-empty-icon">👤</span>
          <h3>Sign in to view your profile</h3>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      {/* ═══ Profile Header ═══ */}
      <div className="profile-header-card">
        <div className="profile-avatar-wrap" onClick={() => fileInputRef.current?.click()}>
          {profileImg ? (
            <img src={profileImg} alt="Profile" className="profile-avatar-img" />
          ) : (
            <div className="profile-avatar-lg">{user?.fullName?.charAt(0)?.toUpperCase() || 'U'}</div>
          )}
          <div className="avatar-edit-overlay">📷</div>
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageChange} />
        </div>
        <div className="profile-header-info">
          <h2>{user?.fullName}</h2>
          <p className="profile-email">{user?.email}</p>
          {user?.phone && <p className="profile-phone">📱 {user.phone}</p>}
          <span className={`profile-role-badge role-${user?.role}`}>{user?.role}</span>
        </div>
      </div>

      {/* ═══ Quick Stats ═══ */}
      <div className="profile-stats-grid">
        <div className="profile-stat-card" onClick={() => onNavigate && onNavigate('orders')}>
          <span className="stat-icon">📦</span>
          <span className="stat-value">{stats.orders}</span>
          <span className="stat-label">Orders</span>
        </div>
        <div className="profile-stat-card" onClick={() => onNavigate && onNavigate('wishlist')}>
          <span className="stat-icon">❤️</span>
          <span className="stat-value">{stats.wishlist}</span>
          <span className="stat-label">Wishlist</span>
        </div>
        <div className="profile-stat-card">
          <span className="stat-icon">⭐</span>
          <span className="stat-value">{stats.reviews}</span>
          <span className="stat-label">Reviews</span>
        </div>
        <div className="profile-stat-card" onClick={() => onNavigate && onNavigate('sell')}>
          <span className="stat-icon">🏪</span>
          <span className="stat-value">{user?.role === 'seller' ? 'Active' : '—'}</span>
          <span className="stat-label">Seller</span>
        </div>
      </div>

      {/* ═══ Account Details ═══ */}
      <div className="profile-section-card">
        <div className="profile-section-header">
          <h3>Account Details</h3>
          <button className="profile-edit-btn" onClick={() => editing ? handleSave() : setEditing(true)}>
            {editing ? '💾 Save' : '✏️ Edit'}
          </button>
        </div>
        <div className="profile-fields">
          <div className="profile-field">
            <label>Full Name</label>
            {editing ? <input value={formData.fullName} onChange={(e) => setFormData(p => ({ ...p, fullName: e.target.value }))} /> : <span>{user?.fullName}</span>}
          </div>
          <div className="profile-field">
            <label>Email</label>
            <span>{user?.email}</span>
          </div>
          <div className="profile-field">
            <label>Phone</label>
            {editing ? <input value={formData.phone} onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))} placeholder="+251-9XX-XXX-XXX" /> : <span>{user?.phone || 'Not set'}</span>}
          </div>
          <div className="profile-field">
            <label>Member Since</label>
            <span>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</span>
          </div>
        </div>
      </div>

      {/* ═══ Shipping Addresses ═══ */}
      <div className="profile-section-card">
        <div className="profile-section-header">
          <h3>📍 Shipping Addresses</h3>
          <button className="profile-edit-btn" onClick={() => setShowAddressForm(!showAddressForm)}>
            {showAddressForm ? 'Cancel' : '+ Add Address'}
          </button>
        </div>

        {showAddressForm && (
          <form className="address-form" onSubmit={handleAddAddress}>
            <div className="address-form-grid">
              <div className="addr-field">
                <label>Label</label>
                <select value={addressForm.label} onChange={e => setAddressForm(p => ({ ...p, label: e.target.value }))}>
                  <option>Home</option><option>Office</option><option>Other</option>
                </select>
              </div>
              <div className="addr-field">
                <label>City *</label>
                <input value={addressForm.city} onChange={e => setAddressForm(p => ({ ...p, city: e.target.value }))} placeholder="Addis Ababa" required />
              </div>
              <div className="addr-field">
                <label>Sub City</label>
                <input value={addressForm.subCity} onChange={e => setAddressForm(p => ({ ...p, subCity: e.target.value }))} placeholder="Bole" />
              </div>
              <div className="addr-field">
                <label>Woreda</label>
                <input value={addressForm.woreda} onChange={e => setAddressForm(p => ({ ...p, woreda: e.target.value }))} placeholder="Woreda 03" />
              </div>
              <div className="addr-field full-width">
                <label>Street / Details</label>
                <input value={addressForm.street} onChange={e => setAddressForm(p => ({ ...p, street: e.target.value }))} placeholder="Near Bole Medhanialem..." />
              </div>
              <div className="addr-field">
                <label>Phone</label>
                <input value={addressForm.phone} onChange={e => setAddressForm(p => ({ ...p, phone: e.target.value }))} placeholder="+251..." />
              </div>
              <div className="addr-field">
                <label className="addr-checkbox">
                  <input type="checkbox" checked={addressForm.isDefault} onChange={e => setAddressForm(p => ({ ...p, isDefault: e.target.checked }))} />
                  Set as default shipping address
                </label>
              </div>
            </div>
            <div className="address-form-actions">
              <button type="button" className="location-btn" onClick={useMyLocation} disabled={locating}>
                {locating ? '⏳ Detecting...' : '📍 Use My Location'}
              </button>
              <button type="submit" className="save-address-btn">Save Address</button>
            </div>
          </form>
        )}

        {addresses.length > 0 ? (
          <div className="address-list">
            {addresses.map((addr, i) => (
              <div key={addr._id || addr.id || i} className={`address-card ${addr.isDefault ? 'default' : ''}`}>
                <div className="address-card-header">
                  <span className="address-label">{addr.label || 'Address'} {addr.isDefault && <span className="default-badge">Default</span>}</span>
                  <button className="address-delete" onClick={() => handleDeleteAddress(addr._id || addr.id)}>✕</button>
                </div>
                <p>{addr.street}{addr.woreda ? `, ${addr.woreda}` : ''}{addr.subCity ? `, ${addr.subCity}` : ''}, {addr.city}</p>
                {addr.phone && <p className="address-phone">📱 {addr.phone}</p>}
              </div>
            ))}
          </div>
        ) : !showAddressForm && (
          <p className="no-addresses">No saved addresses. Add one for faster checkout!</p>
        )}
      </div>

      {/* ═══ Quick Actions ═══ */}
      <div className="profile-section-card">
        <h3>Quick Actions</h3>
        <div className="profile-actions-grid">
          <button className="profile-action" onClick={() => onNavigate && onNavigate('orders')}>📦 Track Orders</button>
          <button className="profile-action" onClick={() => onNavigate && onNavigate('wishlist')}>❤️ My Wishlist</button>
          <button className="profile-action" onClick={() => onNavigate && onNavigate('sell')}>🏪 Sell on Merkato</button>
          <button className="profile-action logout" onClick={logout}>🚪 Sign Out</button>
        </div>
      </div>

      {/* ═══ Change Password ═══ */}
      <ChangePasswordSection />

      {/* ═══ Delete Account ═══ */}
      <DeleteAccountSection onLogout={logout} />

      {/* ═══ 2FA Recommendation ═══ */}
      <div className="profile-section-card twofa-banner">
        <div className="twofa-content">
          <span className="twofa-icon">🔐</span>
          <div>
            <h4>Protect Your Account with 2FA</h4>
            <p>Enable Google Authenticator for an extra layer of security. It's free and takes less than 1 minute.</p>
          </div>
        </div>
        <button className="twofa-enable-btn" onClick={() => toast('2FA via Google Authenticator — Coming Soon! Download the app to be ready.', { icon: '🔒', duration: 4000 })}>Enable 2FA</button>
      </div>
    </div>
  );
}

// ── Change Password Sub-Component ──
function ChangePasswordSection() {
  const [show, setShow] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', newPass: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPass.length < 6) { toast.error('New password must be at least 6 characters'); return; }
    if (passwords.newPass !== passwords.confirm) { toast.error('Passwords do not match'); return; }
    setSaving(true);
    try {
      await userAPI.changePassword({ currentPassword: passwords.current, newPassword: passwords.newPass });
      toast.success('Password changed successfully!');
      setPasswords({ current: '', newPass: '', confirm: '' });
      setShow(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setSaving(false); }
  };

  return (
    <div className="profile-section-card">
      <div className="section-header-row">
        <h3>🔑 Change Password</h3>
        <button className="toggle-btn" onClick={() => setShow(!show)}>{show ? 'Cancel' : 'Change'}</button>
      </div>
      {show && (
        <form onSubmit={handleChangePassword} className="change-password-form">
          <input type="password" placeholder="Current password" value={passwords.current} onChange={e => setPasswords(p => ({ ...p, current: e.target.value }))} required />
          <input type="password" placeholder="New password (min 6 chars)" value={passwords.newPass} onChange={e => setPasswords(p => ({ ...p, newPass: e.target.value }))} required />
          <input type="password" placeholder="Confirm new password" value={passwords.confirm} onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} required />
          <button type="submit" className="save-address-btn" disabled={saving}>{saving ? 'Changing...' : 'Update Password'}</button>
        </form>
      )}
    </div>
  );
}

// ── Delete Account Sub-Component ──
function DeleteAccountSection({ onLogout }) {
  const [confirmText, setConfirmText] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (confirmText !== 'DELETE') { toast.error('Type DELETE to confirm'); return; }
    setDeleting(true);
    try {
      await userAPI.deleteAccount();
      toast.success('Account deleted. Goodbye!');
      localStorage.clear();
      onLogout && onLogout();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete account');
    } finally { setDeleting(false); }
  };

  return (
    <div className="profile-section-card danger-zone">
      <h3>⚠️ Danger Zone</h3>
      {!showConfirm ? (
        <button className="delete-account-btn" onClick={() => setShowConfirm(true)}>🗑️ Delete My Account</button>
      ) : (
        <div className="delete-confirm">
          <p className="delete-warning">This action is <strong>permanent</strong> and cannot be undone. All your data, orders, and wishlist will be erased.</p>
          <input type="text" placeholder='Type "DELETE" to confirm' value={confirmText} onChange={e => setConfirmText(e.target.value)} className="delete-confirm-input" />
          <div className="delete-actions">
            <button className="delete-cancel" onClick={() => { setShowConfirm(false); setConfirmText(''); }}>Cancel</button>
            <button className="delete-final-btn" onClick={handleDelete} disabled={confirmText !== 'DELETE' || deleting}>{deleting ? 'Deleting...' : 'Permanently Delete'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserProfile;
