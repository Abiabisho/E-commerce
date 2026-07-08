/**
 * @component ChatWidget
 * @description Floating live chat widget with Socket.io real-time messaging.
 * Features: expandable chat window, typing indicators, message history, auto-scroll.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import './ChatWidget.css';
import { useAuth } from '../context/AuthContext';
import { chatAPI } from '../services/api';
import { getSocket } from '../services/socket';

function ChatWidget() {
  const { user, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Load chat history
  useEffect(() => {
    if (!isAuthenticated || !isOpen) return;
    
    const loadMessages = async () => {
      try {
        const { data } = await chatAPI.getMessages('support');
        setMessages(data.data || []);
        setTimeout(scrollToBottom, 100);
      } catch { /* silent */ }
    };
    loadMessages();
  }, [isAuthenticated, isOpen, scrollToBottom]);

  // Socket listeners
  useEffect(() => {
    if (!isAuthenticated) return;
    const socket = getSocket();
    if (!socket) return;

    const handleNewMessage = (msg) => {
      setMessages(prev => [...prev, msg]);
      if (!isOpen) setUnreadCount(prev => prev + 1);
      setTimeout(scrollToBottom, 100);
    };

    const handleTyping = (data) => {
      if (data.userId !== user?.id) {
        setIsTyping(true);
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 2000);
      }
    };

    socket.on('chat:message', handleNewMessage);
    socket.on('chat:typing', handleTyping);

    return () => {
      socket.off('chat:message', handleNewMessage);
      socket.off('chat:typing', handleTyping);
    };
  }, [isAuthenticated, isOpen, user, scrollToBottom]);

  const handleSend = async () => {
    if (!inputValue.trim() || !isAuthenticated) return;

    const newMsg = {
      content: inputValue.trim(),
      sender: { _id: user.id, fullName: user.fullName },
      createdAt: new Date().toISOString(),
      _id: Date.now().toString(),
    };

    setMessages(prev => [...prev, newMsg]);
    setInputValue('');
    setTimeout(scrollToBottom, 100);

    try {
      const socket = getSocket();
      socket?.emit('chat:message', { roomId: 'support', content: newMsg.content });
      await chatAPI.sendMessage('support', newMsg.content);
    } catch { /* silent */ }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    // Emit typing indicator
    const socket = getSocket();
    socket?.emit('chat:typing', { roomId: 'support' });
  };

  const toggleChat = () => {
    setIsOpen(!isOpen);
    if (!isOpen) setUnreadCount(0);
  };

  if (!isAuthenticated) return null;

  return (
    <div className={`chat-widget ${isOpen ? 'open' : ''}`}>
      {/* Chat Window */}
      {isOpen && (
        <div className="chat-window">
          <div className="chat-header">
            <div className="chat-header-info">
              <div className="chat-avatar-online">
                <span className="chat-avatar">💬</span>
                <span className="online-dot" />
              </div>
              <div>
                <h4>Merkato Support</h4>
                <span className="chat-status">Online • Typically replies instantly</span>
              </div>
            </div>
            <button className="chat-close" onClick={toggleChat}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <div className="chat-messages">
            {/* Welcome message */}
            <div className="chat-bubble system">
              <p>👋 Welcome to Merkato! How can we help you today?</p>
              <span className="chat-time">Support Team</span>
            </div>

            {messages.map((msg) => (
              <div key={msg._id} className={`chat-bubble ${msg.sender?._id === user?.id ? 'sent' : 'received'}`}>
                <p>{msg.content}</p>
                <span className="chat-time">
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}

            {isTyping && (
              <div className="chat-bubble received typing">
                <div className="typing-dots"><span /><span /><span /></div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-input-area">
            <input
              type="text"
              placeholder="Type a message..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              className="chat-input"
            />
            <button className="chat-send-btn" onClick={handleSend} disabled={!inputValue.trim()}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </button>
          </div>
        </div>
      )}

      {/* Floating Button */}
      <button className="chat-fab" onClick={toggleChat} aria-label="Chat with support">
        {isOpen ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        )}
        {unreadCount > 0 && <span className="chat-unread-badge">{unreadCount}</span>}
      </button>
    </div>
  );
}

export default ChatWidget;
