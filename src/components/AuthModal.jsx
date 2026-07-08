// ======================== AUTH MODAL COMPONENT ========================
// Sign In / Register modal for user authentication UI
// Features:
// - Toggle between Sign In and Register forms
// - Form validation with error states
// - Social login buttons (Google, Facebook)
// - Remember me checkbox
// - Smooth modal animations
// - Frontend-only (ready for backend integration later)

import { useState } from 'react';
import './AuthModal.css';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

function AuthModal({ isOpen, onClose, initialMode = 'signin' }) {
  const { login, register } = useAuth();
  // ============ STATE ============
  // Track whether user is on Sign In or Register tab
  const [mode, setMode] = useState(initialMode);

  // Form data for both sign in and register
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    rememberMe: false
  });

  // Validation error messages
  const [errors, setErrors] = useState({});

  // Success state after submission
  const [success, setSuccess] = useState(false);

  // Submission loading state (must be before early return to preserve hook order)
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Don't render if modal is not open
  if (!isOpen) return null;

  // ============ FORM CHANGE HANDLER ============
  // Updates form data as user types in any field
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // ============ FORM VALIDATION ============
  // Validates all required fields before submission
  const validate = () => {
    const newErrors = {};

    // Register-only: check full name
    if (mode === 'register' && !formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }

    // Email validation with regex pattern
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Enter a valid email';
    }

    // Password: minimum 6 characters
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    // Register-only: passwords must match
    if (mode === 'register' && formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Register-only: phone validation (Ethiopian format)
    if (mode === 'register' && formData.phone) {
      const phoneClean = formData.phone.replace(/[\s-]/g, '');
      if (!/^(\+251|0)[79]\d{8}$/.test(phoneClean)) {
        newErrors.phone = 'Enter valid Ethiopian phone (+251 or 09/07...)';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ============ FORM SUBMISSION ============

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      let result;
      if (mode === 'signin') {
        result = await login(formData.email, formData.password);
      } else {
        result = await register(formData.fullName, formData.email, formData.password, formData.confirmPassword, formData.phone);
      }

      if (result.success) {
        setSuccess(true);
        toast.success(mode === 'signin' ? 'Welcome back!' : 'Account created!');
        setTimeout(() => {
          setSuccess(false);
          onClose();
          setFormData({ fullName: '', email: '', phone: '', password: '', confirmPassword: '', rememberMe: false });
        }, 1200);
      } else {
        const msg = result.message || 'Something went wrong';
        setErrors({ general: msg });
        toast.error(msg);
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data?.errors?.[0]?.msg || 'Something went wrong. Please try again.';
      setErrors({ general: msg });
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============ MODE SWITCH ============
  // Switch between sign in and register, clearing errors
  const switchMode = (newMode) => {
    setMode(newMode);
    setErrors({});
    setSuccess(false);
  };

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
        {/* CLOSE BUTTON */}
        <button className="auth-close" onClick={onClose} aria-label="Close">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>

        {/* SUCCESS STATE */}
        {success ? (
          <div className="auth-success">
            <div className="auth-success-icon">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <h3>{mode === 'signin' ? 'Welcome back!' : 'Account created!'}</h3>
            <p>{mode === 'signin' ? 'You are now signed in.' : 'You can now sign in with your account.'}</p>
          </div>
        ) : (
          <>
            {/* TAB HEADER — Sign In / Register toggle */}
            <div className="auth-tabs">
              <button
                className={`auth-tab ${mode === 'signin' ? 'active' : ''}`}
                onClick={() => switchMode('signin')}
              >
                Sign In
              </button>
              <button
                className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
                onClick={() => switchMode('register')}
              >
                Register
              </button>
            </div>

            {/* FORM */}
            <form onSubmit={handleSubmit} className="auth-form">
              {/* Full Name — only shown on Register */}
              {mode === 'register' && (
                <div className="auth-field">
                  <label>Full Name</label>
                  <div className="auth-input-wrapper">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                    <input
                      type="text"
                      name="fullName"
                      placeholder="Enter your full name"
                      value={formData.fullName}
                      onChange={handleChange}
                      className={errors.fullName ? 'error' : ''}
                    />
                  </div>
                  {errors.fullName && <span className="auth-error">{errors.fullName}</span>}
                </div>
              )}

              {/* Email */}
              <div className="auth-field">
                <label>Email Address</label>
                <div className="auth-input-wrapper">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                    <polyline points="22,6 12,13 2,6"></polyline>
                  </svg>
                  <input
                    type="email"
                    name="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={handleChange}
                    className={errors.email ? 'error' : ''}
                  />
                </div>
                {errors.email && <span className="auth-error">{errors.email}</span>}
              </div>

              {/* Password */}
              <div className="auth-field">
                <label>Password</label>
                <div className="auth-input-wrapper">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                  <input
                    type="password"
                    name="password"
                    placeholder="Min. 6 characters"
                    value={formData.password}
                    onChange={handleChange}
                    className={errors.password ? 'error' : ''}
                  />
                </div>
                {errors.password && <span className="auth-error">{errors.password}</span>}
              </div>

              {/* Confirm Password — only shown on Register */}
              {mode === 'register' && (
                <div className="auth-field">
                  <label>Confirm Password</label>
                  <div className="auth-input-wrapper">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                    </svg>
                    <input
                      type="password"
                      name="confirmPassword"
                      placeholder="Re-enter your password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      className={errors.confirmPassword ? 'error' : ''}
                    />
                  </div>
                  {errors.confirmPassword && <span className="auth-error">{errors.confirmPassword}</span>}
                </div>
              )}

              {/* Phone Number — only on Register */}
              {mode === 'register' && (
                <div className="auth-field">
                  <label>Phone Number</label>
                  <div className="auth-input-wrapper">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                    </svg>
                    <input
                      type="tel"
                      name="phone"
                      placeholder="+251-9XX-XXX-XXX"
                      value={formData.phone}
                      onChange={handleChange}
                      className={errors.phone ? 'error' : ''}
                    />
                  </div>
                  {errors.phone && <span className="auth-error">{errors.phone}</span>}
                </div>
              )}

              {/* Remember Me + Forgot Password — only on Sign In */}
              {mode === 'signin' && (
                <div className="auth-options">
                  <label className="auth-checkbox">
                    <input
                      type="checkbox"
                      name="rememberMe"
                      checked={formData.rememberMe}
                      onChange={handleChange}
                    />
                    <span className="checkmark"></span>
                    Remember me
                  </label>
                  <button type="button" className="auth-forgot">Forgot password?</button>
                </div>
              )}

              {/* Submit Button */}
              <button type="submit" className="auth-submit-btn">
                {mode === 'signin' ? 'Sign In' : 'Create Account'}
              </button>

              {/* Divider */}
              <div className="auth-divider">
                <span>or continue with</span>
              </div>

              {/* Social Login Buttons */}
              <div className="auth-social">
                <button type="button" className="social-btn google-btn" onClick={() => toast('Google Cloud setup is pending payment verification. Complete it at console.cloud.google.com', { icon: 'ℹ️', duration: 4000 })}>
                  <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                  Google
                </button>
                <button type="button" className="social-btn facebook-btn" onClick={() => {
                  const fbAppId = import.meta.env.VITE_FB_APP_ID;
                  if (!fbAppId) { toast.error('Facebook App ID not configured'); return; }
                  const redirectUri = encodeURIComponent(window.location.origin + '/auth/facebook/callback');
                  window.location.href = `https://www.facebook.com/v18.0/dialog/oauth?client_id=${fbAppId}&redirect_uri=${redirectUri}&scope=email,public_profile&response_type=code`;
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                  Facebook
                </button>
                <button type="button" className="social-btn telegram-btn" onClick={() => {
                  const botName = import.meta.env.VITE_TELEGRAM_BOT || 'ecommerceloginbot';
                  const origin = encodeURIComponent(window.location.origin);
                  window.open(`https://oauth.telegram.org/auth?bot_id=${botName}&origin=${origin}&request_access=write`, 'telegram_login', 'width=550,height=450');
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#0088cc"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0h-.056zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.479.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
                  Telegram
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default AuthModal;
