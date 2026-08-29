import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import Toast from '../components/Toast'
import { IconCheck, IconSettings, IconX } from '../components/icons'

// ─── Toggle Switch ─────────────────────────────────────────────────────────────
function Toggle({ id, checked, onChange, label }) {
  return (
    <label className="settings-toggle-row" htmlFor={id}>
      <span className="settings-toggle-label">{label}</span>
      <span className={`settings-switch${checked ? ' settings-switch--on' : ''}`} aria-hidden="true" />
      <input
        id={id}
        type="checkbox"
        className="settings-toggle-input"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-checked={checked}
      />
    </label>
  )
}

// ─── Settings Section Card ────────────────────────────────────────────────────
function SettingsCard({ title, description, children }) {
  return (
    <div className="mr-card settings-card">
      <div className="settings-card-header">
        <h2 className="section-title mb-0">{title}</h2>
        {description && <p className="body-text mb-0 mt-1">{description}</p>}
      </div>
      <div className="settings-card-body">{children}</div>
    </div>
  )
}

// ─── Profile Edit Modal ───────────────────────────────────────────────────────
function ProfileModal({ open, onClose, onSave, profile }) {
  const [form, setForm]     = useState({ fullName: '', email: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const firstRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setForm({ fullName: profile.fullName, email: profile.email })
    setErrors({})
    setSaving(false)
    setTimeout(() => firstRef.current?.focus(), 60)
  }, [open, profile.fullName, profile.email])

  useEffect(() => {
    if (!open) return
    const fn = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', fn)
    return () => document.removeEventListener('keydown', fn)
  }, [open, onClose])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  function change(e) {
    const { name, value } = e.target
    setForm((p) => ({ ...p, [name]: value }))
    if (errors[name]) setErrors((p) => ({ ...p, [name]: undefined }))
  }

  function validate() {
    const e = {}
    if (!form.fullName.trim()) e.fullName = 'Name is required.'
    if (!form.email.trim())    e.email    = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email.'
    return e
  }

  async function submit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSaving(true)
    await new Promise((r) => setTimeout(r, 350))
    setSaving(false)
    onSave(form)
  }

  return (
    <div className="modal-backdrop" role="presentation"
      onClick={(e) => { if (e.target.classList.contains('modal-backdrop')) onClose() }}>
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="profile-title">
        <div className="modal-header-app">
          <div className="modal-header-left">
            <span className="modal-icon-wrap" aria-hidden="true"><IconSettings /></span>
            <h2 className="modal-title" id="profile-title">Edit profile</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close"><IconX /></button>
        </div>
        <form className="modal-body-app" onSubmit={submit} noValidate>
          <div className="modal-field">
            <label className="form-label-app" htmlFor="prof-name">
              Full name <span className="field-required" aria-hidden="true">*</span>
            </label>
            <input id="prof-name" name="fullName" type="text" ref={firstRef}
              className={`form-control-app modal-input${errors.fullName ? ' input-error' : ''}`}
              value={form.fullName} onChange={change} autoComplete="name" />
            {errors.fullName && <p className="field-error" role="alert">{errors.fullName}</p>}
          </div>
          <div className="modal-field">
            <label className="form-label-app" htmlFor="prof-email">
              Email address <span className="field-required" aria-hidden="true">*</span>
            </label>
            <input id="prof-email" name="email" type="email"
              className={`form-control-app modal-input${errors.email ? ' input-error' : ''}`}
              value={form.email} onChange={change} autoComplete="email" />
            {errors.email && <p className="field-error" role="alert">{errors.email}</p>}
          </div>
          <div className="modal-footer-app">
            <button type="button" className="btn-app btn-app-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="btn-app btn-app-primary" disabled={saving} aria-busy={saving}>
              {saving
                ? <><span className="btn-spinner" aria-hidden="true" /> Saving&hellip;</>
                : <><IconCheck /> Save profile</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Settings Page ────────────────────────────────────────────────────────────
function Settings() {
  const { profile, settings, updateProfile, updateSetting } = useApp()
  const [profileOpen, setProfileOpen] = useState(false)
  const [toast, setToast]             = useState({ visible: false, message: '' })

  function showToast(msg) { setToast({ visible: true, message: msg }) }
  function hideToast()    { setToast((t) => ({ ...t, visible: false })) }

  function handleProfileSave(data) {
    updateProfile(data)
    setProfileOpen(false)
    showToast('\u2713 Profile updated')
  }

  function toggle(group, key) {
    updateSetting(group, key, !settings[group][key])
  }

  return (
    <>
      <Toast message={toast.message} visible={toast.visible} onClose={hideToast} />
      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onSave={handleProfileSave}
        profile={profile}
      />

      {/* ── Header ── */}
      <div className="hero-block mb-4">
        <div className="hero-text">
          <p className="label-text hero-kicker">Account &amp; preferences</p>
          <h1 className="page-title">Settings</h1>
          <p className="body-text mb-0 mt-2">
            Manage your profile, reminders, and notification preferences.
          </p>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">

          {/* ── Profile ── */}
          <SettingsCard title="Profile" description="Your personal information">
            <div className="settings-profile-row">
              <div className="settings-avatar" aria-hidden="true">
                {profile.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="settings-profile-info">
                <p className="settings-profile-name">{profile.fullName}</p>
                <p className="helper-text mb-0">{profile.role}</p>
                <p className="helper-text mb-0">{profile.email}</p>
              </div>
              <button
                type="button"
                className="btn-app btn-app-secondary btn-app-sm"
                onClick={() => setProfileOpen(true)}
              >
                Edit profile
              </button>
            </div>
          </SettingsCard>

          {/* ── Reminder preferences ── */}
          <SettingsCard
            title="Medication reminders"
            description="Control when you receive dose reminders."
          >
            <div className="settings-toggles">
              <Toggle
                id="s-med-rem"
                label="Reminder notifications"
                checked={settings.reminders.medicationReminders}
                onChange={(v) => { toggle('reminders', 'medicationReminders'); showToast(`Reminder notifications ${v ? 'enabled' : 'disabled'}`) }}
              />
              <div className="settings-divider" />
              <Toggle
                id="s-missed-rem"
                label="Missed dose reminders"
                checked={settings.reminders.missedDoseReminders}
                onChange={(v) => { toggle('reminders', 'missedDoseReminders'); showToast(`Missed dose reminders ${v ? 'enabled' : 'disabled'}`) }}
              />
              <div className="settings-divider" />
              <Toggle
                id="s-upcoming-rem"
                label="Upcoming dose reminders"
                checked={settings.reminders.upcomingDoseReminders}
                onChange={(v) => { toggle('reminders', 'upcomingDoseReminders'); showToast(`Upcoming dose reminders ${v ? 'enabled' : 'disabled'}`) }}
              />
            </div>
          </SettingsCard>

          {/* ── Notification preferences ── */}
          <SettingsCard
            title="Notification preferences"
            description="Choose which in-app notifications you receive."
          >
            <div className="settings-toggles">
              <Toggle
                id="s-inapp"
                label="In-app notifications"
                checked={settings.notifications.inAppNotifications}
                onChange={(v) => { toggle('notifications', 'inAppNotifications'); showToast(`In-app notifications ${v ? 'enabled' : 'disabled'}`) }}
              />
              <div className="settings-divider" />
              <Toggle
                id="s-dose-conf"
                label="Dose taken confirmations"
                checked={settings.notifications.doseTakenConfirmations}
                onChange={(v) => { toggle('notifications', 'doseTakenConfirmations'); showToast(`Dose confirmations ${v ? 'enabled' : 'disabled'}`) }}
              />
              <div className="settings-divider" />
              <Toggle
                id="s-cg-updates"
                label="Caregiver updates"
                checked={settings.notifications.caregiverUpdates}
                onChange={(v) => { toggle('notifications', 'caregiverUpdates'); showToast(`Caregiver updates ${v ? 'enabled' : 'disabled'}`) }}
              />
            </div>
          </SettingsCard>

        </div>

        <div className="col-lg-5">
          {/* ── Email notifications (future) ── */}
          <SettingsCard title="Email notifications">
            <div className="settings-future-banner">
              <span className="settings-coming-soon">Coming soon</span>
              <p className="body-text mb-0 mt-2">
                Email alerts for missed medications will be connected through
                the backend and n8n workflow in a future update.
                No emails are currently being sent.
              </p>
            </div>
          </SettingsCard>

          {/* ── App info ── */}
          <div className="mr-card settings-card mt-4">
            <div className="settings-card-header">
              <h2 className="section-title mb-0">About Medora</h2>
            </div>
            <div className="settings-card-body">
              <dl className="settings-info-list">
                <div className="settings-info-row">
                  <dt>Version</dt><dd>1.0.0-demo</dd>
                </div>
                <div className="settings-info-row">
                  <dt>Stack</dt><dd>React + Vite + Bootstrap</dd>
                </div>
                <div className="settings-info-row">
                  <dt>Backend</dt><dd>Connecting soon</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default Settings
