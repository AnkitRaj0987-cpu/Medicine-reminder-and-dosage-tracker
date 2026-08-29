import { IconClock, IconCheck } from './icons'

/**
 * Urgent medication alert shown when a dose is due now.
 * Props:
 *   medicine    — medicine object { name, dosage, time }
 *   onMarkTaken — callback(id) to mark the dose as taken
 *   onSnooze    — callback(id) to snooze the reminder
 */
function UrgentAlert({ medicine, onMarkTaken, onSnooze }) {
  if (!medicine) return null

  const dose = medicine.dosage.split('·')[0].trim()

  return (
    <div className="urgent-alert mb-4" role="alert" aria-label="Urgent medication reminder">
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
            Take this dose and tap <strong>Mark as Taken</strong> to log it.
          </p>
        </div>
        <span className="urgent-alert-badge" aria-hidden="true">Due now</span>
      </div>

      <div className="urgent-alert-actions">
        <button
          type="button"
          className="btn-app btn-app-primary urgent-btn-take"
          onClick={() => onMarkTaken(medicine.id)}
        >
          <IconCheck />
          Mark as Taken
        </button>
        <button
          type="button"
          className="btn-app btn-app-ghost urgent-btn-snooze"
          onClick={() => onSnooze(medicine.id)}
        >
          Remind me later
        </button>
      </div>
    </div>
  )
}

export default UrgentAlert
