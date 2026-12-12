import { FormEvent, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import AuthLoading from '../components/auth/AuthLoading'

export default function Login() {
  const { user, loading, signIn } = useAuth()
  const nav = useNavigate()
  const location = useLocation() as { state?: { from?: string } }
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (loading) return <AuthLoading />
  if (user) {
    const dest = location.state?.from ?? '/dashboard'
    return <Navigate to={dest} replace />
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error: err } = await signIn(email.trim(), password)
    setSubmitting(false)
    if (err) {
      setError(err)
      return
    }
    nav(location.state?.from ?? '/dashboard', { replace: true })
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-bg px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="bg-brand-chrome rounded-card px-6 py-5 mb-5 flex justify-center">
            <img
              src="/design-system/assets/images/gov-logo.png"
              alt="Government of Bermuda"
              className="w-64 max-w-full h-auto"
            />
          </div>
          <h1 className="font-heading text-navy text-2xl mt-1">Vector Control</h1>
          <p className="text-brand-muted text-sm">Internal operations sign-in</p>
        </div>
        <form onSubmit={onSubmit} className="card p-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="label">Email</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="login-password" className="label">Password</label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-2">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full disabled:opacity-60"
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="text-xs text-center text-brand-muted">
            Not an inspector?{' '}
            <Link to="/report" className="text-brand-link underline">
              Report a pest
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
