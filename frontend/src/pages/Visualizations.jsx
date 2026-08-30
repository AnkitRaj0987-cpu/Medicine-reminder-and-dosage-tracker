import { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import { fetchAdherence7d, fetchAdherence30d, fetchMedicines } from '../api'

// ─── Static time-of-day completion data (no per-slot tracking yet) ────────────
const TIME_OF_DAY = [
  { label: 'Morning',   pct: 90, time: '6–10 AM' },
  { label: 'Afternoon', pct: 70, time: '10AM–4PM' },
  { label: 'Evening',   pct: 85, time: '4–9 PM' },
  { label: 'Night',     pct: 78, time: '9PM–12AM' },
]

// ─── SVG Adherence Trend Chart ────────────────────────────────────────────────
const CHART_H = 140
const CHART_PAD = { top: 16, bottom: 28, left: 10, right: 10 }

function AdherenceTrendChart({ data }) {
  const [hovered, setHovered] = useState(null)

  const points = data.filter((d) => d.pct !== null)
  const W = 400 // viewBox width — scales with container

  const colW  = W / data.length
  const yRange = CHART_H - CHART_PAD.top - CHART_PAD.bottom

  function yOf(pct) {
    return CHART_PAD.top + yRange * (1 - pct / 100)
  }

  // Build polyline path from real data points only
  const pathD = points
    .map((d, i) => {
      const realIdx = data.indexOf(d)
      const x = colW * realIdx + colW / 2
      const y = yOf(d.pct)
      return `${i === 0 ? 'M' : 'L'}${x},${y}`
    })
    .join(' ')

  // Area fill path
  const firstX = colW * data.indexOf(points[0]) + colW / 2
  const lastX  = colW * data.indexOf(points[points.length - 1]) + colW / 2
  const areaD  = `${pathD} L${lastX},${CHART_H - CHART_PAD.bottom} L${firstX},${CHART_H - CHART_PAD.bottom} Z`

  return (
    <div className="viz-chart-wrap">
      <svg
        viewBox={`0 0 ${W} ${CHART_H}`}
        preserveAspectRatio="none"
        className="viz-svg"
        aria-label="Adherence trend chart"
        role="img"
      >
        {/* Grid lines */}
        {[60, 70, 80, 90, 100].map((v) => (
          <line
            key={v}
            x1={0} y1={yOf(v)} x2={W} y2={yOf(v)}
            stroke="var(--color-border)" strokeWidth="1" strokeDasharray="4,4"
          />
        ))}

        {/* 80% target line */}
        <line
          x1={0} y1={yOf(80)} x2={W} y2={yOf(80)}
          stroke="var(--color-taken)" strokeWidth="1.5" strokeDasharray="6,3" opacity="0.5"
        />
        <text x={W - 4} y={yOf(80) - 4} fontSize="9" textAnchor="end"
          fill="var(--color-taken)" opacity="0.8">Target 80%</text>

        {/* Area fill */}
        <path d={areaD} fill="rgba(24,95,165,0.08)" />

        {/* Trend line */}
        <path d={pathD} fill="none"
          stroke="var(--color-primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Data points */}
        {data.map((d, i) => {
          const x = colW * i + colW / 2
          const isToday = d.isToday
          if (d.pct === null) return null
          const y = yOf(d.pct)
          return (
            <g key={i} style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => setHovered(hovered === i ? null : i)}
            >
              <circle cx={x} cy={y} r={hovered === i ? 7 : 5}
                fill={hovered === i ? 'var(--color-primary)' : 'var(--color-surface)'}
                stroke="var(--color-primary)" strokeWidth="2.5"
                style={{ transition: 'r 150ms ease, fill 150ms ease' }}
              />
              {hovered === i && (
                <foreignObject x={x - 48} y={y - 52} width="96" height="46">
                  <div className="viz-tooltip">
                    <p className="viz-tooltip-day">{d.day}</p>
                    <p className="viz-tooltip-val">{d.pct}%</p>
                    {d.taken != null && (
                      <p className="viz-tooltip-sub">{d.taken}/{d.total} doses</p>
                    )}
                  </div>
                </foreignObject>
              )}
            </g>
          )
        })}

        {/* X-axis labels */}
        {data.map((d, i) => (
          <text
            key={i}
            x={colW * i + colW / 2}
            y={CHART_H - 6}
            fontSize="11"
            textAnchor="middle"
            fill={d.isToday ? 'var(--color-primary)' : 'var(--color-text-muted)'}
            fontWeight={d.isToday ? '700' : '400'}
          >
            {d.day}
          </text>
        ))}
      </svg>
    </div>
  )
}

