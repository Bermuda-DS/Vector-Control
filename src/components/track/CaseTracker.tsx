import { format } from 'date-fns'
import { formatCaseLabel } from '../../lib/formatCaseLabel'
import type { Case, CaseStatus, CaseUpdate } from '../../types'

interface CaseTrackerProps {
  caseItem: Case & { case_updates?: CaseUpdate[] }
}

const STEPS: { key: CaseStatus | 'received'; label: string }[] = [
  { key: 'received', label: 'Received' },
  { key: 'active', label: 'Inspected' },
  { key: 'urgent', label: 'Treatment Active' },
  { key: 'closed', label: 'Closed' }
]

function stepIndex(status: CaseStatus): number {
  switch (status) {
    case 'open':
      return 0
    case 'active':
      return 1
    case 'urgent':
      return 2
    case 'closed':
      return 3
  }
}

export default function CaseTracker({ caseItem }: CaseTrackerProps) {
  const currentIdx = stepIndex(caseItem.status)
  const updates = caseItem.case_updates ?? []

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-brand-muted">
              Case Reference
            </p>
            <h2 className="font-heading text-navy text-2xl">{caseItem.case_ref}</h2>
          </div>
          <span className={`badge badge-${caseItem.status}`}>{formatCaseLabel(caseItem.status)}</span>
        </div>

        <div className="mt-6">
          <div className="flex items-center">
            {STEPS.map((s, i) => {
              const done = i <= currentIdx
              return (
                <div key={s.key} className="flex-1 flex items-center">
                  <div className="flex flex-col items-center flex-shrink-0 w-20">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{
                        background: done ? 'var(--color-action-primary)' : 'var(--color-surface-hover)',
                        color: done ? 'white' : 'var(--color-ink-secondary)'
                      }}
                    >
                      {i + 1}
                    </div>
                    <p
                      className="text-[11px] mt-1 text-center"
                      style={{ color: done ? 'var(--color-ink-primary)' : 'var(--color-ink-secondary)' }}
                    >
                      {s.label}
                    </p>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div
                      className="flex-1 h-0.5"
                      style={{ background: i < currentIdx ? 'var(--color-action-primary)' : 'var(--color-surface-hover)' }}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Stat
          label="Pest Type"
          value={formatCaseLabel(caseItem.pest_type)}
        />
        <Stat label="Bait Boxes" value={caseItem.bait_boxes_installed} />
        <Stat label="Ovitraps" value={caseItem.ovitraps_installed} />
      </div>

      <div className="card p-6">
        <p className="label">Property</p>
        <p className="text-sm">{caseItem.address}, {caseItem.parish}</p>
        {caseItem.inspector && (
          <div className="mt-4 flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
              style={{ background: 'var(--color-action-primary)' }}
            >
              {caseItem.inspector.initials}
            </div>
            <div>
              <p className="text-xs text-brand-muted">Your inspector</p>
              <p className="text-sm font-semibold">{caseItem.inspector.full_name}</p>
            </div>
          </div>
        )}
      </div>

      <div className="card p-6">
        <h3 className="font-heading text-navy text-base mb-3">Activity Timeline</h3>
        {updates.length === 0 ? (
          <p className="text-sm text-brand-muted">
            No inspector activity yet. An inspector will reach out shortly.
          </p>
        ) : (
          <ul className="space-y-3">
            {updates
              .slice()
              .sort(
                (a, b) =>
                  new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
              )
              .map((u) => (
                <li key={u.id} className="border-l-2 border-teal pl-3 py-1">
                  <p className="text-xs text-brand-muted">
                    {format(new Date(u.created_at), 'd MMM yyyy HH:mm')} ·{' '}
                    {u.update_type.replace('_', ' ')}
                  </p>
                  {u.status_to && (
                    <p className="text-sm">
                      Status updated to <strong>{formatCaseLabel(u.status_to)}</strong>
                    </p>
                  )}
                  {u.notes && <p className="text-sm">{u.notes}</p>}
                </li>
              ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-brand-muted">{label}</p>
      <p className="font-heading text-navy text-xl mt-1">{value}</p>
    </div>
  )
}
