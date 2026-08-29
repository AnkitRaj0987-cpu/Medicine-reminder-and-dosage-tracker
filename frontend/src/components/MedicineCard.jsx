import StatusBadge from './StatusBadge'
import { IconCheck, IconClock, IconPills } from './icons'

/**
 * Medicine card with clearly separated information, status, and action zones.
 * Props:
 *   medicine     — medicine object
 *   onMarkTaken  — callback(id)
 *   onLogLate    — callback(id)
 */
function MedicineCard({ medicine, onMarkTaken, onLogLate }) {
  const { id, name, dosage, time, instruction, status } = medicine

  // Split dosage into amount + form for better display (e.g. "500 mg" · "1 tablet")
  const dosageParts = dosage.split('·').map((s) => s.trim())

  return (
    <article className="mr-card medicine-card" data-status={status}>
      {/* ── Left accent icon ── */}
      <div className="med-icon" aria-hidden="true">
        <IconPills />
      </div>

      {/* ── Medicine information ── */}
      <div className="med-info">
        <h3 className="card-title med-name">{name}</h3>
        <dl className="med-meta">
          <div className="med-meta-row">
            <dt className="med-meta-label">Dosage</dt>
            <dd className="med-meta-value">
              {dosageParts.map((part, i) => (
                <span key={i}>
                  {i > 0 && <span className="med-meta-sep" aria-hidden="true">·</span>}
                  {part}
                </span>
              ))}
            </dd>
          </div>
          <div className="med-meta-row">
            <dt className="med-meta-label">Time</dt>
            <dd className="med-meta-value med-time">{time}</dd>
          </div>
          {instruction ? (
            <div className="med-meta-row">
              <dt className="med-meta-label">Instruction</dt>
              <dd className="med-meta-value">{instruction}</dd>
            </div>
          ) : null}
        </dl>
      </div>

      {/* ── Status + Action ── */}
      <div className="med-actions">
        {/* Status indicator */}
        <div className="med-status-zone">
          <StatusBadge status={status} />
        </div>

        {/* Action zone — visually distinct from status */}
        <div className="med-action-zone">
          {status === 'taken' && (
            <button
              type="button"
              className="btn-app btn-app-taken btn-app-sm"
              disabled
              aria-label={`${name} already taken`}
            >
              <IconCheck />
              Taken
            </button>
          )}

          {(status === 'pending' || status === 'upcoming') && (
            <button
              type="button"
              className="btn-app btn-app-primary btn-app-sm"
              onClick={() => onMarkTaken(id)}
              aria-label={`Mark ${name} as taken`}
            >
              <IconCheck />
              Mark as Taken
            </button>
          )}

          {status === 'missed' && (
            <button
              type="button"
              className="btn-app btn-app-danger btn-app-sm"
              onClick={() => onLogLate(id)}
              aria-label={`Log late dose for ${name}`}
            >
              <IconClock />
              Log late dose
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export default MedicineCard
