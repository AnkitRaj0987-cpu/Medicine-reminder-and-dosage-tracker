import { NavLink } from 'react-router-dom'
import {
  IconCaregiver,
  IconDashboard,
  IconHistory,
  IconPills,
  IconSettings,
} from './icons'

const links = [
  { to: '/', label: 'Dashboard', icon: <IconDashboard />, end: true },
  { to: '/medicines', label: 'Medicines', icon: <IconPills /> },
  { to: '/history', label: 'History', icon: <IconHistory /> },
  { to: '/caregiver', label: 'Caregiver', icon: <IconCaregiver /> },
  { to: '/settings', label: 'Settings', icon: <IconSettings /> },
]

function Sidebar({ onNavigate, mobile = false }) {
  return (
    <>
      <p className="sidebar-label label-text mb-2">Menu</p>
      <nav className="sidebar-nav" aria-label="Main">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              isActive ? 'sidebar-link active' : 'sidebar-link'
            }
            data-bs-dismiss={mobile ? 'offcanvas' : undefined}
            onClick={onNavigate}
          >
            {link.icon}
            {link.label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <p className="label-text mb-1">Caregiver access</p>
        <p className="helper-text mb-0">Share today’s progress with a trusted person.</p>
      </div>
    </>
  )
}

export default Sidebar
