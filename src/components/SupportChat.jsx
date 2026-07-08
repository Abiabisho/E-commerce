// ======================== SUPPORT CHAT — Clean Chat UI ========================
import { useState, useRef, useEffect } from 'react';
import './SupportChat.css';

const QUICK_REPLIES = [
  'How do I track my order?',
  'I want to return a product',
  'Payment issue with Chapa',
  'How to become a seller?',
  'Delivery time estimate',
];

const BOT_RESPONSES = {
  track: 'You can track your order by going to My Orders from your profile. Each order has a tracking status showing Pending → Confirmed → Shipped → Delivered.',
  return: 'We offer a 30-day return policy. Go to My Orders, find the item, and click "Request Return". Our team will process it within 48 hours.',
  payment: 'All payments are processed securely through Chapa. If your payment failed, please try again or contact Chapa support. Your money will be refunded within 24 hours if the transaction failed.',
  seller: 'To become a seller, go to your profile and click "Become a Seller". Fill in your business details, upload your ID, and our team will verify your account within 24-48 hours.',
  delivery: 'Standard delivery takes 2-5 business days within Addis Ababa, and 5-10 days for regional deliveries. Express shipping is available for select products.',
  default: 'Thank you for reaching out! Our support team will get back to you shortly. For urgent issues, please call +251-11-123-4567 or message us on Telegram @MerkatoSupport.',
};

function SupportChat() {
  const [messages, setMessages] = useState([
    { id: 1, from: 'bot', text: 'Hi! 👋 Welcome to Merkato Support. How can I help you today?', time: new Date() }
  ]);
  const [input, setInput] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getResponse = (text) => {
    const lower = text.toLowerCase();
    if (lower.includes('track') || lower.includes('order')) return BOT_RESPONSES.track;
    if (lower.includes('return') || lower.includes('refund')) return BOT_RESPONSES.return;
    if (lower.includes('payment') || lower.includes('chapa') || lower.includes('pay')) return BOT_RESPONSES.payment;
    if (lower.includes('seller') || lower.includes('sell')) return BOT_RESPONSES.seller;
    if (lower.includes('delivery') || lower.includes('shipping') || lower.includes('time')) return BOT_RESPONSES.delivery;
    return BOT_RESPONSES.default;
  };

  const sendMessage = (text) => {
    if (!text.trim()) return;
    const userMsg = { id: Date.now(), from: 'user', text, time: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');

    setTimeout(() => {
      const botMsg = { id: Date.now() + 1, from: 'bot', text: getResponse(text), time: new Date() };
      setMessages(prev => [...prev, botMsg]);
    }, 800);
  };

  const handleSubmit = (e) => { e.preventDefault(); sendMessage(input); };

  return (
    <div className="support-container">
      <div className="support-card">
        <div className="support-header">
          <div className="support-header-avatar">🎧</div>
          <div>
            <h3>Merkato Support</h3>
            <span className="support-status">● Online — Usually replies instantly</span>
          </div>
        </div>

        <div className="support-messages">
          {messages.map(msg => (
            <div key={msg.id} className={`support-msg ${msg.from}`}>
              {msg.from === 'bot' && <div className="msg-avatar">🤖</div>}
              <div className="msg-bubble">
                <p>{msg.text}</p>
                <span className="msg-time">{msg.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Quick replies */}
        <div className="support-quick">
          {QUICK_REPLIES.map((q, i) => (
            <button key={i} className="quick-reply-btn" onClick={() => sendMessage(q)}>{q}</button>
          ))}
        </div>

        {/* Input */}
        <form className="support-input" onSubmit={handleSubmit}>
          <input type="text" value={input} onChange={e => setInput(e.target.value)} placeholder="Type your message..." />
          <button type="submit" disabled={!input.trim()}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
          </button>
        </form>
      </div>
    </div>
  );
}

export default SupportChat;