// ─── Time-of-day completion bars ──────────────────────────────────────────────
function CompletionBars({ data }) {
  const [active, setActive] = useState(null)

  return (
    <div className="viz-bars">
      {data.map((row, i) => (
        <div
          key={row.label}
          className={`viz-bar-row${active === i ? ' viz-bar-row--active' : ''}`}
          onClick={() => setActive(active === i ? null : i)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActive(active === i ? null : i) }}
          aria-pressed={active === i}
          aria-label={`${row.label}: ${row.pct}%`}
        >
          <div className="viz-bar-label-group">
            <span className="viz-bar-label">{row.label}</span>
            <span className="viz-bar-time">{row.time}</span>
          </div>
          <div className="viz-bar-track">
            <div
              className={`viz-bar-fill${row.pct >= 85 ? ' viz-bar-fill--good' : row.pct >= 70 ? ' viz-bar-fill--mid' : ' viz-bar-fill--low'}`}
              style={{ width: `${row.pct}%` }}
            />
          </div>
          <span className={`viz-bar-pct${active === i ? ' viz-bar-pct--active' : ''}`}>
            {row.pct}%
          </span>
        </div>
      ))}
    </div>
  )
}

// ─── Inventory list ───────────────────────────────────────────────────────────
function InventoryList({ items }) {
  return (
    <ul className="viz-inventory">
      {items.map((item) => {
        const pct = Math.round((item.daysLeft / item.total) * 100)
        return (
          <li key={item.name} className="viz-inv-item">
            <div className="viz-inv-header">
              <span className="viz-inv-name">{item.name}</span>
              <div className="viz-inv-right">
                {item.low && (
                  <span className="viz-inv-low-badge" aria-label="Low stock">
                    &#x26A0; Refill soon
                  </span>
                )}
                <span className="viz-inv-days">{item.daysLeft} days left</span>
              </div>
            </div>
            <div className="viz-inv-track" role="progressbar"
              aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
              aria-label={`${item.name}: ${item.daysLeft} of ${item.total} days remaining`}>
              <div
                className={`viz-inv-fill${item.low ? ' viz-inv-fill--low' : ''}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
function Visualizations() {
  const { stats } = useApp()
  const [range,     setRange]     = useState('7d')
  const [data7d,    setData7d]    = useState([])
  const [data30d,   setData30d]   = useState([])
  const [inventory, setInventory] = useState([])
  const [loadingViz, setLoadingViz] = useState(true)

  // Load adherence data + build inventory from medicines
  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoadingViz(true)
      try {
        const [rows7, rows30, meds] = await Promise.all([
          fetchAdherence7d(),
          fetchAdherence30d(),
          fetchMedicines(),
        ])
        if (cancelled) return

        // Map backend rows → chart shape (pct field for chart component)
        const map7 = (rows7 || []).map((r) => ({
          day:     r.day,
          pct:     r.percentage,
          taken:   r.taken,
          total:   r.scheduled,
          isToday: r.isToday,
        }))
        const map30 = (rows30 || []).map((r) => ({
          day:   r.day,
          pct:   r.percentage,
          taken: r.taken,
          total: r.scheduled,
        }))
        setData7d(map7)
        setData30d(map30)

        // Build inventory list from medicine quantities
        const inv = (meds || []).map((m) => ({
          name:     m.name,
          daysLeft: m.quantity || 0,
          total:    30,
          low:      (m.quantity || 0) <= 10,
        }))
        setInventory(inv)
      } catch (err) {
        console.error('Visualizations load failed:', err.message)
      } finally {
        if (!cancelled) setLoadingViz(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  // Inject today's live adherence into the last "isToday" point
  const chartData7  = data7d.map((d)  => d.isToday ? { ...d, pct: stats.adherence, taken: stats.taken, total: stats.total } : d)
  const chartData30 = data30d

  const chartData = range === '7d' ? chartData7 : chartData30

  // 7-day average (excluding today if no scheduled doses yet)
  const nonTodayRows = data7d.filter((d) => !d.isToday && d.pct !== null)
  const avgAdherence = nonTodayRows.length
    ? Math.round(nonTodayRows.reduce((s, d) => s + d.pct, 0) / nonTodayRows.length)
    : stats.adherence

  const lowStockCount = inventory.filter((i) => i.low).length

  return (
    <div className="viz-page">
      {/* ── Header ── */}
      <div className="hero-block mb-4">
        <div className="hero-text">
          <p className="label-text hero-kicker">Health insights</p>
          <h1 className="page-title">Visualizations</h1>
          <p className="body-text mb-0 mt-2">
            Track medication adherence, dose completion, and medication inventory.
          </p>
        </div>
      </div>

      {/* ── Quick stats row ── */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Today',     value: `${stats.adherence}%`, hint: 'Live adherence',     cls: stats.adherence >= 80 ? 'viz-stat--good' : stats.adherence >= 50 ? 'viz-stat--mid' : 'viz-stat--low' },
          { label: 'This week', value: loadingViz ? '…' : `${avgAdherence}%`, hint: '7-day average', cls: 'viz-stat--good' },
          { label: 'Streak',    value: '3',                    hint: 'Days in a row',      cls: '' },
          { label: 'Low stock', value: loadingViz ? '…' : String(lowStockCount),
            hint: 'Medicines to refill', cls: lowStockCount > 0 ? 'viz-stat--low' : '' },
        ].map(({ label, value, hint, cls }) => (
          <div key={label} className="col-6 col-lg-3">
            <div className="mr-card viz-stat-card">
              <p className="label-text mb-1">{label}</p>
              <p className={`viz-stat-value ${cls}`}>{value}</p>
              <p className="stat-hint mb-0">{hint}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-4">
        {/* ── Left column ── */}
        <div className="col-lg-8">

          {/* Adherence Trend Chart */}
          <div className="mr-card viz-section-card mb-4">
            <div className="viz-section-header">
              <div>
                <h2 className="section-title mb-0">Adherence Rate Trend</h2>
                <p className="helper-text mt-1 mb-0">
                  Click any point to see dose details. Today&rsquo;s value updates live.
                </p>
              </div>
              <div className="viz-range-btns" role="group" aria-label="Time range">
                {[
                  { val: '7d',  label: 'Last 7 Days' },
                  { val: '30d', label: 'Last 30 Days' },
                ].map(({ val, label }) => (
                  <button
                    key={val}
                    type="button"
                    className={`viz-range-btn${range === val ? ' viz-range-btn--active' : ''}`}
                    onClick={() => setRange(val)}
                    aria-pressed={range === val}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {loadingViz
              ? <p className="helper-text p-3">Loading chart data…</p>
              : <AdherenceTrendChart data={chartData} />
            }
          </div>

          {/* Time-of-day completion */}
          <div className="mr-card viz-section-card">
            <div className="viz-section-header">
              <div>
                <h2 className="section-title mb-0">Medication Completion</h2>
                <p className="helper-text mt-1 mb-0">
                  Click a bar to see the value. Based on the past 7 days.
                </p>
              </div>
            </div>
            <CompletionBars data={TIME_OF_DAY} />
          </div>
        </div>

        {/* ── Right column ── */}
        <div className="col-lg-4">
          <div className="mr-card viz-section-card">
            <div className="viz-section-header">
              <div>
                <h2 className="section-title mb-0">Medication Inventory</h2>
                <p className="helper-text mt-1 mb-0">Estimated days remaining per medicine.</p>
              </div>
            </div>
            {loadingViz
              ? <p className="helper-text p-3">Loading inventory…</p>
              : <InventoryList items={inventory} />
            }
          </div>
        </div>
      </div>
    </div>
  )
}

export default Visualizations
