import { useRef, useState } from 'react'
import { IconCheck, IconChevronDown, IconClock } from './icons'

const SNOOZE_OPTIONS = [
  { label: '10 minutes',  value: 10 },
  { label: '30 minutes',  value: 30 },
  { label: '1 hour',      value: 60 },
]

/**
 * Urgent medication alert — shown when a dose is due now.
 * Props:
 *   medicine    { id, name, dosage, time }
 *   onMarkTaken callback(id)
 *   onSnooze    callback(id)  — called after user picks a snooze duration
 */
function UrgentAlert({ medicine, onMarkTaken, onSnooze }) {
  const [snoozeOpen,     setSnoozeOpen]     = useState(false)
  const [snoozedLabel,   setSnoozedLabel]   = useState(null)
  const dropdownRef = useRef(null)

  if (!medicine) return null

  const dose = medicine.dosage.split('·')[0].trim()

  function handleSnooze(option) {
    setSnoozeOpen(false)
    setSnoozedLabel(option.label)
    // Show "scheduled" toast via parent after a beat
    setTimeout(() => onSnooze(medicine.id), 200)
  }

  return (
    <div className="urgent-alert mb-4" role="alert" aria-label="Urgent medication reminder">
      {/* ── Body ── */}
      <div className="urgent-alert-body">
        <span className="urgent-alert-icon" aria-hidden="true">
          <IconClock />
        </span>
        <div className="urgent-alert-content">
          <p className="urgent-alert-title">
            {medicine.name}&nbsp;
            <span className="urgent-alert-dose">{dose}</span>
            &nbsp;is due now
          </p>
          <p className="urgent-alert-sub">
            {snoozedLabel
              ? <span className="urgent-snoozed-note">&#x2713; Reminder scheduled in {snoozedLabel}</span>
              : <>Take this dose and tap <strong>Mark as Taken</strong> to log it.</>
            }
          </p>
        </div>
        <span className="urgent-alert-badge" aria-hidden="true">Due now</span>
      </div>

      {/* ── Actions ── */}
      <div className="urgent-alert-actions">
        <button
          type="button"
          className="btn-app btn-app-primary urgent-btn-take"
          onClick={() => onMarkTaken(medicine.id)}
        >
          <IconCheck />
          Mark as Taken
        </button>

        {/* Snooze split button */}
        <div className="snooze-split" ref={dropdownRef}>
          <button
            type="button"
            className="btn-app btn-app-ghost urgent-btn-snooze"
            onClick={() => setSnoozeOpen((v) => !v)}
            aria-expanded={snoozeOpen}
            aria-haspopup="listbox"
          >
            Remind me later
            <IconChevronDown />
          </button>

          {snoozeOpen && (
            <>
              <div
                className="snooze-backdrop"
                onClick={() => setSnoozeOpen(false)}
                aria-hidden="true"
              />
              <ul className="snooze-dropdown" role="listbox" aria-label="Snooze duration">
                {SNOOZE_OPTIONS.map((opt) => (
                  <li key={opt.value}>
                    <button
                      type="button"
                      className="snooze-option"
                      role="option"
                      onClick={() => handleSnooze(opt)}
                    >
                      {opt.label}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default UrgentAlert
