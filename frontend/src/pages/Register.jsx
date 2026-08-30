import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../api'
import { IconLogoMark } from '../components/icons'

function Register() {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), password })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || 'Could not create account.')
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
        <h1 className="page-title auth-title">Create account</h1>
        <p className="body-text mb-4">Set up Medora to track your medicines and reminders.</p>
        <form onSubmit={submit}>
          {error ? <p className="field-error mb-3" role="alert">{error}</p> : null}
          <div className="modal-field">
            <label className="form-label-app" htmlFor="reg-name">Full name</label>
            <input
              id="reg-name"
              className="form-control-app modal-input"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>
          <div className="modal-field">
            <label className="form-label-app" htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              className="form-control-app modal-input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="modal-field">
            <label className="form-label-app" htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              className="form-control-app modal-input"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <p className="helper-text mb-0 mt-1">At least 8 characters.</p>
          </div>
          <button type="submit" className="btn-app btn-app-primary w-100" disabled={saving}>
            {saving ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="helper-text mt-3 mb-0">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}

export default Register
