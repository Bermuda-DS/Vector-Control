import { useMemo } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { format, startOfMonth, subMonths } from 'date-fns'
import type { Case } from '../../types'

interface TrendChartProps {
  cases: Case[]
}

export default function TrendChart({ cases }: TrendChartProps) {
  const data = useMemo(() => {
    const now = new Date()
    const months: { month: string; rodent: number; mosquito: number }[] = []
    for (let i = 11; i >= 0; i--) {
      const m = startOfMonth(subMonths(now, i))
      const next = startOfMonth(subMonths(now, i - 1))
      const inMonth = cases.filter((c) => {
        const d = new Date(c.created_at)
        return d >= m && d < next
      })
      months.push({
        month: format(m, 'MMM'),
        rodent: inMonth.filter((c) => c.pest_type === 'rodent').length,
        mosquito: inMonth.filter((c) => c.pest_type === 'mosquito').length
      })
    }
    return months
  }, [cases])

  return (
    <div className="card p-5">
      <h3 className="font-heading text-navy text-base mb-3">12-Month Trend</h3>
      <div style={{ width: '100%', height: 240 }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="#E5ECEA" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5A7068' }} />
            <YAxis tick={{ fontSize: 11, fill: '#5A7068' }} allowDecimals={false} />
            <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line
              type="monotone"
              dataKey="rodent"
              name="Rodent"
              stroke="#8B4513"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
            <Line
              type="monotone"
              dataKey="mosquito"
              name="Mosquito"
              stroke="#1976D2"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <table className="hidden print:table w-full text-xs mt-3">
        <thead><tr><th className="text-left">Month</th><th className="text-right">Rodent</th><th className="text-right">Mosquito</th></tr></thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.month}>
              <td>{row.month}</td><td className="text-right">{row.rodent}</td><td className="text-right">{row.mosquito}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
