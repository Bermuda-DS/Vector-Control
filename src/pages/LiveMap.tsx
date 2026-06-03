import { useState } from 'react'
import PestMap from '../components/map/PestMap'
import MapLegend from '../components/map/MapLegend'
import { useCases } from '../hooks/useCases'
import { PARISHES } from '../types'
import type { PestMapFilters } from '../components/map/PestMap'

export default function LiveMap() {
  const { cases } = useCases()
  const [filters, setFilters] = useState<PestMapFilters>({
    showRodent: true,
    showMosquito: true,
    parish: 'all',
    severity: 'all',
    showClosed: false
  })

  return (
    <div className="space-y-4">
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <ToggleBtn
          active={filters.showRodent}
          color="#8B4513"
          onClick={() => setFilters((f) => ({ ...f, showRodent: !f.showRodent }))}
        >
          Rodents
        </ToggleBtn>
        <ToggleBtn
          active={filters.showMosquito}
          color="#1976D2"
          onClick={() => setFilters((f) => ({ ...f, showMosquito: !f.showMosquito }))}
        >
          Mosquitoes
        </ToggleBtn>
        <ToggleBtn
          active={filters.showClosed}
          color="#9E9E9E"
          onClick={() => setFilters((f) => ({ ...f, showClosed: !f.showClosed }))}
        >
          Include Closed
        </ToggleBtn>

        <div className="flex-1" />

        <select
          className="input max-w-[180px]"
          value={filters.parish}
          onChange={(e) =>
            setFilters((f) => ({ ...f, parish: e.target.value as PestMapFilters['parish'] }))
          }
        >
          <option value="all">All Parishes</option>
          {PARISHES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          className="input max-w-[160px]"
          value={filters.severity}
          onChange={(e) =>
            setFilters((f) => ({ ...f, severity: e.target.value as PestMapFilters['severity'] }))
          }
        >
          <option value="all">All Severity</option>
          <option value="low">Low</option>
          <option value="medium">Moderate</option>
          <option value="high">High</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 card overflow-hidden" style={{ height: 600 }}>
          <PestMap cases={cases} filters={filters} />
        </div>
        <div className="space-y-4">
          <MapLegend />
          <div className="card p-4 text-xs text-brand-muted">
            Markers update live as new cases are submitted or statuses change.
          </div>
        </div>
      </div>
    </div>
  )
}

function ToggleBtn({
  active,
  color,
  onClick,
  children
}: {
  active: boolean
  color: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className="btn text-xs"
      style={{
        background: active ? color : 'white',
        color: active ? 'white' : '#1A2E28',
        border: `1px solid ${active ? color : '#D0DDD8'}`
      }}
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ background: active ? 'white' : color }}
      />
      {children}
    </button>
  )
}
