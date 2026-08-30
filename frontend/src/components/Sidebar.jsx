import { NavLink } from 'react-router-dom'
import {
  IconBarChart,
  IconBot,
  IconCaregiver,
  IconDashboard,
  IconHistory,
  IconPills,
  IconSettings,
} from './icons'
import { useApp } from '../context/AppContext'

// ── Nav links ─────────────────────────────────────────────────────────────────
const links = [
  { to: '/',               label: 'Dashboard',       icon: <IconDashboard />, end: true },
  { to: '/medicines',      label: 'Medicines',        icon: <IconPills /> },
  { to: '/visualizations', label: 'Visualizations',   icon: <IconBarChart /> },
  { to: '/history',        label: 'History',          icon: <IconHistory /> },
  { to: '/caregiver',      label: 'Caregiver',        icon: <IconCaregiver /> },
  { to: '/settings',       label: 'Settings',         icon: <IconSettings /> },
]

// ── Sidebar ───────────────────────────────────────────────────────────────────
function Sidebar({ onNavigate, mobile = false }) {
  const { stats, triggerAssistant } = useApp()

  // Adherence colour tier
  const pctClass =
    stats.adherence >= 80 ? 'adh-fill--good'
    : stats.adherence >= 50 ? 'adh-fill--mid'
    : 'adh-fill--low'

  return (
    <>
      <p className="sidebar-label label-text mb-2">Menu</p>

      {/* ── Navigation links ── */}
      <nav className="sidebar-nav" aria-label="Main">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) => isActive ? 'sidebar-link active' : 'sidebar-link'}
            onClick={onNavigate}
          >
            {link.icon}
            {link.label}
          </NavLink>
        ))}
      </nav>

      {/* ── Medora AI card ── */}
      <div className="sidebar-ai-card">
        <div className="sidebar-ai-header">
          <span className="sidebar-ai-icon" aria-hidden="true"><IconBot /></span>
          <span className="sidebar-ai-title">Medora AI</span>
          <span className="sidebar-ai-badge">Beta</span>
        </div>
        <ul className="sidebar-ai-list" aria-label="You can ask about">
          <li>Medication timing</li>
          <li>Missed doses</li>
          <li>Adherence progress</li>
        </ul>
        <button
          type="button"
          className="btn-app btn-app-primary btn-app-sm sidebar-ai-btn"
          onClick={() => { triggerAssistant(); onNavigate?.() }}
        >
          <IconBot /> Launch Assistant
        </button>
      </div>

      {/* ── Live adherence widget ── */}
      <div className="sidebar-adh-widget" aria-label="Today's adherence">
        <div className="sidebar-adh-top">
          <span className="label-text">Today&rsquo;s adherence</span>
          <span className={`sidebar-adh-pct${
            stats.adherence >= 80 ? ' adh-pct--good'
            : stats.adherence >= 50 ? ' adh-pct--mid'
            : ' adh-pct--low'
          }`}>
            {stats.adherence}%
          </span>
        </div>
        <div className="sidebar-adh-doses">
          {stats.taken} / {stats.total} doses
        </div>
        <div className="sidebar-adh-track" role="progressbar"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={stats.adherence}
          aria-label={`${stats.adherence}% adherence today`}>
          <div className={`sidebar-adh-fill ${pctClass}`}
            style={{ width: `${stats.adherence}%` }} />
        </div>
      </div>

      {/* ── Caregiver footer ── */}
      <div className="sidebar-footer">
        <p className="label-text mb-1">Caregiver access</p>
        <p className="helper-text mb-0">Share today&rsquo;s progress with a trusted person.</p>
      </div>
    </>
  )
}

export default Sidebar
