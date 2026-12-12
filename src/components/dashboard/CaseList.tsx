import { formatDistanceToNow } from 'date-fns'
import { formatCaseLabel } from '../../lib/formatCaseLabel'
import type { Case, CaseStatus } from '../../types'

interface CaseListProps {
  cases: Case[]
  onOpen?: (c: Case) => void
}

const statusBadgeClass: Record<CaseStatus, string> = {
  open: 'badge-open',
  active: 'badge-active',
  urgent: 'badge-urgent',
  closed: 'badge-closed'
}

export default function CaseList({ cases, onOpen }: CaseListProps) {
  const list = cases.slice(0, 10)
  return (
    <div className="card">
      <div className="px-5 py-4 border-b border-brand-border flex items-center justify-between">
        <h3 className="font-heading text-navy text-base">Recent Cases</h3>
        <span className="text-xs text-brand-muted">Last 10</span>
      </div>
      {list.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-brand-muted">
          No cases yet — public reports will appear here in real time.
        </div>
      ) : (
        <ul className="divide-y divide-brand-border">
          {list.map((c) => (
            <li
              key={c.id}
              className="px-5 py-3 flex items-center gap-4 hover:bg-brand-bg cursor-pointer"
              onClick={() => onOpen?.(c)}
            >
              <div
                className="w-1.5 h-10 rounded-full"
                style={{
                  background: c.pest_type === 'rodent' ? '#8B4513' : '#1976D2'
                }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-heading text-navy text-sm">
                    {c.case_ref}
                  </span>
                  <span className={`badge ${statusBadgeClass[c.status]}`}>
                    {formatCaseLabel(c.status)}
                  </span>
                  <span className="text-xs text-brand-muted capitalize">
                    {formatCaseLabel(c.pest_type)}
                  </span>
                </div>
                <p className="text-sm text-brand-text truncate mt-0.5">
                  {c.address}, {c.parish}
                </p>
              </div>
              <span className="text-xs text-brand-muted whitespace-nowrap">
                {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
