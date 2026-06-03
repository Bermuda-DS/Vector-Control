import { useMemo } from 'react'
import { startOfMonth, subMonths } from 'date-fns'
import type { Case } from '../../types'
import { PARISHES } from '../../types'

interface DistrictTableProps {
  cases: Case[]
}

export default function DistrictTable({ cases }: DistrictTableProps) {
  const now = new Date()
  const thisMonth = startOfMonth(now)
  const lastMonth = startOfMonth(subMonths(now, 1))

  const rows = useMemo(
    () =>
      PARISHES.map((parish) => {
        const inParish = cases.filter((c) => c.parish === parish)
        const rodent = inParish.filter((c) => c.pest_type === 'rodent').length
        const mosquito = inParish.filter((c) => c.pest_type === 'mosquito').length
        const thisM = inParish.filter((c) => new Date(c.created_at) >= thisMonth).length
        const lastM = inParish.filter((c) => {
          const d = new Date(c.created_at)
          return d >= lastMonth && d < thisMonth
        }).length
        let trend: '↑' | '↓' | '→' = '→'
        if (thisM > lastM) trend = '↑'
        else if (thisM < lastM) trend = '↓'
        return { parish, rodent, mosquito, trend, delta: thisM - lastM }
      }),
    [cases, thisMonth, lastMonth]
  )

  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 border-b border-brand-border">
        <h3 className="font-heading text-navy text-base">Hotspot Districts</h3>
      </div>
      <table className="w-full text-sm">
        <thead className="bg-brand-bg text-brand-muted text-xs uppercase tracking-wider">
          <tr>
            <th className="text-left px-4 py-2">Parish</th>
            <th className="text-right px-4 py-2">Rodent</th>
            <th className="text-right px-4 py-2">Mosquito</th>
            <th className="text-right px-4 py-2">Trend</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.parish} className="border-t border-brand-border">
              <td className="px-4 py-2">{r.parish}</td>
              <td className="px-4 py-2 text-right">{r.rodent}</td>
              <td className="px-4 py-2 text-right">{r.mosquito}</td>
              <td
                className="px-4 py-2 text-right font-semibold"
                style={{
                  color:
                    r.trend === '↑'
                      ? '#C0392B'
                      : r.trend === '↓'
                      ? '#2E7D32'
                      : '#5A7068'
                }}
              >
                {r.trend} {r.delta !== 0 ? Math.abs(r.delta) : ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
