import { useMemo } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { Link } from 'react-router-dom'
import { formatCaseLabel } from '../../lib/formatCaseLabel'
import type { Case, Parish, Severity } from '../../types'

export interface PestMapFilters {
  showRodent: boolean
  showMosquito: boolean
  parish: Parish | 'all'
  severity: Severity | 'all'
  showClosed: boolean
}

interface PestMapProps {
  cases: Case[]
  filters: PestMapFilters
}

const PARISH_FALLBACK: Record<string, [number, number]> = {
  Devonshire: [32.305, -64.752],
  Hamilton: [32.296, -64.783],
  Paget: [32.281, -64.776],
  Pembroke: [32.295, -64.79],
  Sandys: [32.305, -64.872],
  Smiths: [32.303, -64.725],
  Southampton: [32.265, -64.825],
  "St. George's": [32.379, -64.679],
  Warwick: [32.276, -64.798]
}

function colourFor(c: Case): string {
  if (c.status === 'closed') return '#9E9E9E'
  if (c.severity === 'high') return '#C0392B'
  return c.pest_type === 'rodent' ? '#8B4513' : '#1976D2'
}

function jitter(base: [number, number], seed: string): [number, number] {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  const dx = ((h % 1000) / 1000 - 0.5) * 0.02
  const dy = (((h >> 10) % 1000) / 1000 - 0.5) * 0.02
  return [base[0] + dx, base[1] + dy]
}

export default function PestMap({ cases, filters }: PestMapProps) {
  const visible = useMemo(
    () =>
      cases.filter((c) => {
        if (!filters.showClosed && c.status === 'closed') return false
        if (filters.showClosed && c.status !== 'closed') {
          // when showClosed is selected we still include open via toggles
        }
        if (c.pest_type === 'rodent' && !filters.showRodent) return false
        if (c.pest_type === 'mosquito' && !filters.showMosquito) return false
        if (filters.parish !== 'all' && c.parish !== filters.parish) return false
        if (filters.severity !== 'all' && c.severity !== filters.severity) return false
        return true
      }),
    [cases, filters]
  )

  return (
    <MapContainer
      center={[32.3079, -64.7505]}
      zoom={12}
      minZoom={11}
      maxZoom={17}
      style={{ height: '100%', width: '100%', borderRadius: 14 }}
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {visible.map((c) => {
        const base: [number, number] =
          c.latitude != null && c.longitude != null
            ? [c.latitude, c.longitude]
            : jitter(PARISH_FALLBACK[c.parish] ?? [32.3079, -64.7505], c.id)
        const color = colourFor(c)
        return (
          <CircleMarker
            key={c.id}
            center={base}
            radius={c.severity === 'high' ? 10 : 7}
            pathOptions={{
              color,
              fillColor: color,
              fillOpacity: 0.85,
              weight: 2
            }}
          >
            <Popup>
              <div style={{ minWidth: 200 }}>
                <p
                  style={{
                    margin: 0,
                    fontWeight: 700,
                    color: 'var(--link)',
                    fontFamily: 'Syne, sans-serif'
                  }}
                >
                  {c.case_ref}
                </p>
                <p style={{ margin: '4px 0', fontSize: 12 }}>
                  <span className={`badge badge-${c.status}`}>{formatCaseLabel(c.status)}</span>{' '}
                  <span>
                    {formatCaseLabel(c.pest_type)} · {formatCaseLabel(c.severity)}
                  </span>
                </p>
                <p style={{ margin: '4px 0', fontSize: 12 }}>{c.address}</p>
                <p style={{ margin: '4px 0', fontSize: 11, color: '#5A7068' }}>
                  Inspector: {c.inspector?.full_name ?? 'Unassigned'}
                </p>
                <Link
                  to={`/cases?ref=${c.case_ref}`}
                  style={{
                    display: 'inline-block',
                    marginTop: 6,
                    fontSize: 12,
                    color: 'var(--link)',
                    fontWeight: 600
                  }}
                >
                  View Case →
                </Link>
              </div>
            </Popup>
          </CircleMarker>
        )
      })}
    </MapContainer>
  )
}
