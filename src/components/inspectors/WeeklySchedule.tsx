import { addDays, format, startOfWeek } from 'date-fns'
import type { Case, Inspector } from '../../types'

interface WeeklyScheduleProps {
  inspectors: Inspector[]
  cases: Case[]
}

export default function WeeklySchedule({ inspectors, cases }: WeeklyScheduleProps) {
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 })
  const days = Array.from({ length: 5 }, (_, i) => addDays(weekStart, i))

  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 border-b border-brand-border">
        <h3 className="font-heading text-navy text-base">This Week's Schedule</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-brand-bg text-brand-muted uppercase tracking-wider">
            <tr>
              <th className="text-left px-3 py-2">Inspector</th>
              {days.map((d) => (
                <th key={d.toISOString()} className="text-left px-3 py-2">
                  {format(d, 'EEE d')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {inspectors.length === 0 ? (
              <tr>
                <td colSpan={days.length + 1} className="px-3 py-6 text-center text-brand-muted">
                  No inspectors scheduled.
                </td>
              </tr>
            ) : (
              inspectors.map((i) => {
                const assigned = cases.filter(
                  (c) => c.inspector_id === i.id && c.status !== 'closed'
                )
                // distribute evenly across the week deterministically
                return (
                  <tr key={i.id} className="border-t border-brand-border">
                    <td className="px-3 py-2 font-semibold">{i.initials}</td>
                    {days.map((_, dIdx) => {
                      const dayCases = assigned.filter(
                        (_c, idx) => idx % days.length === dIdx
                      )
                      return (
                        <td key={dIdx} className="px-3 py-2 align-top">
                          {dayCases.length === 0 ? (
                            <span className="text-brand-muted">—</span>
                          ) : (
                            <div className="space-y-1">
                              {dayCases.slice(0, 3).map((c) => (
                                <div
                                  key={c.id}
                                  className="px-2 py-1 rounded text-[11px]"
                                  style={{
                                    background:
                                      c.pest_type === 'rodent' ? '#F4ECE5' : '#E3EEFB',
                                    color:
                                      c.pest_type === 'rodent' ? '#5C2F0A' : '#0D3F75'
                                  }}
                                >
                                  {c.case_ref}
                                </div>
                              ))}
                              {dayCases.length > 3 && (
                                <p className="text-[10px] text-brand-muted">
                                  +{dayCases.length - 3} more
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
