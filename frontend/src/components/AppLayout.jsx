import { useCallback, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)

  const openDrawer  = useCallback(() => setDrawerOpen(true),  [])
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  // Close drawer on Escape key
  useEffect(() => {
    if (!drawerOpen) return
    function onKey(e) {
      if (e.key === 'Escape') closeDrawer()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [drawerOpen, closeDrawer])

  // Prevent body scroll while drawer is open
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [drawerOpen])

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <Navbar onMenuToggle={openDrawer} />

      <div className="app-body">
        {/* ── Desktop sidebar (always visible ≥ lg) ── */}
        <aside className="app-sidebar" aria-label="Sidebar">
          <Sidebar />
        </aside>

        {/* ── Mobile/tablet drawer ── */}
        {/* Backdrop */}
        <div
          className={`drawer-backdrop${drawerOpen ? ' drawer-backdrop--open' : ''}`}
          aria-hidden="true"
          onClick={closeDrawer}
        />

        {/* Drawer panel */}
        <div
          className={`app-drawer${drawerOpen ? ' app-drawer--open' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div className="app-drawer-header">
            <span className="section-title">Menu</span>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={closeDrawer}
              aria-label="Close menu"
            >
              ×
            </button>
          </div>
          <div className="app-drawer-body">
            <Sidebar mobile onNavigate={closeDrawer} />
          </div>
        </div>

        <main id="main-content" className="app-main" tabIndex="-1">
          <div className="page-wrap">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

export default AppLayout
