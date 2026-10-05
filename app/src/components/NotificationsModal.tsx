import { useApp } from '../state/store';
import { go } from '../router';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NotificationsModal({ isOpen, onClose }: NotificationsModalProps) {
  const { notifications, markNotificationRead, clearNotifications } = useApp();

  if (!isOpen) return null;

  const handleItemClick = (n: { id: string; targetId?: string; targetType?: string }) => {
    markNotificationRead(n.id);
    onClose();
    if (n.targetType === 'collection') {
      go('groups');
    } else if (n.targetType === 'item' && n.targetId) {
      go(`item/${n.targetId}`);
    } else if (n.targetType === 'group' && n.targetId) {
      go(`groups/${n.targetId}`);
    } else {
      go('');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet notif-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Notifications">
        <div className="modal-head">
          <div>
            <p className="eyebrow">Activity & Respect</p>
            <h3>Notifications ({notifications.filter((n) => !n.read).length} new)</h3>
          </div>
          <div className="row gap-xs">
            <button className="btn small" onClick={clearNotifications}>
              Mark all read
            </button>
            <button className="icon-btn" onClick={onClose} aria-label="Close modal">✕</button>
          </div>
        </div>

        <div className="modal-body stack-xs">
          {notifications.length === 0 ? (
            <p className="muted text-center" style={{ padding: '30px 0' }}>No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`notif-item card compact ${!n.read ? 'unread' : ''}`}
                onClick={() => handleItemClick(n)}
                role="button"
              >
                <span className="notif-avatar">{n.actor.avatarEmoji || '👤'}</span>
                <div className="grow">
                  <p className="notif-text">
                    <b>{n.actor.name}</b> {n.text}
                  </p>
                  <span className="small muted">
                    {new Date(n.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                {!n.read && <span className="notif-dot" />}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
