import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  IconBell,
  IconBot,
  IconChevronDown,
  IconLogOut,
  IconLogoMark,
  IconMenu,
  IconPlus,
  IconSettings,
  IconSync,
  IconUser,
} from './icons'
import NotificationPanel from './NotificationPanel'
import { useApp } from '../context/AppContext'
import { logout as apiLogout } from '../api'

// ── Derive initials from full name ────────────────────────────────────────────
function getInitials(fullName = '') {
  const parts = fullName.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return fullName.slice(0, 2).toUpperCase()
}

// ── Profile dropdown ──────────────────────────────────────────────────────────
function ProfileDropdown({ open, onClose, profile, onSettings, onSignOut, signOutError }) {
  const ref = useRef(null)

  // Close on outside click
  useEffect(() => {
    if (!open) return
    function handle(e) {
      if (ref.current && !ref.current.contains(e.target)) onClose()
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="profile-dropdown" ref={ref} role="menu" aria-label="Profile menu">
      {/* User info */}
      <div className="profile-dropdown-header">
        <span className="profile-dropdown-avatar">{getInitials(profile.fullName)}</span>
        <div>
          <p className="profile-dropdown-name">{profile.fullName}</p>
          <p className="profile-dropdown-role">{profile.role}</p>
          <p className="profile-dropdown-email">{profile.email}</p>
        </div>
      </div>
      <div className="profile-dropdown-divider" />
      {/* Actions */}
      <button type="button" className="profile-dropdown-item" role="menuitem"
        onClick={onSettings}>
        <IconSettings /> Settings
      </button>
      <div className="profile-dropdown-divider" />
      {signOutError && (
        <p className="profile-dropdown-error" role="alert">{signOutError}</p>
      )}
      <button type="button" className="profile-dropdown-item profile-dropdown-item--danger"
        role="menuitem"
        onClick={onSignOut}>
        <IconLogOut /> Sign out
      </button>
    </div>
  )
}

// ── Navbar ────────────────────────────────────────────────────────────────────
function Navbar({ onMenuToggle }) {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    profile,
    liveSync,
    toggleLiveSync,
    triggerAddMedicine,
    triggerAssistant,
  } = useApp()

  const navigate = useNavigate()
  const [notifOpen,     setNotifOpen]     = useState(false)
  const [profileOpen,   setProfileOpen]   = useState(false)
  const [signingOut,    setSigningOut]    = useState(false)
  const [signOutError,  setSignOutError]  = useState('')

  const initials = getInitials(profile.fullName)

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    setSignOutError('')
    try {
      await apiLogout()
      // Cookie is cleared by the backend. Navigate to login —
      // RequireAuth will block re-entry if the cookie is gone.
      navigate('/login', { replace: true })
    } catch {
      setSigningOut(false)
      setSignOutError('Sign out failed. Please try again.')
    }
  }

  return (
    <header className="app-navbar">
      {/* ── Mobile sidebar toggle ─────────────────────────────── */}
      <button
        className="navbar-menu-btn d-lg-none"
        type="button"
        onClick={onMenuToggle}
        aria-label="Open menu"
        aria-expanded={false}
      >
        <IconMenu />
      </button>

      {/* ── Brand ────────────────────────────────────────────── */}
      <Link to="/" className="brand">
        <span className="brand-mark"><IconLogoMark /></span>
        <span>
          <span className="brand-name">Medora</span>
          <span className="brand-tag">Medicine Reminder</span>
        </span>
      </Link>

      {/* ── Centre action strip (desktop only) ───────────────── */}
      <div className="navbar-centre d-none d-lg-flex">
        {/* Live Sync */}
        <button
          type="button"
          className={`navbar-pill-btn${liveSync ? ' navbar-pill-btn--active' : ''}`}
          onClick={toggleLiveSync}
          aria-pressed={liveSync}
          title={liveSync ? 'Live Sync is ON' : 'Enable Live Sync'}
        >
          <span className={`navbar-sync-dot${liveSync ? ' navbar-sync-dot--on' : ''}`}
            aria-hidden="true" />
          <IconSync />
          <span>Live Sync{liveSync ? ' ON' : ''}</span>
        </button>

        {/* Medora AI */}
        <button
          type="button"
          className="navbar-pill-btn navbar-pill-btn--ai"
          onClick={triggerAssistant}
          title="Open Medora AI Assistant"
        >
          <IconBot />
          <span>Medora AI</span>
        </button>

        {/* Add Medicine */}
        <button
          type="button"
          className="btn-app btn-app-primary navbar-add-btn"
          onClick={triggerAddMedicine}
          aria-label="Add a new medicine"
        >
          <IconPlus />
          <span>Add Medicine</span>
        </button>
      </div>

      {/* ── Right actions ────────────────────────────────────── */}
      <div className="navbar-actions">
        {/* Notification bell */}
        <div className="notif-btn-wrap">
          <button
            type="button"
            className={`icon-btn${notifOpen ? ' icon-btn--active' : ''}`}
            onClick={() => { setNotifOpen((v) => !v); setProfileOpen(false) }}
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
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

          {notifOpen && (
            <div className="notif-backdrop-inline" onClick={() => setNotifOpen(false)} aria-hidden="true" />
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

        {/* User profile chip + dropdown */}
        <div className="profile-chip-wrap">
          <button
            type="button"
            className={`user-chip user-chip--btn${profileOpen ? ' user-chip--open' : ''}`}
            onClick={() => { setProfileOpen((v) => !v); setNotifOpen(false) }}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            aria-label={`Profile: ${profile.fullName}`}
          >
            <span className="user-avatar" aria-hidden="true">{initials}</span>
            <span className="user-meta d-none d-lg-block">
              <span className="user-name">{profile.fullName}</span>
              <span className="user-role">{profile.role}</span>
            </span>
            <span className="user-chip-chevron d-none d-lg-flex" aria-hidden="true">
              <IconChevronDown />
            </span>
          </button>

          <ProfileDropdown
            open={profileOpen}
            onClose={() => setProfileOpen(false)}
            profile={profile}
            onSettings={() => { setProfileOpen(false); navigate('/settings') }}
            onSignOut={handleSignOut}
            signOutError={signOutError}
          />
        </div>
      </div>
    </header>
  )
}

export default Navbar
