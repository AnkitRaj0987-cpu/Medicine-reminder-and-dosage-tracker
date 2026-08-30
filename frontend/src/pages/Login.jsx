import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../api'
import { IconLogoMark } from '../components/icons'

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await login({ email: email.trim(), password })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Could not sign in.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="mr-card auth-card">
        <div className="auth-brand">
          <span className="brand-mark"><IconLogoMark /></span>
          <div>
            <p className="brand-name mb-0">Medora</p>
            <p className="brand-tag mb-0">Medicine Reminder</p>
          </div>
        </div>
        <h1 className="page-title auth-title">Sign in</h1>
        <p className="body-text mb-4">Welcome back. Sign in to view your medication schedule.</p>
        <form onSubmit={submit}>
          {error ? <p className="field-error mb-3" role="alert">{error}</p> : null}
          <div className="modal-field">
            <label className="form-label-app" htmlFor="login-email">Email</label>
            <input
              id="login-email"
              className="form-control-app modal-input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="modal-field">
            <label className="form-label-app" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="form-control-app modal-input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn-app btn-app-primary w-100" disabled={saving}>
            {saving ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="helper-text mt-3 mb-0">
          New here? <Link to="/register">Create an account</Link>
        </p>
        <div className="auth-demo-hint">
          <strong>Demo account</strong> — email: <code>ankit@example.com</code> · password: <code>demo@123secure</code>
        </div>
      </div>
    </div>
  )
}

export default Login
