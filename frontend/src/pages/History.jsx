import { useMemo } from 'react'
import { useApp } from '../context/AppContext'
import { IconCheck, IconClock, IconHistory } from '../components/icons'
import { mockWeeklyStats } from '../data/mockDashboard'

// ── Status config ──────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  taken:   { label: 'Taken',   cls: 'hist-badge--taken',   icon: <IconCheck /> },
  missed:  { label: 'Missed',  cls: 'hist-badge--missed',  icon: <IconClock /> },
  skipped: { label: 'Skipped', cls: 'hist-badge--skipped', icon: <IconClock /> },
}

// ── Group history entries by dateLabel ────────────────────────────────────────
function groupByDate(entries) {
  const map = new Map()
  for (const entry of entries) {
    const key = entry.dateLabel || entry.date
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(entry)
  }
  return Array.from(map.entries()) // [ [dateLabel, entries[]], ... ]
}

function HistoryEntry({ entry }) {
  const cfg = STATUS_CONFIG[entry.status] || STATUS_CONFIG.missed

  return (
    <div className={`hist-entry hist-entry--${entry.status}`}>
      <div className="hist-entry-left">
        <span className={`hist-status-dot hist-dot--${entry.status}`} aria-hidden="true" />
        <div className="hist-entry-info">
          <p className="hist-med-name">{entry.medicineName}</p>
          <p className="hist-med-meta">
            <span>{entry.dosage}</span>
            <span className="hist-dot-sep" aria-hidden="true">&middot;</span>
            <span>Scheduled {entry.scheduledTime}</span>
            {entry.takenTime && (
              <>
                <span className="hist-dot-sep" aria-hidden="true">&middot;</span>
                <span className="hist-taken-time">Taken {entry.takenTime}</span>
              </>
            )}
          </p>
        </div>
      </div>
      <span className={`hist-badge ${cfg.cls}`} aria-label={`Status: ${cfg.label}`}>
        <span className="hist-badge-icon" aria-hidden="true">{cfg.icon}</span>
        {cfg.label}
      </span>
    </div>
  )
}

function History() {
  const { history } = useApp()

  const grouped = useMemo(() => groupByDate(history), [history])

  const totalTaken  = history.filter((e) => e.status === 'taken').length
  const totalMissed = history.filter((e) => e.status !== 'taken').length
  const totalAll    = history.length

  return (
    <div className="hist-page">
      {/* ── Page header ─────────────────────────────────────────────── */}
      <div className="hero-block mb-4">
        <div>
          <p className="label-text hero-kicker">Medication history</p>
          <h1 className="page-title">History</h1>
          <p className="body-text mb-0 mt-2">
            A log of all your recorded and missed doses.
          </p>
        </div>
      </div>

      {/* ── Summary row ─────────────────────────────────────────────── */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div className="mr-card hist-stat-card">
            <p className="label-text mb-1">This week</p>
            <p className="hist-stat-value">{mockWeeklyStats.percentage}%</p>
            <p className="stat-hint mb-0">Adherence rate</p>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="mr-card hist-stat-card">
            <p className="label-text mb-1">Taken</p>
            <p className="hist-stat-value hist-stat--taken">{totalTaken}</p>
            <p className="stat-hint mb-0">Doses on time</p>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="mr-card hist-stat-card">
            <p className="label-text mb-1">Missed</p>
            <p className="hist-stat-value hist-stat--missed">{totalMissed}</p>
            <p className="stat-hint mb-0">Doses missed</p>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="mr-card hist-stat-card">
            <p className="label-text mb-1">Streak</p>
            <p className="hist-stat-value">{mockWeeklyStats.streak}</p>
            <p className="stat-hint mb-0">Days in a row</p>
          </div>
        </div>
      </div>

      {/* ── Timeline ────────────────────────────────────────────────── */}
      {totalAll === 0 ? (
        <div className="mr-card empty-state">
          <div className="empty-icon">
            <IconHistory />
          </div>
          <h2 className="section-title mb-2">No history yet</h2>
          <p className="body-text mb-0">
            Once you start marking doses, your history will appear here.
          </p>
        </div>
      ) : (
        <div className="hist-timeline">
          {grouped.map(([dateLabel, entries]) => (
            <section key={dateLabel} className="hist-group" aria-label={dateLabel}>
              <h2 className="hist-date-heading">
                <span className="hist-date-label">{dateLabel}</span>
                <span className="hist-date-count">
                  {entries.filter((e) => e.status === 'taken').length}/{entries.length} taken
                </span>
              </h2>
              <div className="mr-card hist-group-card">
                {entries.map((entry, i) => (
                  <div key={entry.id}>
                    <HistoryEntry entry={entry} />
                    {i < entries.length - 1 && (
                      <div className="hist-divider" aria-hidden="true" />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

export default History
