import { useEffect, useRef, useState } from 'react'
import { IconPlus, IconX } from './icons'

// ─── Form field defaults ──────────────────────────────────────────────────────
const EMPTY_FORM = {
  name: '',
  dosageAmount: '',
  dosageUnit: 'mg',
  dosageForm: 'tablet',
  frequency: 'once-daily',
  time: '',
  instruction: '',
}

const UNIT_OPTIONS   = ['mg', 'mcg', 'g', 'ml', 'IU', '%']
const FORM_OPTIONS   = ['tablet', 'capsule', 'liquid', 'injection', 'patch', 'drops', 'inhaler']
const FREQ_OPTIONS   = [
  { value: 'once-daily',   label: 'Once daily' },
  { value: 'twice-daily',  label: 'Twice daily' },
  { value: 'three-daily',  label: 'Three times a day' },
  { value: 'every-8h',     label: 'Every 8 hours' },
  { value: 'every-12h',    label: 'Every 12 hours' },
  { value: 'as-needed',    label: 'As needed' },
  { value: 'weekly',       label: 'Weekly' },
]

// ─── Validation ───────────────────────────────────────────────────────────────
function validate(form) {
  const errors = {}
  if (!form.name.trim())          errors.name = 'Medicine name is required.'
  if (!form.dosageAmount.trim())  errors.dosageAmount = 'Dosage amount is required.'
  else if (isNaN(Number(form.dosageAmount)) || Number(form.dosageAmount) <= 0)
    errors.dosageAmount = 'Enter a valid positive number.'
  if (!form.time)                 errors.time = 'Time is required.'
  return errors
}

// ─── Component ────────────────────────────────────────────────────────────────
/**
 * AddMedicineModal
 *
 * Props:
 *   open        — boolean; controls visibility
 *   onClose     — callback: user cancels or closes the modal
 *   onSave      — callback(medicineData): called with the clean medicine object
 *                 Future: replace the body of this callback with an API call
 *
 * The component owns only its own form state.
 * All persistence logic stays outside in the parent (Dashboard).
 */
