/**
 * @component Contact
 * @description Contact page with two-column layout.
 * Left column: Contact information cards with SVG icons.
 * Right column: Contact form with validation.
 * All icons use inline SVGs — no emojis.
 */

import { useState } from 'react';
import './Contact.css';

function Contact() {
  // ── Form state ──
  const [formData, setFormData] = useState({ fullName: '', email: '', phone: '', inquiryType: '', message: '' });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const inquiryTypes = ['General Inquiry', 'Order Status', 'Product Question', 'Complaint', 'Suggestion', 'Other'];

  /** Validates all required form fields. */
  const validateForm = () => {
    let newErrors = {};
    if (!formData.fullName.trim()) newErrors.fullName = 'Please enter your full name.';
    if (!formData.email.trim()) newErrors.email = 'Please enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Please enter a valid email address.';
    if (formData.phone.trim()) {
      const digits = formData.phone.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) newErrors.phone = 'Phone number must contain 7-15 digits.';
    }
    if (!formData.inquiryType) newErrors.inquiryType = 'Please select an inquiry type.';
    if (!formData.message.trim() || formData.message.trim().length < 10) newErrors.message = 'Message must be at least 10 characters.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: '' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      setSubmitted(true);
      setTimeout(() => { setFormData({ fullName: '', email: '', phone: '', inquiryType: '', message: '' }); setSubmitted(false); }, 3000);
    }
  };

  return (
    <div className="contact-container">
      {/* Hero Header */}
      <div className="contact-hero">
        <h1 className="contact-title">Get in Touch</h1>
        <p className="contact-subtitle">Have a question or need help? We'd love to hear from you.</p>
      </div>

      <div className="contact-content">
        {/* ── Contact Info Cards ── */}
        <div className="contact-info-section">
          <div className="contact-info-card">
            <div className="info-icon-wrap"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg></div>
            <h3>Visit Us</h3><p>Merkato Market, Addis Ababa<br />Ethiopia, 1000</p>
          </div>
          <div className="contact-info-card">
            <div className="info-icon-wrap"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"></path></svg></div>
            <h3>Call Us</h3><p>+251 911 123 456<br />Mon-Sat: 9AM - 8PM</p>
          </div>
          <div className="contact-info-card">
            <div className="info-icon-wrap"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg></div>
            <h3>Email Us</h3><p>support@merkato.com<br />info@merkato.com</p>
          </div>
          <div className="contact-info-card">
            <div className="info-icon-wrap"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg></div>
            <h3>Live Chat</h3><p>Available 24/7<br />Avg response: 2 min</p>
          </div>
        </div>

        {/* ── Contact Form ── */}
        <div className="contact-form-section">
          {submitted && (
            <div className="contact-success-message">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
              Thank you! Your message has been sent successfully.
            </div>
          )}
          <form onSubmit={handleSubmit} className="contact-form">
            <div className="form-group">
              <label htmlFor="fullName" className="form-label">Full Name <span className="required">*</span></label>
              <input type="text" id="fullName" name="fullName" value={formData.fullName} onChange={handleChange} placeholder="Enter your full name" className={`form-input ${errors.fullName ? 'error' : ''}`} />
              {errors.fullName && <span className="error-message">{errors.fullName}</span>}
            </div>
            <div className="form-row-2col">
              <div className="form-group">
                <label htmlFor="email" className="form-label">Email <span className="required">*</span></label>
                <input type="email" id="email" name="email" value={formData.email} onChange={handleChange} placeholder="your@email.com" className={`form-input ${errors.email ? 'error' : ''}`} />
                {errors.email && <span className="error-message">{errors.email}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="phone" className="form-label">Phone</label>
                <input type="tel" id="phone" name="phone" value={formData.phone} onChange={handleChange} placeholder="+251 XXX XXX XXXX" className={`form-input ${errors.phone ? 'error' : ''}`} />
                {errors.phone && <span className="error-message">{errors.phone}</span>}
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="inquiryType" className="form-label">Inquiry Type <span className="required">*</span></label>
              <select id="inquiryType" name="inquiryType" value={formData.inquiryType} onChange={handleChange} className={`form-select ${errors.inquiryType ? 'error' : ''}`}>
                <option value="">-- Select an option --</option>
                {inquiryTypes.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              {errors.inquiryType && <span className="error-message">{errors.inquiryType}</span>}
            </div>
            <div className="form-group">
              <label htmlFor="message" className="form-label">Message <span className="required">*</span></label>
              <textarea id="message" name="message" value={formData.message} onChange={handleChange} placeholder="Describe your inquiry in detail..." rows="5" className={`form-textarea ${errors.message ? 'error' : ''}`}></textarea>
              {errors.message && <span className="error-message">{errors.message}</span>}
            </div>
            <button type="submit" className="submit-button">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
              Send Message
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Contact;
