import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import Toast from '../components/Toast'
import { IconCheck, IconPhone, IconSettings, IconX } from '../components/icons'
import { savePhone, testSmsReminder } from '../api'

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

// ─── E.164 phone validation (mirrors backend rule) ────────────────────────────
const E164_RE = /^\+[1-9]\d{7,14}$/
function isValidPhone(p) { return E164_RE.test((p || '').trim()) }

// ─── SMS Reminders Card ───────────────────────────────────────────────────────
function SmsCard({ profile, settings, updateProfile, updateSetting, showToast }) {
  const [phone,        setPhone]        = useState(profile.phoneNumber || '')
  const [phoneError,   setPhoneError]   = useState('')
  const [phoneSaving,  setPhoneSaving]  = useState(false)
  const [testLoading,  setTestLoading]  = useState(false)
  const [testResult,   setTestResult]   = useState(null)  // { ok, message }

  // Keep local phone in sync when profile reloads from server
  useEffect(() => { setPhone(profile.phoneNumber || '') }, [profile.phoneNumber])

  const smsEnabled = settings.smsReminders?.enabled ?? false

  async function handlePhoneSave(e) {
    e.preventDefault()
    const trimmed = phone.trim()
    if (trimmed !== '' && !isValidPhone(trimmed)) {
      setPhoneError('Enter a valid E.164 number, e.g. +919876543210')
      return
    }
    setPhoneError('')
    setPhoneSaving(true)
    try {
      await savePhone(trimmed)
      await updateProfile({ phoneNumber: trimmed })
      showToast('✓ Phone number saved')
    } catch (err) {
      setPhoneError(err.message || 'Could not save phone number.')
    } finally {
      setPhoneSaving(false)
    }
  }

  async function handleTest() {
    setTestLoading(true)
    setTestResult(null)
    try {
      const res = await testSmsReminder()
      setTestResult({ ok: true, message: res.message || 'Test SMS sent.' })
    } catch (err) {
      setTestResult({ ok: false, message: err.message || 'Test failed.' })
    } finally {
      setTestLoading(false)
    }
  }

  return (
    <SettingsCard
      title="SMS medication reminders"
      description="Receive an SMS when a dose is due."
    >
      {/* Enable/disable toggle */}
      <div className="settings-toggles mb-3">
        <Toggle
          id="s-sms-enabled"
          label="SMS reminders"
          checked={smsEnabled}
          onChange={(v) => {
            updateSetting('smsReminders', 'enabled', v)
            showToast(`SMS reminders ${v ? 'enabled' : 'disabled'}`)
          }}
        />
      </div>

      {/* Phone number input */}
      <form onSubmit={handlePhoneSave} noValidate>
        <div className="modal-field mb-2">
          <label className="form-label-app" htmlFor="sms-phone">
            Phone number
          </label>
          <div className="sms-phone-row">
            <span className="sms-phone-icon" aria-hidden="true"><IconPhone /></span>
            <input
              id="sms-phone"
              type="tel"
              className={`form-control-app modal-input sms-phone-input${phoneError ? ' input-error' : ''}`}
              placeholder="+919876543210"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setPhoneError('') }}
              autoComplete="tel"
              aria-describedby={phoneError ? 'sms-phone-err' : 'sms-phone-hint'}
            />
            <button
              type="submit"
              className="btn-app btn-app-secondary btn-app-sm sms-save-btn"
              disabled={phoneSaving}
              aria-busy={phoneSaving}
            >
              {phoneSaving ? <span className="btn-spinner" aria-hidden="true" /> : null}
              {phoneSaving ? 'Saving…' : 'Save'}
            </button>
          </div>
          {phoneError
            ? <p className="field-error mt-1" id="sms-phone-err" role="alert">{phoneError}</p>
            : <p className="helper-text mt-1 mb-0" id="sms-phone-hint">E.164 format required, e.g. +919876543210</p>
          }
        </div>
      </form>

      {/* Test button — only shown when phone is saved and valid */}
      {profile.phoneNumber && isValidPhone(profile.phoneNumber) && (
        <div className="sms-test-row">
          <button
            type="button"
            className="btn-app btn-app-secondary btn-app-sm"
            onClick={handleTest}
            disabled={testLoading}
            aria-busy={testLoading}
          >
            {testLoading ? <><span className="btn-spinner" aria-hidden="true" /> Sending…</> : 'Send test SMS'}
          </button>
          {testResult && (
            <p className={`sms-test-result${testResult.ok ? ' sms-test-result--ok' : ' sms-test-result--err'}`}
              role="status">
              {testResult.message}
            </p>
          )}
        </div>
      )}

      <p className="helper-text mt-3 mb-0 sms-privacy-note">
        Your phone number is only used to send medication reminders.
        Twilio credentials are never exposed to the browser.
      </p>
    </SettingsCard>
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
          {/* ── SMS Reminders ── */}
          <SmsCard
            profile={profile}
            settings={settings}
            updateProfile={updateProfile}
            updateSetting={updateSetting}
            showToast={showToast}
          />

          {/* ── App info ── */}
          <div className="mr-card settings-card mt-4">
            <div className="settings-card-header">
              <h2 className="section-title mb-0">About Medora</h2>
            </div>
            <div className="settings-card-body">
              <dl className="settings-info-list">
                <div className="settings-info-row">
                  <dt>Version</dt><dd>1.0.0</dd>
                </div>
                <div className="settings-info-row">
                  <dt>Stack</dt><dd>React + Vite + Express + MongoDB</dd>
                </div>
                <div className="settings-info-row">
                  <dt>SMS</dt><dd>Twilio (configurable)</dd>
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
