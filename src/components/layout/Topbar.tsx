import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

const TITLES: Record<string, string> = {
  '/dashboard': 'Operations Dashboard',
  '/map': 'Live Pest Map',
  '/cases': 'Case Management',
  '/analytics': 'Analytics & Reporting',
  '/reports': 'Reporting',
  '/inspectors': 'Inspector Workload'
}

interface TopbarProps {
  isMobile: boolean
  onMenuToggle?: () => void
  isMenuOpen?: boolean
}

export default function Topbar({ isMobile, onMenuToggle, isMenuOpen }: TopbarProps) {
  const { user, role, signOut } = useAuth()
  const location = useLocation()
  const title = TITLES[location.pathname] ?? 'Vector Control'

  return (
    <header
      className="flex items-center justify-between bg-white border-b border-brand-border px-4 md:px-6"
      style={{ height: 60 }}
    >
      <div className="flex items-center gap-3 min-w-0">
        {isMobile && (
          <button
            type="button"
            onClick={onMenuToggle}
            className="w-9 h-9 rounded-lg border border-brand-border bg-white inline-flex items-center justify-center"
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
          >
            <span className="sr-only">Menu</span>
            <span className="relative block w-4 h-3.5" aria-hidden="true">
              <span className="absolute left-0 top-0 block h-0.5 w-4 bg-navy rounded" />
              <span className="absolute left-0 top-1.5 block h-0.5 w-4 bg-navy rounded" />
              <span className="absolute left-0 top-3 block h-0.5 w-4 bg-navy rounded" />
            </span>
          </button>
        )}
        <div className="min-w-0">
          <h2 className="font-heading text-navy text-base md:text-lg truncate">
            {title}
          </h2>
          <p className="text-[11px] text-brand-muted">
            Environmental Health Unit · Department of Health
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link
          to="/report"
          className="hidden md:inline-flex btn-ghost text-xs"
        >
          + New Report
        </Link>
        {user ? (
          <div className="flex items-center gap-2">
            <div className="text-right hidden md:block">
              <p className="text-xs font-semibold text-brand-text leading-tight">
                {user.email}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-brand-muted">
                {role}
              </p>
            </div>
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm"
              style={{ background: 'var(--color-action-primary)' }}
            >
              {(user.email ?? '?').slice(0, 1).toUpperCase()}
            </div>
            <button onClick={signOut} className="btn-ghost text-xs">
              Sign out
            </button>
          </div>
        ) : (
          <span className="text-xs text-brand-muted">Guest</span>
        )}
      </div>
    </header>
  )
}
