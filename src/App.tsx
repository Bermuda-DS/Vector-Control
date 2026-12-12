import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Sidebar from './components/layout/Sidebar'
import Topbar from './components/layout/Topbar'
import RequireAuth from './components/auth/RequireAuth'
import Dashboard from './pages/Dashboard'
import LiveMap from './pages/LiveMap'
import CaseManagement from './pages/CaseManagement'
import PublicReport from './pages/PublicReport'
import TrackCase from './pages/TrackCase'
import Analytics from './pages/Analytics'
import Reports from './pages/Reports'
import Inspectors from './pages/Inspectors'
import Prevention from './pages/Prevention'
import Login from './pages/Login'
import { useMediaQuery } from './hooks/useAuth'

const PUBLIC_ROUTES = ['/report', '/track', '/prevention', '/login']

export default function App() {
  const location = useLocation()
  const isMobile = useMediaQuery('(max-width: 768px)')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const isPublic = PUBLIC_ROUTES.some(
    (p) => location.pathname === p || location.pathname.startsWith(`${p}/`)
  )

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!isMobile) {
      setMobileMenuOpen(false)
      return
    }

    document.body.style.overflow = mobileMenuOpen ? 'hidden' : ''

    return () => {
      document.body.style.overflow = ''
    }
  }, [isMobile, mobileMenuOpen])

  if (isPublic) {
    return (
      <div className="min-h-screen bg-brand-bg">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/report" element={<PublicReport />} />
          <Route path="/track" element={<TrackCase />} />
          <Route path="/prevention" element={<Prevention />} />
        </Routes>
      </div>
    )
  }

  return (
    <RequireAuth>
      <div className={`min-h-screen flex bg-brand-bg ${location.pathname === '/reports' ? 'reporting-shell' : ''}`}>
        {!isMobile && <Sidebar />}

        {isMobile && (
          <>
            <div
              className={`fixed inset-0 bg-navy/40 transition-opacity duration-200 z-40 ${
                mobileMenuOpen
                  ? 'opacity-100 pointer-events-auto'
                  : 'opacity-0 pointer-events-none'
              }`}
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <Sidebar
              id="mobile-navigation"
              onNavigate={() => setMobileMenuOpen(false)}
              className={`fixed left-0 top-0 z-50 transition-transform duration-200 ease-out ${
                mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
              }`}
            />
          </>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <Topbar
            isMobile={isMobile}
            onMenuToggle={() => setMobileMenuOpen((v) => !v)}
            isMenuOpen={mobileMenuOpen}
          />
          <main className="flex-1 overflow-x-hidden p-4 md:p-6">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/map" element={<LiveMap />} />
              <Route path="/cases" element={<CaseManagement />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/inspectors" element={<Inspectors />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </RequireAuth>
  )
}
