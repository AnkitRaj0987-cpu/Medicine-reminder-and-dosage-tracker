import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { fetchUser } from '../api'
import { AppProvider } from '../context/AppContext'

function RequireAuth() {
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let cancelled = false
    fetchUser()
      .then(() => { if (!cancelled) setStatus('ok') })
      .catch(() => { if (!cancelled) setStatus('guest') })
    return () => { cancelled = true }
  }, [])

  if (status === 'loading') {
    return (
      <div className="auth-page">
        <p className="body-text mb-0">Loading Medora…</p>
      </div>
    )
  }

  if (status === 'guest') {
    return <Navigate to="/login" replace />
  }

  return (
    <AppProvider>
      <Outlet />
    </AppProvider>
  )
}

export default RequireAuth
