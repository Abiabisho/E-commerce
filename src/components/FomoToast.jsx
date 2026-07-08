// ======================== FOMO TOAST ========================
import { useNotifications } from '../context/NotificationContext';
import './FomoToast.css';

export default function FomoToast() {
  const { fomoNotification, dismissFomo } = useNotifications();

  if (!fomoNotification) return null;

  return (
    <div className="fomo-toast" onClick={dismissFomo}>
      <div className="fomo-icon">🔥</div>
      <div className="fomo-content">
        <p className="fomo-title">{fomoNotification.title || 'Trending Now!'}</p>
        <p className="fomo-msg">{fomoNotification.message}</p>
      </div>
      <button className="fomo-close" onClick={(e) => { e.stopPropagation(); dismissFomo(); }}>×</button>
      <div className="fomo-progress" />
    </div>
  );
}
