import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { FREQ_LABELS } from '../data/mockDashboard'
import Toast from '../components/Toast'
import {
  IconCheck,
  IconClock,
  IconPills,
  IconPlus,
  IconX,
} from '../components/icons'

// ─── Constants ────────────────────────────────────────────────────────────────
const UNIT_OPTIONS = ['mg', 'mcg', 'g', 'ml', 'IU', '%']
const FORM_OPTIONS = ['tablet', 'capsule', 'liquid', 'injection', 'patch', 'drops', 'inhaler']
const FREQ_OPTIONS = Object.entries(FREQ_LABELS).map(([value, label]) => ({ value, label }))

const STATUS_CONFIG = {
  active:   { label: 'Active',    cls: 'med-cat-badge--active' },
  paused:   { label: 'Paused',    cls: 'med-cat-badge--paused' },
  stopped:  { label: 'Stopped',   cls: 'med-cat-badge--stopped' },
}

const EMPTY_FORM = {
  name: '',
  dosageAmount: '',
  dosageUnit: 'mg',
  dosageForm: 'tablet',
  frequency: 'once-daily',
  time: '',
  instruction: '',
}

function validate(form) {
  const e = {}
  if (!form.name.trim())          e.name         = 'Medicine name is required.'
  if (!form.dosageAmount.trim())  e.dosageAmount  = 'Dosage amount is required.'
  else if (isNaN(Number(form.dosageAmount)) || Number(form.dosageAmount) <= 0)
    e.dosageAmount = 'Enter a valid positive number.'
  if (!form.time)                 e.time          = 'Time is required.'
  return e
}

function formatTime(t) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

function timeToInput(display) {
  if (!display) return ''
  const m = display.match(/(\d+):(\d+)\s*(AM|PM)/i)
  if (!m) return ''
  let h = parseInt(m[1], 10)
  const min = m[2]
  const pm  = m[3].toUpperCase() === 'PM'
  if (pm && h !== 12) h += 12
  if (!pm && h === 12) h = 0
  return `${String(h).padStart(2, '0')}:${min}`
}

