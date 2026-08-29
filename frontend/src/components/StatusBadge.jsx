/**
 * Status badge with dot indicator and label.
 * Statuses: taken | upcoming | pending | missed
 */
const config = {
  taken:    { label: 'Taken',    cls: 'status-taken' },
  upcoming: { label: 'Upcoming', cls: 'status-upcoming' },
  pending:  { label: 'Due now',  cls: 'status-pending' },
  missed:   { label: 'Missed',   cls: 'status-missed' },
}

function StatusBadge({ status }) {
  const { label, cls } = config[status] ?? config.upcoming

  return (
    <span className={`status-badge ${cls}`}>
      <span className="status-dot" aria-hidden="true" />
      {label}
    </span>
  )
}

export default StatusBadge
