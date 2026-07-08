// ======================== NOTIFICATION CONTEXT ========================
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { notificationAPI } from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [fomoNotification, setFomoNotification] = useState(null);

  // Fetch notifications on auth + poll every 30s
  useEffect(() => {
    if (isAuthenticated) {
      fetchNotifications();
      fetchUnreadCount();
      // Auto-refresh every 30 seconds to catch cron-generated notifications
      const interval = setInterval(() => {
        fetchNotifications();
        fetchUnreadCount();
      }, 30000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [isAuthenticated]);

  // Listen for real-time notifications
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleNotification = (notification) => {
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);

      // Show FOMO toast for fomo-type notifications
      if (notification.type === 'fomo') {
        setFomoNotification(notification);
        setTimeout(() => setFomoNotification(null), 5000);
      }
    };

    const handleFomo = (data) => {
      setFomoNotification(data);
      setTimeout(() => setFomoNotification(null), 5000);
    };

    socket.on('notification', handleNotification);
    socket.on('fomo', handleFomo);

    return () => {
      socket.off('notification', handleNotification);
      socket.off('fomo', handleFomo);
    };
  }, [isAuthenticated]);

  // ── Local FOMO fallback (shows fake purchase notifications) ──
  useEffect(() => {
    const FOMO_NAMES = ['Abebe T.', 'Sara M.', 'Dawit K.', 'Meron H.', 'Yonas G.', 'Hana B.', 'Bereket A.', 'Selam W.', 'Kidus F.', 'Liya D.'];
    const FOMO_PRODUCTS = ['Samsung Galaxy S24', 'Nike Air Max', 'MacBook Pro M3', 'Sony WH-1000XM5', 'iPhone 15 Pro', 'Adidas Ultra Boost', 'iPad Air', 'JBL Flip 6', 'Dell XPS 15', 'AirPods Pro'];
    const FOMO_CITIES = ['Addis Ababa', 'Bahir Dar', 'Hawassa', 'Dire Dawa', 'Mekelle', 'Jimma', 'Adama'];

    const showRandomFomo = () => {
      const name = FOMO_NAMES[Math.floor(Math.random() * FOMO_NAMES.length)];
      const product = FOMO_PRODUCTS[Math.floor(Math.random() * FOMO_PRODUCTS.length)];
      const city = FOMO_CITIES[Math.floor(Math.random() * FOMO_CITIES.length)];
      const mins = Math.floor(Math.random() * 30) + 1;
      setFomoNotification({
        title: '🔥 Someone just purchased!',
        message: `${name} from ${city} bought "${product}" ${mins} min ago`,
      });
      setTimeout(() => setFomoNotification(null), 5000);
    };

    // First FOMO after 15 seconds, then every 30-60 seconds
    const initialTimer = setTimeout(showRandomFomo, 15000);
    const interval = setInterval(showRandomFomo, 30000 + Math.random() * 30000);
    return () => { clearTimeout(initialTimer); clearInterval(interval); };
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await notificationAPI.getAll({ limit: 20 });
      setNotifications(data.data || []);
    } catch { /* silent */ }
  }, []);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const { data } = await notificationAPI.getUnreadCount();
      setUnreadCount(data.data?.count || 0);
    } catch { /* silent */ }
  }, []);

  const markAsRead = useCallback(async (id) => {
    try {
      await notificationAPI.markRead(id);
      setNotifications(prev => prev.map(n => n._id === id || n.id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch { /* silent */ }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await notificationAPI.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch { /* silent */ }
  }, []);

  const dismissFomo = useCallback(() => {
    setFomoNotification(null);
  }, []);

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      fomoNotification,
      fetchNotifications,
      markAsRead,
      markAllRead,
      dismissFomo,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}

export default NotificationContext;
