import { useEffect } from 'react'
import { IconBell, IconCheck, IconClock, IconX } from './icons'

// ── Notification type config ──────────────────────────────────────────────────
const TYPE_CONFIG = {
  taken:    { icon: <IconCheck />,  cls: 'notif-icon--taken',    label: 'Dose recorded' },
  missed:   { icon: <IconClock />,  cls: 'notif-icon--missed',   label: 'Missed dose' },
  upcoming: { icon: <IconClock />,  cls: 'notif-icon--upcoming', label: 'Upcoming dose' },
  info:     { icon: <IconBell />,   cls: 'notif-icon--info',     label: 'Info' },
}

function NotificationItem({ notif, onRead }) {
  const cfg = TYPE_CONFIG[notif.type] || TYPE_CONFIG.info

  return (
    <button
      type="button"
      className={`notif-item${notif.read ? ' notif-item--read' : ''}`}
      onClick={() => onRead(notif.id)}
      aria-label={`${notif.title}: ${notif.body}${notif.read ? '' : ' (unread)'}`}
    >
      <span className={`notif-icon-wrap ${cfg.cls}`} aria-hidden="true">
        {cfg.icon}
      </span>
      <div className="notif-body">
        <p className="notif-title">{notif.title}</p>
        <p className="notif-text">{notif.body}</p>
        <p className="notif-time">{notif.time}</p>
      </div>
      {!notif.read && (
        <span className="notif-unread-dot" aria-hidden="true" />
      )}
    </button>
  )
}

/**
 * NotificationPanel
 * Props:
 *   open                    — boolean
 *   onClose                 — callback
 *   notifications           — array from useAppState
 *   unreadCount             — number
 *   onMarkRead(id)          — mark single notification read
 *   onMarkAllRead()         — mark all read
 */
function NotificationPanel({
  open,
  onClose,
  notifications = [],
  unreadCount = 0,
  onMarkRead,
  onMarkAllRead,
}) {
  // Close on Escape
  useEffect(() => {
    if (!open) return
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="notif-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-panel-title"
    >
      {/* Header */}
      <div className="notif-header">
        <div className="notif-header-left">
          <span className="notif-header-icon" aria-hidden="true"><IconBell /></span>
          <div>
            <h2 className="notif-title-main" id="notif-panel-title">Notifications</h2>
            {unreadCount > 0 && (
              <p className="notif-unread-label">
                {unreadCount} unread
              </p>
            )}
          </div>
        </div>
        <div className="notif-header-actions">
          {unreadCount > 0 && (
            <button
              type="button"
              className="btn-app btn-app-ghost btn-app-sm"
              onClick={onMarkAllRead}
              aria-label="Mark all notifications as read"
            >
              Mark all read
            </button>
          )}
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close notifications"
          >
            <IconX />
          </button>
        </div>
      </div>

      {/* List */}
      <div className="notif-list" role="list">
        {notifications.length === 0 ? (
          <div className="notif-empty">
            <span className="notif-empty-icon" aria-hidden="true"><IconBell /></span>
            <p className="notif-empty-text">No notifications yet.</p>
          </div>
        ) : (
          notifications.map((n) => (
            <NotificationItem
              key={n.id}
              notif={n}
              onRead={onMarkRead}
            />
          ))
        )}
      </div>

      {/* Footer note — future Gmail integration */}
      <div className="notif-footer">
        <p className="helper-text mb-0">
          Email notifications via Gmail will be added in a future update.
        </p>
      </div>
    </div>
  )
}

export default NotificationPanel
