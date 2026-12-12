import type { Case, Inspector } from '../../types'

interface InspectorListProps {
  inspectors: Inspector[]
  cases: Case[]
}

export default function InspectorList({ inspectors, cases }: InspectorListProps) {
  return (
    <div className="card">
      <div className="px-5 py-4 border-b border-brand-border">
        <h3 className="font-heading text-navy text-base">Inspectors</h3>
      </div>
      <ul className="divide-y divide-brand-border">
        {inspectors.length === 0 ? (
          <li className="px-5 py-8 text-sm text-brand-muted text-center">
            No active inspectors. Add via the admin console.
          </li>
        ) : (
          inspectors.map((i) => {
            const assigned = cases.filter(
              (c) => c.inspector_id === i.id && c.status !== 'closed'
            )
            return (
              <li key={i.id} className="px-5 py-3 flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
                  style={{ background: 'var(--color-action-primary)' }}
                >
                  {i.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-brand-text">
                    {i.full_name}
                  </p>
                  <p className="text-xs text-brand-muted capitalize">
                    {i.speciality} · {i.districts?.join(', ') || 'all districts'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-heading text-navy text-lg">{assigned.length}</p>
                  <p className="text-[10px] uppercase tracking-wider text-brand-muted">
                    open
                  </p>
                </div>
              </li>
            )
          })
        )}
      </ul>
    </div>
  )
}
