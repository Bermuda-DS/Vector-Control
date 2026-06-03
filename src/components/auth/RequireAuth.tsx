import { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import type { UserRole } from '../../types'

interface Props {
  children: ReactNode
  allow?: UserRole[]
}

export default function RequireAuth({ children, allow = ['admin', 'inspector'] }: Props) {
  const { user, role, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-brand-muted text-sm">
        Loading…
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (!allow.includes(role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-bg px-4">
        <div className="card p-6 max-w-md text-center">
          <h2 className="font-heading text-navy text-lg mb-2">Access denied</h2>
          <p className="text-sm text-brand-muted">
            Your account ({role}) doesn't have access to the internal console.
            Contact an administrator if this is a mistake.
          </p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
