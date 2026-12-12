import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Case } from '../../types'
import { PARISHES } from '../../types'

interface ParishChartProps {
  cases: Case[]
}

export default function ParishChart({ cases }: ParishChartProps) {
  const data = PARISHES.map((parish) => {
    const inParish = cases.filter((c) => c.parish === parish)
    return {
      parish: parish.replace("St. George's", "St George"),
      rodent: inParish.filter((c) => c.pest_type === 'rodent').length,
      mosquito: inParish.filter((c) => c.pest_type === 'mosquito').length
    }
  })

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-heading text-navy text-base">Cases by Parish</h3>
        <div className="flex gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#8B4513' }} />
            Rodent
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#1976D2' }} />
            Mosquito
          </span>
        </div>
      </div>
      <div style={{ width: '100%', height: 260 }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
            <CartesianGrid stroke="#E5ECEA" vertical={false} />
            <XAxis
              dataKey="parish"
              tick={{ fontSize: 11, fill: '#5A7068' }}
              interval={0}
              angle={-30}
              textAnchor="end"
              height={60}
            />
            <YAxis tick={{ fontSize: 11, fill: '#5A7068' }} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                borderRadius: 10,
                border: '1px solid #D0DDD8',
                fontSize: 12
              }}
            />
            <Bar dataKey="rodent" name="Rodent" fill="#8B4513" radius={[4, 4, 0, 0]} />
            <Bar dataKey="mosquito" name="Mosquito" fill="#1976D2" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
