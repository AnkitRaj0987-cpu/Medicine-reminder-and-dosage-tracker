import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import Toast from '../components/Toast'
import { IconCaregiver, IconCheck, IconClock, IconX } from '../components/icons'

const RELATIONSHIP_OPTIONS = [
  'Family member',
  'Spouse / Partner',
  'Parent',
  'Child',
  'Sibling',
  'Friend',
  'Doctor',
  'Nurse',
  'Other',
]

// ─── Invite Modal ─────────────────────────────────────────────────────────────
function InviteModal({ open, onClose, onSend }) {
  const EMPTY = { name: '', email: '', relationship: 'Family member' }
  const [form, setForm]     = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const firstRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setForm(EMPTY)
    setErrors({})
    setSending(false)
    setTimeout(() => firstRef.current?.focus(), 60)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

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
    if (!form.name.trim())  e.name  = 'Name is required.'
    if (!form.email.trim()) e.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address.'
    return e
  }

  async function submit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSending(true)
    await new Promise((r) => setTimeout(r, 500))
    setSending(false)
    onSend(form)
  }

  return (
    <div className="modal-backdrop" role="presentation"
      onClick={(e) => { if (e.target.classList.contains('modal-backdrop')) onClose() }}>
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="invite-title">
        <div className="modal-header-app">
          <div className="modal-header-left">
            <span className="modal-icon-wrap" aria-hidden="true"><IconCaregiver /></span>
            <h2 className="modal-title" id="invite-title">Add caregiver</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close"><IconX /></button>
        </div>
        <form className="modal-body-app" onSubmit={submit} noValidate>
          <p className="body-text mb-0">
            Your caregiver will receive a mock invitation and can view your medication progress.
          </p>

          <div className="modal-field">
            <label className="form-label-app" htmlFor="cg-name">
              Caregiver name <span className="field-required" aria-hidden="true">*</span>
            </label>
            <input id="cg-name" name="name" type="text" ref={firstRef}
              className={`form-control-app modal-input${errors.name ? ' input-error' : ''}`}
              placeholder="e.g. Priya Raj" value={form.name} onChange={change} autoComplete="name" />
            {errors.name && <p className="field-error" role="alert">{errors.name}</p>}
          </div>

          <div className="modal-field">
            <label className="form-label-app" htmlFor="cg-email">
              Email address <span className="field-required" aria-hidden="true">*</span>
            </label>
            <input id="cg-email" name="email" type="email"
              className={`form-control-app modal-input${errors.email ? ' input-error' : ''}`}
              placeholder="e.g. priya@example.com" value={form.email} onChange={change} autoComplete="email" />
            {errors.email && <p className="field-error" role="alert">{errors.email}</p>}
          </div>

          <div className="modal-field">
            <label className="form-label-app" htmlFor="cg-rel">Relationship</label>
            <select id="cg-rel" name="relationship" className="form-select-app modal-select"
              value={form.relationship} onChange={change}>
              {RELATIONSHIP_OPTIONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>

          <div className="modal-footer-app">
            <button type="button" className="btn-app btn-app-secondary" onClick={onClose} disabled={sending}>Cancel</button>
            <button type="submit" className="btn-app btn-app-primary" disabled={sending} aria-busy={sending}>
              {sending
                ? <><span className="btn-spinner" aria-hidden="true" /> Sending&hellip;</>
                : <><IconCheck /> Send invite</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Remove Confirm ───────────────────────────────────────────────────────────
function RemoveModal({ open, name, onClose, onConfirm }) {
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null
  return (
    <div className="modal-backdrop" role="presentation"
      onClick={(e) => { if (e.target.classList.contains('modal-backdrop')) onClose() }}>
      <div className="modal-panel modal-panel--sm" role="dialog" aria-modal="true" aria-labelledby="rm-title">
        <div className="modal-header-app">
          <div className="modal-header-left">
            <span className="modal-icon-wrap modal-icon-wrap--danger" aria-hidden="true"><IconX /></span>
            <h2 className="modal-title" id="rm-title">Remove caregiver access?</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close"><IconX /></button>
        </div>
        <div className="modal-body-app">
          <p className="body-text mb-0">
            <strong>{name}</strong> will no longer be able to view your medication progress.
          </p>
          <div className="modal-footer-app mt-2">
            <button type="button" className="btn-app btn-app-secondary" onClick={onClose}>Cancel</button>
            <button type="button" className="btn-app btn-app-danger" onClick={onConfirm}>Remove access</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Shared Progress Preview ──────────────────────────────────────────────────
function SharedProgress({ stats }) {
  return (
    <div className="cg-progress-card mr-card">
      <p className="label-text mb-3">Shared progress &mdash; today</p>
      <div className="row g-3">
        {[
          { label: "Adherence",    value: `${stats.adherence}%`, cls: '' },
          { label: "Taken",        value: `${stats.taken} / ${stats.total}`, cls: 'cg-stat--taken' },
          { label: "Pending",      value: stats.pending, cls: stats.pending > 0 ? 'cg-stat--pending' : '' },
          { label: "Missed",       value: stats.total - stats.taken - stats.pending > 0
              ? stats.total - stats.taken - stats.pending : 0, cls: 'cg-stat--missed' },
        ].map(({ label, value, cls }) => (
          <div key={label} className="col-6">
            <div className="cg-mini-stat">
              <p className="label-text mb-1">{label}</p>
              <p className={`cg-mini-value ${cls}`}>{value}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Caregiver Page ───────────────────────────────────────────────────────────
function Caregiver() {
  const { caregiver, stats, inviteCaregiver, removeCaregiver } = useApp()
  const [inviteOpen,  setInviteOpen]  = useState(false)
  const [removeOpen,  setRemoveOpen]  = useState(false)
  const [toast, setToast]             = useState({ visible: false, message: '' })

  function showToast(msg) { setToast({ visible: true, message: msg }) }
  function hideToast()    { setToast((t) => ({ ...t, visible: false })) }

  function handleSend(data) {
    inviteCaregiver(data)
    setInviteOpen(false)
    showToast('\u2713 Caregiver invitation sent')
  }

  function handleRemove() {
    removeCaregiver()
    setRemoveOpen(false)
    showToast('Caregiver access removed')
  }

  const isNone    = caregiver.status === 'none'
  const isInvited = caregiver.status === 'invited' || caregiver.status === 'connected'

  return (
    <>
      <Toast message={toast.message} visible={toast.visible} onClose={hideToast} />
      <InviteModal open={inviteOpen} onClose={() => setInviteOpen(false)} onSend={handleSend} />
      <RemoveModal open={removeOpen} name={caregiver.name}
        onClose={() => setRemoveOpen(false)} onConfirm={handleRemove} />

      {/* ── Header ── */}
      <div className="hero-block mb-4">
        <div className="hero-text">
          <p className="label-text hero-kicker">Care network</p>
          <h1 className="page-title">Caregiver</h1>
          <p className="body-text mb-0 mt-2">
            Keep someone you trust informed about your medication progress.
          </p>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          {/* ── Not connected ── */}
          {isNone && (
            <div className="mr-card cg-access-card">
              <div className="cg-access-icon" aria-hidden="true"><IconCaregiver /></div>
              <div>
                <p className="label-text mb-1">Caregiver access</p>
                <h2 className="section-title mb-1">Not connected</h2>
                <p className="body-text mb-4">
                  Share your medication progress with a trusted family member or caregiver.
                  They will receive a notification when you miss a dose.
                </p>
                <button
                  type="button"
                  className="btn-app btn-app-primary"
                  onClick={() => setInviteOpen(true)}
                >
                  <IconCaregiver /> Add caregiver
                </button>
              </div>
            </div>
          )}

          {/* ── Invited / Connected ── */}
          {isInvited && (
            <div className="mr-card cg-connected-card">
              <div className="cg-connected-header">
                <div className="cg-avatar" aria-hidden="true">
                  {caregiver.name.charAt(0).toUpperCase()}
                </div>
                <div className="cg-connected-info">
                  <h2 className="section-title mb-0">{caregiver.name}</h2>
                  <p className="helper-text mb-0">{caregiver.relationship}</p>
                  <p className="helper-text mb-0">{caregiver.email}</p>
                </div>
                <span className="cg-status-badge">
                  <span className="status-dot" aria-hidden="true" />
                  Invite sent
                </span>
              </div>

              <p className="body-text mt-3 mb-0">
                An invitation has been sent to <strong>{caregiver.email}</strong>.
                Once they accept, they will be able to view your daily medication progress.
              </p>

              <div className="cg-connected-actions mt-4">
                <button
                  type="button"
                  className="btn-app btn-app-secondary btn-app-sm"
                  onClick={() => setRemoveOpen(true)}
                >
                  Remove access
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Shared progress preview ── */}
        <div className="col-lg-5">
          <h2 className="section-title mb-3">Today&rsquo;s summary</h2>
          <SharedProgress stats={stats} />

          {/* Future: Gmail note */}
          <div className="mr-card cg-future-card mt-3">
            <p className="label-text mb-1">Email notifications</p>
            <p className="body-text mb-0">
              Automatic missed-dose email alerts to your caregiver will be available
              once the backend and n8n workflow are connected.
            </p>
            <span className="cg-coming-soon">Coming soon</span>
          </div>
        </div>
      </div>
    </>
  )
}

export default Caregiver