// ─── Medicine Form Modal (Add + Edit) ─────────────────────────────────────────
function MedicineFormModal({ open, onClose, onSave, initialData, mode }) {
  const [form, setForm]     = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const firstRef            = useRef(null)
  const backdropRef         = useRef(null)

  useEffect(() => {
    if (!open) return
    setErrors({})
    setSaving(false)
    if (mode === 'edit' && initialData) {
      setForm({
        name:          initialData.name,
        dosageAmount:  initialData.dosageAmount,
        dosageUnit:    initialData.dosageUnit,
        dosageForm:    initialData.dosageForm,
        frequency:     initialData.frequency,
        time:          timeToInput(initialData.time),
        instruction:   initialData.instruction || '',
      })
    } else {
      setForm(EMPTY_FORM)
    }
    setTimeout(() => firstRef.current?.focus(), 60)
  }, [open, mode, initialData])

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

  async function submit(e) {
    e.preventDefault()
    const errs = validate(form)
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSaving(true)
    try {
      await onSave({
        id:            initialData?.id,
        name:          form.name.trim(),
        dosageAmount:  form.dosageAmount,
        dosageUnit:    form.dosageUnit,
        dosageForm:    form.dosageForm,
        dosage:        `${form.dosageAmount} ${form.dosageUnit} \u00b7 1 ${form.dosageForm}`,
        frequency:     form.frequency,
        time:          formatTime(form.time),
        instruction:   form.instruction.trim(),
        status:        initialData?.status || 'active',
      })
    } catch (err) {
      setErrors({ name: err.message || 'Could not save medicine. Please try again.' })
      setSaving(false)
    }
  }

  const isEdit = mode === 'edit'

  return (
    <div className="modal-backdrop" ref={backdropRef} onClick={(e) => { if (e.target === backdropRef.current) onClose() }} role="presentation">
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="med-form-title">
        <div className="modal-header-app">
          <div className="modal-header-left">
            <span className="modal-icon-wrap" aria-hidden="true"><IconPills /></span>
            <h2 className="modal-title" id="med-form-title">{isEdit ? 'Edit Medicine' : 'Add Medicine'}</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <IconX />
          </button>
        </div>

        <form className="modal-body-app" onSubmit={submit} noValidate>
          <div className="modal-field">
            <label className="form-label-app" htmlFor="mf-name">
              Medicine name <span className="field-required" aria-hidden="true">*</span>
            </label>
            <input id="mf-name" name="name" type="text" ref={firstRef}
              className={`form-control-app modal-input${errors.name ? ' input-error' : ''}`}
              placeholder="e.g. Metformin" value={form.name} onChange={change}
              autoComplete="off" aria-invalid={!!errors.name} />
            {errors.name && <p className="field-error" role="alert">{errors.name}</p>}
          </div>

          <div className="modal-field">
            <label className="form-label-app" htmlFor="mf-amount">
              Dosage <span className="field-required" aria-hidden="true">*</span>
            </label>
            <div className="dosage-row">
              <input id="mf-amount" name="dosageAmount" type="number" min="0" step="any"
                className={`form-control-app modal-input dosage-amount${errors.dosageAmount ? ' input-error' : ''}`}
                placeholder="e.g. 500" value={form.dosageAmount} onChange={change} aria-invalid={!!errors.dosageAmount} />
              <select name="dosageUnit" className="form-select-app modal-select dosage-unit"
                value={form.dosageUnit} onChange={change} aria-label="Unit">
                {UNIT_OPTIONS.map((u) => <option key={u}>{u}</option>)}
              </select>
              <select name="dosageForm" className="form-select-app modal-select dosage-form"
                value={form.dosageForm} onChange={change} aria-label="Form">
                {FORM_OPTIONS.map((f) => <option key={f}>{f}</option>)}
              </select>
            </div>
            {errors.dosageAmount && <p className="field-error" role="alert">{errors.dosageAmount}</p>}
          </div>

          <div className="row g-3">
            <div className="col-6">
              <div className="modal-field">
                <label className="form-label-app" htmlFor="mf-freq">Frequency</label>
                <select id="mf-freq" name="frequency" className="form-select-app modal-select"
                  value={form.frequency} onChange={change}>
                  {FREQ_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>
            </div>
            <div className="col-6">
              <div className="modal-field">
                <label className="form-label-app" htmlFor="mf-time">
                  Time <span className="field-required" aria-hidden="true">*</span>
                </label>
                <input id="mf-time" name="time" type="time"
                  className={`form-control-app modal-input${errors.time ? ' input-error' : ''}`}
                  value={form.time} onChange={change} aria-invalid={!!errors.time} />
                {errors.time && <p className="field-error" role="alert">{errors.time}</p>}
              </div>
            </div>
          </div>

          <div className="modal-field">
            <label className="form-label-app" htmlFor="mf-instr">Instructions</label>
            <input id="mf-instr" name="instruction" type="text"
              className="form-control-app modal-input"
              placeholder="e.g. With food, After meal"
              value={form.instruction} onChange={change} autoComplete="off" />
          </div>

          <div className="modal-footer-app">
            <button type="button" className="btn-app btn-app-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="btn-app btn-app-primary" disabled={saving} aria-busy={saving}>
              {saving
                ? <><span className="btn-spinner" aria-hidden="true" /> Saving&hellip;</>
                : <><IconPlus /> {isEdit ? 'Save changes' : 'Add medicine'}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────
function DeleteModal({ open, medicine, onClose, onConfirm }) {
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

  if (!open || !medicine) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={(e) => { if (e.target.classList.contains('modal-backdrop')) onClose() }}>
      <div className="modal-panel modal-panel--sm" role="dialog" aria-modal="true" aria-labelledby="del-title">
        <div className="modal-header-app">
          <div className="modal-header-left">
            <span className="modal-icon-wrap modal-icon-wrap--danger" aria-hidden="true"><IconX /></span>
            <h2 className="modal-title" id="del-title">Delete medicine?</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close"><IconX /></button>
        </div>
        <div className="modal-body-app">
          <p className="body-text mb-0">
            Remove <strong>{medicine.name}</strong> ({medicine.dosage}) from your schedule?
            This cannot be undone.
          </p>
          <div className="modal-footer-app mt-2">
            <button type="button" className="btn-app btn-app-secondary" onClick={onClose}>Cancel</button>
            <button type="button" className="btn-app btn-app-danger" onClick={onConfirm}>Delete medicine</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Medicine Row Card ────────────────────────────────────────────────────────
function MedicineRow({ med, onEdit, onDelete }) {
  const cfg = STATUS_CONFIG[med.status] || STATUS_CONFIG.active
  return (
    <div className="med-row mr-card">
      <div className="med-row-icon" aria-hidden="true"><IconPills /></div>

      <div className="med-row-info">
        <div className="med-row-top">
          <h3 className="med-row-name">{med.name}</h3>
          <span className={`med-cat-badge ${cfg.cls}`}>{cfg.label}</span>
        </div>
        <dl className="med-row-meta">
          <div className="med-row-meta-item">
            <dt>Dosage</dt><dd>{med.dosage}</dd>
          </div>
          <div className="med-row-meta-item">
            <dt>Time</dt><dd className="med-row-time">{med.time}</dd>
          </div>
          <div className="med-row-meta-item">
            <dt>Frequency</dt><dd>{FREQ_LABELS[med.frequency] || med.frequency}</dd>
          </div>
          {med.instruction && (
            <div className="med-row-meta-item">
              <dt>Instructions</dt><dd>{med.instruction}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="med-row-actions">
        <button
          type="button"
          className="btn-app btn-app-secondary btn-app-sm"
          onClick={() => onEdit(med)}
          aria-label={`Edit ${med.name}`}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn-app btn-app-danger btn-app-sm"
          onClick={() => onDelete(med)}
          aria-label={`Delete ${med.name}`}
        >
          Delete
        </button>
      </div>
    </div>
  )
}

// ─── Medicines Page ───────────────────────────────────────────────────────────
function Medicines() {
  const { catalogue, stats, addCatalogueItem, updateCatalogueItem, deleteCatalogueItem } = useApp()

  const [formOpen,   setFormOpen]   = useState(false)
  const [editTarget, setEditTarget] = useState(null)  // null = add mode
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [toast, setToast]           = useState({ visible: false, message: '' })

  function showToast(msg) { setToast({ visible: true, message: msg }) }
  function hideToast()    { setToast((t) => ({ ...t, visible: false })) }

  function openAdd()  { setEditTarget(null); setFormOpen(true) }
  function openEdit(med) { setEditTarget(med); setFormOpen(true) }
  function openDelete(med) { setDeleteTarget(med) }

  async function handleSave(data) {
    try {
      if (editTarget) {
        await updateCatalogueItem(data.id, data)
        showToast('\u2713 Medicine updated successfully')
      } else {
        await addCatalogueItem(data)
        showToast('\u2713 Medicine added successfully')
      }
      setFormOpen(false)
      setEditTarget(null)
    } catch (err) {
      throw err // bubble up to MedicineFormModal so it shows the error inline
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    try {
      await deleteCatalogueItem(deleteTarget.id)
      showToast('Medicine removed')
    } catch {
      showToast('Could not delete medicine. Please try again.')
    }
    setDeleteTarget(null)
  }

  const activeCount   = catalogue.filter((m) => m.status === 'active').length
  const todayTaken    = stats.taken
  const todayPending  = stats.pending

  return (
    <>
      <Toast message={toast.message} visible={toast.visible} onClose={hideToast} />

      <MedicineFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditTarget(null) }}
        onSave={handleSave}
        initialData={editTarget}
        mode={editTarget ? 'edit' : 'add'}
      />
      <DeleteModal
        open={!!deleteTarget}
        medicine={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      {/* ── Header ── */}
      <div className="hero-block mb-4">
        <div className="hero-text">
          <p className="label-text hero-kicker">Medication management</p>
          <h1 className="page-title">My Medicines</h1>
          <p className="body-text mb-0 mt-2">
            Manage your medications, schedules, and dosage instructions.
          </p>
        </div>
        <button
          type="button"
          className="btn-app btn-app-primary hero-add-btn"
          onClick={openAdd}
          aria-label="Add a new medicine"
        >
          <IconPlus /> Add medicine
        </button>
      </div>

      {/* ── Summary strip ── */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div className="mr-card meds-summary-card">
            <p className="label-text mb-1">Active medicines</p>
            <p className="meds-summary-value">{activeCount}</p>
            <p className="stat-hint mb-0">In your schedule</p>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="mr-card meds-summary-card">
            <p className="label-text mb-1">Taken today</p>
            <p className="meds-summary-value meds-summary--taken">{todayTaken}</p>
            <p className="stat-hint mb-0">Doses logged</p>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="mr-card meds-summary-card">
            <p className="label-text mb-1">Pending</p>
            <p className="meds-summary-value meds-summary--pending">{todayPending}</p>
            <p className="stat-hint mb-0">Needs action</p>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="mr-card meds-summary-card">
            <p className="label-text mb-1">Today&rsquo;s doses</p>
            <p className="meds-summary-value">{stats.total}</p>
            <p className="stat-hint mb-0">Scheduled</p>
          </div>
        </div>
      </div>

      {/* ── Medicine list ── */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="section-title">All medicines</h2>
        <span className="helper-text">{catalogue.length} medicine{catalogue.length !== 1 ? 's' : ''}</span>
      </div>

      {catalogue.length === 0 ? (
        <div className="mr-card empty-state">
          <div className="empty-icon"><IconPills /></div>
          <h2 className="section-title mb-2">No medicines yet</h2>
          <p className="body-text mb-3">Add your first medicine to get started.</p>
          <button type="button" className="btn-app btn-app-primary btn-app-sm" onClick={openAdd}>
            <IconPlus /> Add medicine
          </button>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {catalogue.map((med) => (
            <MedicineRow key={med.id} med={med} onEdit={openEdit} onDelete={openDelete} />
          ))}
        </div>
      )}
    </>
  )
}

export default Medicines
