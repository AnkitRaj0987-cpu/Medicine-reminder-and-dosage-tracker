import { useState } from 'react'
import { Link } from 'react-router-dom'
import { IconBell, IconLogoMark, IconMenu } from './icons'
import NotificationPanel from './NotificationPanel'
import { useApp } from '../context/AppContext'

// Derive two-letter initials from a full name string
function getInitials(fullName = '') {
  const parts = fullName.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return fullName.slice(0, 2).toUpperCase()
}

function Navbar() {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    profile,                   // ← live profile from shared context
  } = useApp()
  const [notifOpen, setNotifOpen] = useState(false)

  const initials = getInitials(profile.fullName)

  return (
    <>
      <header className="app-navbar">
        {/* Mobile sidebar toggle */}
        <button
          className="navbar-menu-btn d-lg-none"
          type="button"
          data-bs-toggle="offcanvas"
          data-bs-target="#appSidebar"
          aria-controls="appSidebar"
          aria-label="Open menu"
        >
          <IconMenu />
        </button>

        {/* Brand */}
        <Link to="/" className="brand">
          <span className="brand-mark">
            <IconLogoMark />
          </span>
          <span>
            <span className="brand-name">Medora</span>
            <span className="brand-tag">Medicine Reminder</span>
          </span>
        </Link>

        {/* Actions */}
        <div className="navbar-actions">
          {/* Notification bell */}
          <div className="notif-btn-wrap">
            <button
              type="button"
              className={`icon-btn${notifOpen ? ' icon-btn--active' : ''}`}
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={
                unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : 'Notifications'
              }
              aria-expanded={notifOpen}
              aria-haspopup="dialog"
            >
              <IconBell />
              {unreadCount > 0 && (
                <span className="notify-badge" aria-hidden="true">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Notification panel anchored to the bell */}
            {notifOpen && (
              <div
                className="notif-backdrop-inline"
                onClick={() => setNotifOpen(false)}
                aria-hidden="true"
              />
            )}
            <NotificationPanel
              open={notifOpen}
              onClose={() => setNotifOpen(false)}
              notifications={notifications}
              unreadCount={unreadCount}
              onMarkRead={markNotificationRead}
              onMarkAllRead={markAllNotificationsRead}
            />
          </div>

          {/* User chip */}
          <div className="user-chip" aria-label={`Signed in as ${profile.fullName}`}>
            <span className="user-avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="user-meta">
              <span className="user-name">{profile.fullName}</span>
              <span className="user-role">{profile.role}</span>
            </span>
          </div>
        </div>
      </header>
    </>
  )
}

export default Navbar
