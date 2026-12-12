import { format } from 'date-fns'
import { formatCaseLabel } from '../../lib/formatCaseLabel'
import type { Case, CaseStatus } from '../../types'

interface CaseTableProps {
  cases: Case[]
  onSelect?: (c: Case) => void
}

const badgeClass: Record<CaseStatus, string> = {
  open: 'badge-open',
  active: 'badge-active',
  urgent: 'badge-urgent',
  closed: 'badge-closed'
}

export default function CaseTable({ cases, onSelect }: CaseTableProps) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brand-bg text-brand-muted text-xs uppercase tracking-wider">
            <tr>
              <th className="text-left px-4 py-3">Ref</th>
              <th className="text-left px-4 py-3">Type</th>
              <th className="text-left px-4 py-3">Severity</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Address</th>
              <th className="text-left px-4 py-3">Parish</th>
              <th className="text-left px-4 py-3">Inspector</th>
              <th className="text-left px-4 py-3">Submitted</th>
            </tr>
          </thead>
          <tbody>
            {cases.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-brand-muted">
                  No cases match the current filters.
                </td>
              </tr>
            ) : (
              cases.map((c) => (
                <tr
                  key={c.id}
                  className="border-t border-brand-border hover:bg-brand-bg cursor-pointer"
                  onClick={() => onSelect?.(c)}
                >
                  <td className="px-4 py-3 font-heading text-navy">{c.case_ref}</td>
                  <td className="px-4 py-3 capitalize">
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle"
                      style={{
                        background: c.pest_type === 'rodent' ? '#8B4513' : '#1976D2'
                      }}
                    />
                    {formatCaseLabel(c.pest_type)}
                  </td>
                  <td className="px-4 py-3 capitalize">{formatCaseLabel(c.severity)}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${badgeClass[c.status]}`}>{formatCaseLabel(c.status)}</span>
                  </td>
                  <td className="px-4 py-3 max-w-[220px] truncate">{c.address}</td>
                  <td className="px-4 py-3">{c.parish}</td>
                  <td className="px-4 py-3">
                    {c.inspector?.initials ?? (
                      <span className="text-brand-muted text-xs">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-brand-muted">
                    {format(new Date(c.created_at), 'd MMM yyyy')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
