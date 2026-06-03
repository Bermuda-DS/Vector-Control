import type { Case } from '../../types'

interface StatCardsProps {
  cases: Case[]
}

function startOfMonth() {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

export default function StatCards({ cases }: StatCardsProps) {
  const open = cases.filter((c) => c.status !== 'closed').length
  const rodent = cases.filter(
    (c) => c.pest_type === 'rodent' && c.status !== 'closed'
  ).length
  const mosquito = cases.filter(
    (c) => c.pest_type === 'mosquito' && c.status !== 'closed'
  ).length
  const monthStart = startOfMonth()
  const closedThisMonth = cases.filter(
    (c) => c.status === 'closed' && c.closed_at && new Date(c.closed_at) >= monthStart
  ).length

  const cards = [
    { label: 'Open Cases', value: open, accent: '#C0392B', tag: 'Live' },
    { label: 'Rodent Reports', value: rodent, accent: '#8B4513', tag: 'Active' },
    { label: 'Mosquito Reports', value: mosquito, accent: '#1976D2', tag: 'Active' },
    { label: 'Closed This Month', value: closedThisMonth, accent: '#007B6E', tag: 'Resolved' }
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => (
        <div
          key={c.label}
          className="card p-5 relative overflow-hidden"
          style={{ borderTop: `3px solid ${c.accent}` }}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            {c.label}
          </p>
          <p
            className="font-heading mt-2"
            style={{ color: '#0D2B3E', fontSize: 32, lineHeight: 1 }}
          >
            {c.value}
          </p>
          <span
            className="absolute top-3 right-4 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: c.accent }}
          >
            {c.tag}
          </span>
        </div>
      ))}
    </div>
  )
}
