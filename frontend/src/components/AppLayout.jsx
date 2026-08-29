import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

function closeOffcanvas() {
  const el = document.getElementById('appSidebar')
  if (!el || !window.bootstrap) return
  const instance = window.bootstrap.Offcanvas.getInstance(el)
  instance?.hide()
}

function AppLayout() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navbar />
      <div className="app-body">
        <aside className="app-sidebar" aria-label="Sidebar">
          <Sidebar />
        </aside>

        <div
          className="offcanvas offcanvas-start offcanvas-sidebar d-lg-none"
          tabIndex="-1"
          id="appSidebar"
          aria-labelledby="appSidebarLabel"
        >
          <div className="offcanvas-header">
            <h2 className="section-title" id="appSidebarLabel">
              Menu
            </h2>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="offcanvas"
              aria-label="Close menu"
            />
          </div>
          <div className="offcanvas-body">
            <Sidebar mobile onNavigate={closeOffcanvas} />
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
