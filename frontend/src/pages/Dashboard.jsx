import { useCallback, useEffect, useRef, useState } from 'react'
import StatCard from '../components/StatCard'
import MedicineCard from '../components/MedicineCard'
import UrgentAlert from '../components/UrgentAlert'
import Toast from '../components/Toast'
import AddMedicineModal from '../components/AddMedicineModal'
import VoiceAssistant from '../components/VoiceAssistant'
import {
  IconCalendar,
  IconCheck,
  IconClock,
  IconPlus,
  IconTrend,
} from '../components/icons'
import { useApp } from '../context/AppContext'

// ─── Greeting ────────────────────────────────────────────────────────────────
function greetingForHour(hour) {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

// ─── Stat card detail popover ────────────────────────────────────────────────
const STATUS_ICONS = { taken: '✓', pending: '⚠', missed: '🔴', upcoming: '○' }

function StatPopover({ type, medicines, stats, onClose }) {
  const ref = useRef(null)

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    function onClick(e) { if (ref.current && !ref.current.contains(e.target)) onClose() }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [onClose])

  const items = {
    taken: {
      heading: `${stats.taken} / ${stats.total} completed`,
      list: medicines.filter((m) => m.status === 'taken'),
    },
    pending: {
      heading: `${stats.pending} need${stats.pending === 1 ? 's' : ''} attention`,
      list: medicines.filter((m) => m.status === 'pending' || m.status === 'missed'),
    },
    adherence: {
      heading: `${stats.adherence}% today`,
      list: [],
      extra: (
        <div className="stat-pop-extra">
          <div className="stat-pop-row"><span>Target</span><strong>80%</strong></div>
          <div className="stat-pop-row"><span>This week</span><strong>86%</strong></div>
          <div className="stat-pop-row"><span>Taken</span>
            <strong style={{ color: 'var(--color-taken)' }}>{stats.taken}</strong></div>
          <div className="stat-pop-row"><span>Pending</span>
            <strong style={{ color: 'var(--color-pending)' }}>{stats.pending}</strong></div>
        </div>
      ),
    },
    total: {
      heading: `${stats.total} scheduled today`,
      list: medicines,
    },
  }

  const data = items[type]
  if (!data) return null

  return (
    <div className="stat-popover" ref={ref} role="dialog" aria-label={`${type} detail`}>
      <p className="stat-pop-heading">{data.heading}</p>
      {data.extra}
      {data.list.length > 0 && (
        <ul className="stat-pop-list">
          {data.list.map((m) => (
            <li key={m.id} className="stat-pop-item">
              <span className={`stat-pop-icon stat-pop-icon--${m.status}`} aria-hidden="true">
                {STATUS_ICONS[m.status] || '○'}
              </span>
              <span className="stat-pop-name">{m.name}</span>
              <span className="stat-pop-time">{m.time}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// Wrapper that makes a StatCard clickable and shows popover
function ClickableStatCard({ popoverType, medicines, stats, children, ...cardProps }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="stat-card-wrap">
      <button
        type="button"
        className="stat-card-btn"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`View ${popoverType} details`}
      >
        <StatCard {...cardProps} />
      </button>
      {open && (
        <StatPopover
          type={popoverType}
          medicines={medicines}
          stats={stats}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}

// ─── Today's timeline ─────────────────────────────────────────────────────────
const TIMELINE_STATUS = {
  taken:    { icon: '✓', cls: 'tl-dot--taken',    label: 'Taken' },
  pending:  { icon: '⚠', cls: 'tl-dot--pending',  label: 'Due now' },
  missed:   { icon: '✗', cls: 'tl-dot--missed',   label: 'Missed' },
  upcoming: { icon: '○', cls: 'tl-dot--upcoming', label: 'Upcoming' },
}

function TodayTimeline({ medicines, onMarkTaken, highlightId }) {
  // Sort by time for display
  const sorted = [...medicines].sort((a, b) => {
    const toMins = (t) => {
      const m = t.match(/(\d+):(\d+)\s*(AM|PM)/i)
      if (!m) return 0
      let h = parseInt(m[1], 10)
      const min = parseInt(m[2], 10)
      if (m[3].toUpperCase() === 'PM' && h !== 12) h += 12
      if (m[3].toUpperCase() === 'AM' && h === 12) h = 0
      return h * 60 + min
    }
    return toMins(a.time) - toMins(b.time)
  })

  return (
    <div className="tl-container">
      {sorted.map((med) => {
        const cfg = TIMELINE_STATUS[med.status] || TIMELINE_STATUS.upcoming
        const isHighlighted = med.id === highlightId
        return (
          <div
            key={med.id}
            className={`tl-item${isHighlighted ? ' tl-item--highlight' : ''}`}
          >
            <div className="tl-time">{med.time}</div>
            <div className="tl-spine">
              <span className={`tl-dot ${cfg.cls}`} aria-hidden="true">{cfg.icon}</span>
            </div>
            <div className="tl-body">
              <p className="tl-med-name">{med.name}</p>
              <p className="tl-med-dose">{med.dosage}</p>
              <span className={`tl-status tl-status--${med.status}`}>{cfg.label}</span>
              {(med.status === 'pending' || med.status === 'upcoming') && (
                <button
                  type="button"
                  className="btn-app btn-app-primary btn-app-sm tl-action-btn"
                  onClick={() => onMarkTaken(med.id)}
                  aria-label={`Mark ${med.name} as taken`}
                >
                  <IconCheck /> Mark Taken
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard() {
  const {
    medicines,
    stats,
    profile,
    markTaken,
    markMissed,
    addMedicine,
    findMedicineByName,
    // Intent flags from Navbar / Sidebar
    addMedicineIntent,
    clearAddMedicine,
    openAssistantIntent,
    clearAssistant,
  } = useApp()

  const [snoozedIds, setSnoozedIds] = useState(new Set())
  const [toast,      setToast]      = useState({ visible: false, message: '' })
  const [modalOpen,  setModalOpen]  = useState(false)
  const [vaOpen,     setVaOpen]     = useState(false)
  const [highlightId, setHighlightId] = useState(null)

  const now        = new Date()
  const greeting   = greetingForHour(now.getHours())
  const userName   = profile?.fullName?.split(/\s+/)[0] || profile?.name || 'User'
  const todayLabel = now.toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'short',
  })

  const dueNow   = medicines.find((m) => m.status === 'pending' && !snoozedIds.has(m.id))
  const nextDose = medicines.find((m) => m.status === 'upcoming')

  // ── Consume intent flags from Navbar/Sidebar ──────────────────────────────
  useEffect(() => {
    if (addMedicineIntent) {
      setModalOpen(true)
      clearAddMedicine()
    }
  }, [addMedicineIntent, clearAddMedicine])

  useEffect(() => {
    if (openAssistantIntent) {
      setVaOpen(true)
      clearAssistant()
    }
  }, [openAssistantIntent, clearAssistant])

  // ── Toast ─────────────────────────────────────────────────────────────────
  const showToast = useCallback((msg) => setToast({ visible: true, message: msg }), [])
  const hideToast = useCallback(() => setToast((t) => ({ ...t, visible: false })), [])

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleMarkTaken = useCallback((id) => {
    markTaken(id)
    showToast('\u2713 Dose recorded')
    // Briefly highlight the timeline item
    setHighlightId(id)
    setTimeout(() => setHighlightId(null), 2200)
  }, [markTaken, showToast])

  const handleMarkMissed = useCallback((id) => {
    markMissed(id)
    showToast('Dose marked as missed')
  }, [markMissed, showToast])

  const snooze = useCallback((id) => {
    setSnoozedIds((prev) => new Set([...prev, id]))
    showToast('\u2713 Reminder scheduled')
  }, [showToast])

  const handleAddMedicine = useCallback(async (medicineData) => {
    await addMedicine(medicineData)
    setModalOpen(false)
    showToast('\u2713 Medicine added successfully')
  }, [addMedicine, showToast])

  // ── Progress label ────────────────────────────────────────────────────────
  const progressLabel =
    stats.taken === stats.total
      ? 'All doses for today are complete.'
      : stats.pending === 0
      ? 'Looking good \u2014 only upcoming doses remain.'
      : `${stats.pending} dose${stats.pending > 1 ? 's' : ''} still need${
          stats.pending === 1 ? 's' : ''} attention.`

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <Toast message={toast.message} visible={toast.visible} onClose={hideToast} />

      <AddMedicineModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleAddMedicine}
      />

      {/* VoiceAssistant: externalOpen lets Navbar/Sidebar trigger it */}
      <VoiceAssistant
        externalOpen={vaOpen}
        onExternalOpenConsumed={() => setVaOpen(false)}
        onMarkTaken={handleMarkTaken}
        onMarkMissed={handleMarkMissed}
        findMedicineByName={findMedicineByName}
        showToast={showToast}
      />

      {/* ── Hero ── */}
      <div className="hero-block">
        <div className="hero-text">
          <p className="label-text hero-kicker">Today \u00b7 {todayLabel}</p>
          <h1 className="page-title dashboard-greeting">{greeting}, {userName}</h1>
          <p className="body-text dashboard-subtitle">
            {stats.pending > 0
              ? 'Stay on schedule \u2014 pending doses need a quick action.'
              : "All of today\u2019s remaining doses are either done or still upcoming."}
          </p>
        </div>
        <button
          type="button"
          className="btn-app btn-app-primary hero-add-btn"
          onClick={() => setModalOpen(true)}
          aria-label="Add a new medicine"
        >
          <IconPlus /> Add medicine
        </button>
      </div>

      {/* ── Urgent alert ── */}
      {dueNow && (
        <UrgentAlert
          medicine={dueNow}
          onMarkTaken={handleMarkTaken}
          onSnooze={snooze}
        />
      )}

      {/* ── Summary stat cards (clickable) ── */}
      <section className="mb-4" aria-label="Daily summary">
        <div className="row g-3">
          <div className="col-6 col-xl-3">
            <ClickableStatCard
              popoverType="total" medicines={medicines} stats={stats}
              label="Today\u2019s medicines" value={stats.total}
              hint="Scheduled doses" icon={<IconCalendar />} iconClass="stat-icon-teal"
            />
          </div>
          <div className="col-6 col-xl-3">
            <ClickableStatCard
              popoverType="taken" medicines={medicines} stats={stats}
              label="Taken" value={stats.taken}
              hint={`${stats.taken} of ${stats.total} completed`}
              icon={<IconCheck />} iconClass="stat-icon-green"
              total={stats.total} accent="green"
            />
          </div>
          <div className="col-6 col-xl-3">
            <ClickableStatCard
              popoverType="pending" medicines={medicines} stats={stats}
              label="Pending" value={stats.pending}
              hint={stats.pending > 0 ? 'Needs action' : 'All clear'}
              icon={<IconClock />} iconClass="stat-icon-amber"
              total={stats.total} accent="amber"
            />
          </div>
          <div className="col-6 col-xl-3">
            <ClickableStatCard
              popoverType="adherence" medicines={medicines} stats={stats}
              label="Adherence" value={`${stats.adherence}%`}
              hint="Today so far" icon={<IconTrend />} iconClass="stat-icon-navy"
            />
          </div>
        </div>
      </section>

      {/* ── Medicine list + progress + timeline ── */}
      <div className="row g-4">
        {/* Medicine cards column */}
        <div className="col-lg-8">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="section-title">Today\u2019s medication</h2>
            <span className="helper-text">{medicines.length} doses</span>
          </div>

          {medicines.length === 0 ? (
            <div className="mr-card empty-state">
              <p className="body-text mb-3">No medicines scheduled yet.</p>
              <button type="button" className="btn-app btn-app-primary btn-app-sm"
                onClick={() => setModalOpen(true)}>
                <IconPlus /> Add your first medicine
              </button>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {medicines.map((medicine) => (
                <MedicineCard
                  key={medicine.id}
                  medicine={medicine}
                  onMarkTaken={handleMarkTaken}
                  onLogLate={handleMarkMissed}
                />
              ))}
            </div>
          )}
        </div>

        {/* Progress + timeline column */}
        <div className="col-lg-4">
          {/* Progress panel */}
          <h2 className="section-title mb-3">Today\u2019s progress</h2>
          <aside className="mr-card progress-panel" aria-label="Today's progress summary">
            <div className="progress-header">
              <div>
                <p className="label-text mb-1">Completed</p>
                <p className="progress-fraction"
                  aria-label={`${stats.taken} of ${stats.total} doses taken`}>
                  <span className="progress-taken">{stats.taken}</span>
                  <span className="progress-divider">/</span>
                  <span className="progress-total">{stats.total}</span>
                </p>
              </div>
              <div className={`progress-pct-badge progress-pct--${
                stats.adherence >= 80 ? 'good'
                : stats.adherence >= 50 ? 'mid' : 'low'
              }`}>
                {stats.adherence}%
              </div>
            </div>

            <div className="progress-track" role="progressbar"
              aria-valuemin={0} aria-valuemax={100} aria-valuenow={stats.adherence}
              aria-label="Today's dose completion">
              <div className="progress-fill" style={{ width: `${stats.adherence}%` }} />
            </div>

            <p className="progress-status-text">{progressLabel}</p>

            <div className="progress-legend">
              <div className="progress-row">
                <span>Next dose</span>
                <strong>{nextDose ? `${nextDose.name} \u00b7 ${nextDose.time}` : 'None remaining'}</strong>
              </div>
              <div className="progress-row"><span>This week</span><strong>86% on time</strong></div>
              <div className="progress-row"><span>Caregiver view</span><strong>Ready to share</strong></div>
            </div>
          </aside>

          {/* Today's timeline */}
          {medicines.length > 0 && (
            <div className="mt-4">
              <h2 className="section-title mb-3">Today\u2019s timeline</h2>
              <div className="mr-card tl-card">
                <TodayTimeline
                  medicines={medicines}
                  onMarkTaken={handleMarkTaken}
                  highlightId={highlightId}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default Dashboard
