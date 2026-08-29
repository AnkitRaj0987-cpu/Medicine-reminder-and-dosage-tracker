import { useCallback, useState } from 'react'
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
import { mockUser } from '../data/mockDashboard'
import { useApp } from '../context/AppContext'

function greetingForHour(hour) {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function Dashboard() {
  // ── Shared application state ─────────────────────────────────────────────
  const {
    medicines,
    stats,
    markTaken,
    markMissed,
    addMedicine,
    findMedicineByName,
  } = useApp()

  const [snoozedIds, setSnoozedIds] = useState(new Set())
  const [toast, setToast]           = useState({ visible: false, message: '' })
  const [modalOpen, setModalOpen]   = useState(false)

  const now        = new Date()
  const greeting   = greetingForHour(now.getHours())
  const todayLabel = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day:     'numeric',
    month:   'short',
  })

  // First pending medicine not yet snoozed
  const dueNow = medicines.find(
    (m) => m.status === 'pending' && !snoozedIds.has(m.id),
  )

  // Next upcoming dose for progress panel
  const nextDose = medicines.find((m) => m.status === 'upcoming')

  // ── Toast ────────────────────────────────────────────────────────────────
  const showToast = useCallback((message) => {
    setToast({ visible: true, message })
  }, [])

  const hideToast = useCallback(() => {
    setToast((t) => ({ ...t, visible: false }))
  }, [])

  // ── Actions ──────────────────────────────────────────────────────────────
  const handleMarkTaken = useCallback(
    (id) => {
      markTaken(id)
      showToast('\u2713 Dose recorded')
    },
    [markTaken, showToast],
  )

  const handleMarkMissed = useCallback(
    (id) => {
      markMissed(id)
      showToast('Dose marked as missed')
    },
    [markMissed, showToast],
  )

  const snooze = useCallback((id) => {
    setSnoozedIds((prev) => new Set([...prev, id]))
  }, [])

  const handleAddMedicine = useCallback(
    (medicineData) => {
      addMedicine(medicineData)
      setModalOpen(false)
      showToast('\u2713 Medicine added successfully')
    },
    [addMedicine, showToast],
  )

  // ── Progress label ───────────────────────────────────────────────────────
  const progressLabel =
    stats.taken === stats.total
      ? 'All doses for today are complete.'
      : stats.pending === 0
      ? 'Looking good \u2014 only upcoming doses remain.'
      : `${stats.pending} dose${stats.pending > 1 ? 's' : ''} still need${
          stats.pending === 1 ? 's' : ''
        } attention.`

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── Toast ─────────────────────────────────────────────────────── */}
      <Toast
        message={toast.message}
        visible={toast.visible}
        onClose={hideToast}
      />

      {/* ── Add Medicine modal ─────────────────────────────────────────── */}
      <AddMedicineModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleAddMedicine}
      />

      {/* ── Voice Assistant ────────────────────────────────────────────── */}
      {/* Passes shared-state callbacks so voice commands update real data */}
      <VoiceAssistant
        onMarkTaken={handleMarkTaken}
        onMarkMissed={handleMarkMissed}
        findMedicineByName={findMedicineByName}
        showToast={showToast}
      />

      {/* ── Hero block ────────────────────────────────────────────────── */}
      <div className="hero-block">
        <div className="hero-text">
          <p className="label-text hero-kicker">Today \u00b7 {todayLabel}</p>
          <h1 className="page-title">
            {greeting}, {mockUser.name}
          </h1>
          <p className="body-text mb-0 mt-2">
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
          <IconPlus />
          Add medicine
        </button>
      </div>

      {/* ── Urgent alert ──────────────────────────────────────────────── */}
      {dueNow ? (
        <UrgentAlert
          medicine={dueNow}
          onMarkTaken={handleMarkTaken}
          onSnooze={snooze}
        />
      ) : null}

      {/* ── Summary stat cards ────────────────────────────────────────── */}
      <section className="mb-4" aria-label="Daily summary">
        <div className="row g-3">
          <div className="col-6 col-xl-3">
            <StatCard
              label="Today\u2019s medicines"
              value={stats.total}
              hint="Scheduled doses"
              icon={<IconCalendar />}
              iconClass="stat-icon-teal"
            />
          </div>
          <div className="col-6 col-xl-3">
            <StatCard
              label="Taken"
              value={stats.taken}
              hint={`${stats.taken} of ${stats.total} completed`}
              icon={<IconCheck />}
              iconClass="stat-icon-green"
              total={stats.total}
              accent="green"
            />
          </div>
          <div className="col-6 col-xl-3">
            <StatCard
              label="Pending"
              value={stats.pending}
              hint={stats.pending > 0 ? 'Needs action' : 'All clear'}
              icon={<IconClock />}
              iconClass="stat-icon-amber"
              total={stats.total}
              accent="amber"
            />
          </div>
          <div className="col-6 col-xl-3">
            <StatCard
              label="Adherence"
              value={`${stats.adherence}%`}
              hint="Today so far"
              icon={<IconTrend />}
              iconClass="stat-icon-navy"
            />
          </div>
        </div>
      </section>

      {/* ── Medicine list + progress panel ────────────────────────────── */}
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="section-title">Today\u2019s medication</h2>
            <span className="helper-text">{medicines.length} doses</span>
          </div>

          {medicines.length === 0 ? (
            <div className="mr-card empty-state">
              <p className="body-text mb-3">No medicines scheduled yet.</p>
              <button
                type="button"
                className="btn-app btn-app-primary btn-app-sm"
                onClick={() => setModalOpen(true)}
              >
                <IconPlus />
                Add your first medicine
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

        <div className="col-lg-4">
          <h2 className="section-title mb-3">Today\u2019s progress</h2>
          <aside
            className="mr-card progress-panel"
            aria-label="Today's progress summary"
          >
            {/* Fraction + adherence badge */}
            <div className="progress-header">
              <div>
                <p className="label-text mb-1">Completed</p>
                <p
                  className="progress-fraction"
                  aria-label={`${stats.taken} of ${stats.total} doses taken`}
                >
                  <span className="progress-taken">{stats.taken}</span>
                  <span className="progress-divider">/</span>
                  <span className="progress-total">{stats.total}</span>
                </p>
              </div>
              <div
                className={`progress-pct-badge progress-pct--${
                  stats.adherence >= 80
                    ? 'good'
                    : stats.adherence >= 50
                    ? 'mid'
                    : 'low'
                }`}
              >
                {stats.adherence}%
              </div>
            </div>

            {/* Bar */}
            <div
              className="progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={stats.adherence}
              aria-label="Today's dose completion"
            >
              <div
                className="progress-fill"
                style={{ width: `${stats.adherence}%` }}
              />
            </div>

            <p className="progress-status-text">{progressLabel}</p>

            {/* Legend */}
            <div className="progress-legend">
              <div className="progress-row">
                <span>Next dose</span>
                <strong>
                  {nextDose
                    ? `${nextDose.name} \u00b7 ${nextDose.time}`
                    : 'None remaining'}
                </strong>
              </div>
              <div className="progress-row">
                <span>This week</span>
                <strong>86% on time</strong>
              </div>
              <div className="progress-row">
                <span>Caregiver view</span>
                <strong>Ready to share</strong>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </>
  )
}

export default Dashboard
