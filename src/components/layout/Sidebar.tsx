import { NavLink } from 'react-router-dom'

interface SidebarProps {
  className?: string
  onNavigate?: () => void
  id?: string
}

interface NavItem {
  to: string
  label: string
  icon: string
}

const SECTIONS: { heading: string; items: NavItem[] }[] = [
  {
    heading: 'OPERATIONS',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: '▦' },
      { to: '/map', label: 'Live Map', icon: '⛬' },
      { to: '/cases', label: 'Case Management', icon: '▤' }
    ]
  },
  {
    heading: 'INSIGHTS',
    items: [
      { to: '/analytics', label: 'Analytics', icon: '◉' },
      { to: '/reports', label: 'Reporting', icon: '▤' },
      { to: '/inspectors', label: 'Inspectors', icon: '◑' }
    ]
  },
  {
    heading: 'PUBLIC',
    items: [
      { to: '/report', label: 'Report a Pest', icon: '✎' },
      { to: '/track', label: 'Track a Case', icon: '➤' },
      { to: '/prevention', label: 'Prevention Tips', icon: 'ℹ' }
    ]
  }
]

export default function Sidebar({ className = '', onNavigate, id }: SidebarProps) {
  return (
    <aside
      id={id}
      className={`text-white flex-shrink-0 flex flex-col ${className}`}
      style={{ width: 220, background: '#0A0A0A', minHeight: '100vh' }}
    >
      <div className="px-5 py-5 border-b border-white/10">
        <img
          src="/design-system/assets/images/gov-logo.png"
          alt="Government of Bermuda"
          className="w-full h-auto"
        />
        <h1
          className="font-heading mt-4 leading-tight"
          style={{ color: '#fff', fontSize: 16 }}
        >
          Vector Control
          <br />
          <span className="text-white/70 text-xs font-body">
            Environmental Health Unit
          </span>
        </h1>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        {SECTIONS.map((section) => (
          <div key={section.heading} className="mb-5">
            <p
              className="px-5 mb-2 text-[10px] uppercase tracking-[0.2em] font-semibold"
              style={{ color: 'rgba(255,255,255,0.7)' }}
            >
              {section.heading}
            </p>
            <ul>
              {section.items.map((it) => (
                <li key={it.to}>
                  <NavLink
                    to={it.to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-5 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-teal text-white'
                          : 'text-white/75 hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    <span className="w-4 text-center text-base">{it.icon}</span>
                    <span>{it.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="px-5 py-4 border-t border-white/10 text-[11px] text-white/70">
        <p>6 Hermitage Road</p>
        <p>Devonshire FL 01</p>
        <p className="mt-2">(441) 246-7745</p>
        <p>vectorcontrol@gov.bm</p>
      </div>
    </aside>
  )
}
