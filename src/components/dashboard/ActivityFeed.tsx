import { formatDistanceToNow } from 'date-fns'
import { useRealtimeFeed } from '../../hooks/useRealtime'
import { formatCaseLabel } from '../../lib/formatCaseLabel'

export default function ActivityFeed() {
  const events = useRealtimeFeed(10)

  return (
    <div className="card">
      <div className="px-5 py-4 border-b border-brand-border flex items-center justify-between">
        <h3 className="font-heading text-navy text-base">Live Activity</h3>
        <span className="flex items-center gap-1.5 text-[11px] text-brand-muted">
          <span className="w-2 h-2 rounded-full bg-brand-success animate-pulse" />
          Realtime
        </span>
      </div>
      {events.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-brand-muted">
          Waiting for incoming events…
        </div>
      ) : (
        <ul className="divide-y divide-brand-border">
          {events.map((e, idx) => {
            const dotColor =
              e.case.status === 'closed'
                ? '#2E7D32'
                : e.case.pest_type === 'rodent'
                ? '#8B4513'
                : '#1976D2'
            return (
              <li key={idx} className="px-5 py-3 flex items-start gap-3">
                <span
                  className="w-2.5 h-2.5 rounded-full mt-1.5"
                  style={{ background: dotColor }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-brand-text">
                    {e.type === 'insert' ? (
                      <>
                        New <strong>{formatCaseLabel(e.case.pest_type)}</strong>{' '}
                        report — {e.case.case_ref}
                      </>
                    ) : (
                      <>
                        Updated <strong>{e.case.case_ref}</strong> →{' '}
                        <span>{formatCaseLabel(e.case.status)}</span>
                      </>
                    )}
                  </p>
                  <p className="text-xs text-brand-muted mt-0.5">
                    {e.case.parish} ·{' '}
                    {formatDistanceToNow(e.at, { addSuffix: true })}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