function AddMedicineModal({ open, onClose, onSave }) {
  const [form, setForm]     = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const firstFieldRef       = useRef(null)
  const backdropRef         = useRef(null)

  // Focus first field when modal opens; reset form when it closes
  useEffect(() => {
    if (open) {
      setForm(EMPTY_FORM)
      setErrors({})
      setSaving(false)
      // Defer so the DOM is painted before we focus
      setTimeout(() => firstFieldRef.current?.focus(), 50)
    }
  }, [open])

  // Trap focus and close on Escape
  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Prevent body scroll while modal is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  // ── Handlers ────────────────────────────────────────────────────────────
  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    // Clear individual field error on change
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  function handleBackdropClick(e) {
    if (e.target === backdropRef.current) onClose()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const fieldErrors = validate(form)
    if (Object.keys(fieldErrors).length) {
      setErrors(fieldErrors)
      return
    }

    setSaving(true)

    // ── Build a clean medicine object ──────────────────────────────────────
    // This shape matches initialMedicines in mockDashboard.js.
    // When real API is added: replace the mock delay below with an axios call,
    //   e.g.  await axios.post('/api/medicines', medicineData)
    // then call onSave(savedRecord) with the server response.
    const medicineData = {
      id: `m-${Date.now()}`,
      name: form.name.trim(),
      dosage: `${form.dosageAmount} ${form.dosageUnit} · 1 ${form.dosageForm}`,
      time: formatTime(form.time),
      instruction: form.instruction.trim() || '',
      status: 'upcoming',
      frequency: form.frequency,
    }

    // Mock async save — replace this block with the real API call later
    await new Promise((resolve) => setTimeout(resolve, 400))

    setSaving(false)
    onSave(medicineData)
  }

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div
      className="modal-backdrop"
      ref={backdropRef}
      onClick={handleBackdropClick}
      role="presentation"
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        {/* Header */}
        <div className="modal-header-app">
          <div className="modal-header-left">
            <span className="modal-icon-wrap" aria-hidden="true">
              <IconPlus />
            </span>
            <h2 className="modal-title" id="modal-title">Add Medicine</h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close Add Medicine dialog"
          >
            <IconX />
          </button>
        </div>

        {/* Form */}
        <form className="modal-body-app" onSubmit={handleSubmit} noValidate>

          {/* Medicine name */}
          <div className="modal-field">
            <label className="form-label-app" htmlFor="med-name">
              Medicine name <span className="field-required" aria-hidden="true">*</span>
            </label>
            <input
              id="med-name"
              name="name"
              type="text"
              className={`form-control-app modal-input${errors.name ? ' input-error' : ''}`}
              placeholder="e.g. Metformin"
              value={form.name}
              onChange={handleChange}
              ref={firstFieldRef}
              autoComplete="off"
              aria-describedby={errors.name ? 'err-name' : undefined}
              aria-invalid={!!errors.name}
            />
            {errors.name && <p className="field-error" id="err-name" role="alert">{errors.name}</p>}
          </div>

          {/* Dosage row: amount + unit + form */}
          <div className="modal-field">
            <label className="form-label-app" htmlFor="med-dosage-amount">
              Dosage <span className="field-required" aria-hidden="true">*</span>
            </label>
            <div className="dosage-row">
              <input
                id="med-dosage-amount"
                name="dosageAmount"
                type="number"
                min="0"
                step="any"
                className={`form-control-app modal-input dosage-amount${errors.dosageAmount ? ' input-error' : ''}`}
                placeholder="e.g. 500"
                value={form.dosageAmount}
                onChange={handleChange}
                aria-describedby={errors.dosageAmount ? 'err-dosage' : undefined}
                aria-invalid={!!errors.dosageAmount}
              />
              <select
                name="dosageUnit"
                className="form-select-app modal-select dosage-unit"
                value={form.dosageUnit}
                onChange={handleChange}
                aria-label="Dosage unit"
              >
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
              <select
                name="dosageForm"
                className="form-select-app modal-select dosage-form"
                value={form.dosageForm}
                onChange={handleChange}
                aria-label="Dose form"
              >
                {FORM_OPTIONS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            {errors.dosageAmount && (
              <p className="field-error" id="err-dosage" role="alert">{errors.dosageAmount}</p>
            )}
          </div>

          {/* Frequency */}
          <div className="modal-field">
            <label className="form-label-app" htmlFor="med-frequency">Frequency</label>
            <select
              id="med-frequency"
              name="frequency"
              className="form-select-app modal-select"
              value={form.frequency}
              onChange={handleChange}
            >
              {FREQ_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
          </div>

          {/* Time */}
          <div className="modal-field">
            <label className="form-label-app" htmlFor="med-time">
              Time <span className="field-required" aria-hidden="true">*</span>
            </label>
            <input
              id="med-time"
              name="time"
              type="time"
              className={`form-control-app modal-input${errors.time ? ' input-error' : ''}`}
              value={form.time}
              onChange={handleChange}
              aria-describedby={errors.time ? 'err-time' : undefined}
              aria-invalid={!!errors.time}
            />
            {errors.time && <p className="field-error" id="err-time" role="alert">{errors.time}</p>}
          </div>

          {/* Instructions */}
          <div className="modal-field">
            <label className="form-label-app" htmlFor="med-instruction">Instructions</label>
            <input
              id="med-instruction"
              name="instruction"
              type="text"
              className="form-control-app modal-input"
              placeholder="e.g. With food, After meal, With water"
              value={form.instruction}
              onChange={handleChange}
              autoComplete="off"
            />
          </div>

          {/* Footer actions */}
          <div className="modal-footer-app">
            <button
              type="button"
              className="btn-app btn-app-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-app btn-app-primary"
              disabled={saving}
              aria-busy={saving}
            >
              {saving ? (
                <>
                  <span className="btn-spinner" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                <>
                  <IconPlus />
                  Save medicine
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Convert "14:00" → "2:00 PM" */
function formatTime(timeStr) {
  if (!timeStr) return ''
  const [h, m] = timeStr.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour   = h % 12 || 12
  return `${hour}:${String(m).padStart(2, '0')} ${period}`
}

export default AddMedicineModal
