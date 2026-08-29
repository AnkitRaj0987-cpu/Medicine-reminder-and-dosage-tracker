/**
 * Summary stat card.
 * Props:
 *   label     — short category label (e.g. "Taken")
 *   value     — primary value to display (number or string)
 *   hint      — secondary context line
 *   icon      — JSX icon element
 *   iconClass — CSS modifier class for icon background/colour
 *   total     — optional total; when provided renders a mini progress bar
 *   accent    — optional CSS var fragment for the value colour (e.g. "taken")
 */
function StatCard({ label, value, hint, icon, iconClass, total, accent }) {
  const numericValue = typeof value === 'number' ? value : null
  const showBar = total != null && numericValue != null && total > 0
  const pct = showBar ? Math.round((numericValue / total) * 100) : 0

  return (
    <article className={`mr-card stat-card${accent ? ` stat-card--${accent}` : ''}`}>
      <div className="stat-card-top">
        <span className="label-text">{label}</span>
        <span className={`stat-icon ${iconClass}`} aria-hidden="true">
          {icon}
        </span>
      </div>

      <div className="stat-value">{value}</div>

      {showBar && (
        <div
          className="stat-bar-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label={`${label}: ${numericValue} of ${total}`}
        >
          <div className={`stat-bar-fill stat-bar--${accent ?? 'teal'}`} style={{ width: `${pct}%` }} />
        </div>
      )}

      {hint ? <p className="stat-hint mb-0">{hint}</p> : null}
    </article>
  )
}

export default StatCard
