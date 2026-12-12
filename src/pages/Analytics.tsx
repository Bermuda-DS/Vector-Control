import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import {
  differenceInHours,
  format,
  startOfDay,
  startOfWeek,
  startOfMonth,
  subDays,
  subMonths
} from 'date-fns'
import TrendChart from '../components/analytics/TrendChart'
import DistrictTable from '../components/analytics/DistrictTable'
import InventoryPanel from '../components/analytics/InventoryPanel'
import { useCases } from '../hooks/useCases'
import { getInventory, supabase } from '../lib/supabase'
import { formatCaseLabel } from '../lib/formatCaseLabel'
import type { Case, CaseStatus, CaseUpdate, InventoryItem, PestType } from '../types'
import { PARISHES } from '../types'

type Layer = 'both' | 'rat' | 'mosq'
type Tab = 'week' | 'month' | 'year'

export default function Analytics() {
  const { cases } = useCases()
  const [inventory, setInventory] = useState<InventoryItem[]>([])

  // case_updates fetched once on mount — used by sections A, B, C
  const [updates, setUpdates] = useState<CaseUpdate[]>([])

  useEffect(() => {
    ;(async () => {
      try {
        const { data, error } = await getInventory()
        if (error) console.error('[Analytics] inventory', error)
        setInventory((data ?? []) as InventoryItem[])
      } catch (e) {
        console.error('[Analytics] threw', e)
      }
    })()

    ;(async () => {
      try {
        const since = subDays(new Date(), 365).toISOString()
        const { data, error } = await supabase
          .from('case_updates')
          .select('*')
          .gte('created_at', since)
          .order('created_at', { ascending: true })
        if (error) console.error('[Analytics] case_updates', error)
        setUpdates((data ?? []) as CaseUpdate[])
      } catch (e) {
        console.error('[Analytics] case_updates threw', e)
      }
    })()
  }, [])

  return (
    <div className="space-y-6">
      <AnalyticsHeader cases={cases} />
      <AnalyticsDashboard cases={cases} updates={updates} inventory={inventory} />
    </div>
  )
}

export function AnalyticsDashboard({
  cases,
  updates,
  inventory
}: {
  cases: Case[]
  updates: CaseUpdate[]
  inventory: InventoryItem[]
}) {
  const [activeLayer, setActiveLayer] = useState<Layer>('both')
  const responseStats = useMemo(() => {
    const closed = cases.filter((c) => c.status === 'closed' && c.closed_at)
    const buckets = { sameDay: 0, in24: 0, in48: 0, over48: 0 }
    let totalHours = 0
    closed.forEach((c) => {
      const h = differenceInHours(new Date(c.closed_at!), new Date(c.created_at))
      totalHours += h
      if (h <= 24) buckets.sameDay++
      else if (h <= 48) buckets.in24++
      else if (h <= 72) buckets.in48++
      else buckets.over48++
    })
    const avgDays = closed.length ? Math.round((totalHours / closed.length / 24) * 10) / 10 : 0
    return { buckets, total: closed.length, avgDays }
  }, [cases])

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <TrendChart cases={cases} />
        <DistrictTable cases={cases} />
        <div className="card p-5">
          <h3 className="font-heading text-navy text-base mb-3">Response Time</h3>
          {responseStats.total === 0 ? (
            <p className="text-sm text-brand-muted">No closed cases yet.</p>
          ) : (
            <div className="space-y-2 text-sm">
              <Row label="≤ 24h" value={responseStats.buckets.sameDay} total={responseStats.total} color="#2E7D32" />
              <Row label="24–48h" value={responseStats.buckets.in24} total={responseStats.total} color="#007B6E" />
              <Row label="48–72h" value={responseStats.buckets.in48} total={responseStats.total} color="#E8A020" />
              <Row label="> 72h" value={responseStats.buckets.over48} total={responseStats.total} color="#C0392B" />
              <p className="text-xs text-brand-muted mt-3">
                Avg. days to close: <strong>{responseStats.avgDays}</strong>
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InventoryPanel items={inventory} />
        <div className="card p-5">
          <h3 className="font-heading text-navy text-base mb-3">Seasonal Snapshot</h3>
          <p className="text-sm text-brand-muted">
            Total cases on record: <strong>{cases.length}</strong>
          </p>
          <p className="text-sm text-brand-muted mt-1">
            Closed: <strong>{cases.filter((c) => c.status === 'closed').length}</strong>
          </p>
          <p className="text-sm text-brand-muted mt-1">
            Currently active: <strong>{cases.filter((c) => c.status !== 'closed').length}</strong>
          </p>
        </div>
      </div>

      <IncidentsOverTime cases={cases} updates={updates} />

      <ParishActivityMap
        cases={cases}
        updates={updates}
        activeLayer={activeLayer}
        setActiveLayer={setActiveLayer}
      />

      <ReturnVisitFrequency
        cases={cases}
        updates={updates}
        activeLayer={activeLayer}
      />
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────── */
/* Header + CSV export with filter panel                                    */
/* ──────────────────────────────────────────────────────────────────────── */

interface ExportFilters {
  start: string
  end: string
  parish: string
  pest: 'all' | PestType
  status: 'all' | CaseStatus
}

function AnalyticsHeader({ cases }: { cases: Case[] }) {
  const [open, setOpen] = useState(false)
  const [filters, setFilters] = useState<ExportFilters>({
    start: '',
    end: '',
    parish: 'all',
    pest: 'all',
    status: 'all'
  })
  const [busy, setBusy] = useState(false)

  async function download() {
    setBusy(true)
    try {
      let q = supabase
        .from('cases')
        .select('*, inspector:inspectors(*)')
        .order('created_at', { ascending: false })
      if (filters.start) q = q.gte('created_at', new Date(filters.start).toISOString())
      if (filters.end) {
        const end = new Date(filters.end)
        end.setHours(23, 59, 59, 999)
        q = q.lte('created_at', end.toISOString())
      }
      if (filters.parish !== 'all') q = q.eq('parish', filters.parish)
      if (filters.pest !== 'all') q = q.eq('pest_type', filters.pest)
      if (filters.status !== 'all') q = q.eq('status', filters.status)

      const { data, error } = await q
      if (error) {
        console.error('[Analytics] export', error)
        alert('Export failed: ' + error.message)
        return
      }
      const rows: (string | number)[][] = [[
        'case_ref', 'pest_type', 'severity', 'status', 'parish',
        'address', 'first_name', 'last_name', 'phone', 'inspector_name',
        'bait_boxes_installed', 'ovitraps_installed',
        'created_at', 'closed_at', 'days_to_close'
      ]]
      for (const c of (data ?? []) as Case[]) {
        const days = c.closed_at
          ? Math.round(((new Date(c.closed_at).getTime() - new Date(c.created_at).getTime()) / 86_400_000) * 10) / 10
          : ''
        rows.push([
          c.case_ref, formatCaseLabel(c.pest_type), formatCaseLabel(c.severity), formatCaseLabel(c.status), c.parish,
          c.address, c.first_name, c.last_name, c.phone,
          c.inspector?.full_name ?? '',
          c.bait_boxes_installed ?? 0,
          (c as unknown as { ovitraps_installed?: number }).ovitraps_installed ?? 0,
          c.created_at, c.closed_at ?? '', days
        ])
      }
      const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `vector-control-export-${format(new Date(), 'yyyy-MM-dd')}.csv`
      a.click()
      URL.revokeObjectURL(url)
      setOpen(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-navy text-xl">Analytics & Reporting</h2>
          <p className="text-xs text-brand-muted">
            All counts reflect the current dataset, including realtime updates.
          </p>
        </div>
        <button className="btn-primary text-xs" onClick={() => setOpen((v) => !v)}>
          Export CSV
        </button>
      </div>
      {open && (
        <div className="card p-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div>
              <label className="label">Start date</label>
              <input
                type="date"
                className="input"
                value={filters.start}
                onChange={(e) => setFilters({ ...filters, start: e.target.value })}
              />
            </div>
            <div>
              <label className="label">End date</label>
              <input
                type="date"
                className="input"
                value={filters.end}
                onChange={(e) => setFilters({ ...filters, end: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Parish</label>
              <select
                className="input"
                value={filters.parish}
                onChange={(e) => setFilters({ ...filters, parish: e.target.value })}
              >
                <option value="all">All Parishes</option>
                {PARISHES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Pest type</label>
              <select
                className="input"
                value={filters.pest}
                onChange={(e) => setFilters({ ...filters, pest: e.target.value as 'all' | PestType })}
              >
                <option value="all">All</option>
                <option value="rodent">Rodent</option>
                <option value="mosquito">Mosquito</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select
                className="input"
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as 'all' | CaseStatus })}
              >
                <option value="all">All</option>
                <option value="open">Open</option>
                <option value="active">Active</option>
                <option value="urgent">Urgent</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-3">
            <button className="btn-ghost text-xs" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button className="btn-primary text-xs" onClick={download} disabled={busy}>
              {busy ? 'Preparing…' : `Download ${cases.length ? '' : ''}`.trim() || 'Download'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function csvCell(v: string | number) {
  const s = String(v ?? '')
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

/* ──────────────────────────────────────────────────────────────────────── */
/* SECTION A — Incidents over time                                          */
/* ──────────────────────────────────────────────────────────────────────── */

function IncidentsOverTime({
  cases,
  updates
}: {
  cases: Case[]
  updates: CaseUpdate[]
}) {
  const [tab, setTab] = useState<Tab>('month')

  const data = useMemo(() => {
    const now = new Date()
    let buckets: { key: string; label: string; from: Date; to: Date }[] = []

    if (tab === 'week') {
      // 7 days, Mon..Sun ending today
      const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      for (let i = 6; i >= 0; i--) {
        const d = startOfDay(subDays(now, i))
        const to = new Date(d)
        to.setHours(23, 59, 59, 999)
        buckets.push({ key: d.toISOString(), label: dayLabels[d.getDay()], from: d, to })
      }
    } else if (tab === 'month') {
      // 4 weeks ending now
      for (let i = 3; i >= 0; i--) {
        const start = startOfWeek(subDays(now, i * 7), { weekStartsOn: 1 })
        const end = new Date(start)
        end.setDate(start.getDate() + 6)
        end.setHours(23, 59, 59, 999)
        buckets.push({ key: start.toISOString(), label: `Wk ${4 - i}`, from: start, to: end })
      }
    } else {
      // 12 months
      const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      for (let i = 11; i >= 0; i--) {
        const start = startOfMonth(subMonths(now, i))
        const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999)
        buckets.push({ key: start.toISOString(), label: monthLabels[start.getMonth()], from: start, to: end })
      }
    }

    return buckets.map((b) => {
      const inBucket = (iso: string) => {
        const t = new Date(iso).getTime()
        return t >= b.from.getTime() && t <= b.to.getTime()
      }
      const rodent = cases.filter((c) => c.pest_type === 'rodent' && inBucket(c.created_at)).length
      const mosq = cases.filter((c) => c.pest_type === 'mosquito' && inBucket(c.created_at)).length
      const visits = updates.filter(
        (u) =>
          (u.update_type === 'inspection' ||
            u.update_type === 'bait_placed' ||
            u.update_type === 'ovitrap_placed') &&
          inBucket(u.created_at)
      ).length
      return { label: b.label, rodent, mosq, visits }
    })
  }, [tab, cases, updates])

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-brand-border pb-3 mb-4">
        <div>
          <h3 className="font-heading text-navy text-base">Incidents over time</h3>
          <p className="text-xs text-brand-muted">Reports submitted and inspector return visits</p>
        </div>
        <div className="flex gap-1 print:hidden">
          {(['week', 'month', 'year'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="text-xs px-3 py-1 rounded-md transition-colors capitalize"
              style={
                tab === t
                  ? { background: 'var(--color-action-primary)', color: 'white' }
                  : { background: 'transparent', color: 'var(--color-ink-secondary)' }
              }
            >
              {t}
            </button>
          ))}
        </div>
        <p className="hidden print:block text-xs text-brand-muted">Period: {tab}</p>
      </div>

      <div className="flex items-center gap-4 mb-2 text-xs text-brand-muted">
        <LegendItem color="#8B4513" label="Rodent reports" />
        <LegendItem color="#1976D2" label="Mosquito reports" />
        <LegendItem color="#2E7D32" label="Inspector visits" dashed />
      </div>

      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5A7068' }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5A7068' }} />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid #D0DDD8' }}
            formatter={(v: number, name: string) => {
              const labels: Record<string, string> = {
                rodent: 'Rodent reports',
                mosq: 'Mosquito reports',
                visits: 'Inspector visits'
              }
              return [v, labels[name] ?? name]
            }}
          />
          <Line type="monotone" dataKey="rodent" stroke="#8B4513" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="mosq" stroke="#1976D2" strokeWidth={2} dot={false} />
          <Line
            type="monotone"
            dataKey="visits"
            stroke="#2E7D32"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
      <table className="hidden print:table w-full text-xs mt-3">
        <thead><tr><th className="text-left">Period</th><th className="text-right">Rodent reports</th><th className="text-right">Mosquito reports</th><th className="text-right">Inspector visits</th></tr></thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={`${row.label}-${i}`}>
              <td>{row.label}</td><td className="text-right">{row.rodent}</td><td className="text-right">{row.mosq}</td><td className="text-right">{row.visits}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LegendItem({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2">
      {dashed ? (
        <span style={{ borderTop: `2px dashed ${color}`, height: 0, width: 14, display: 'inline-block' }} />
      ) : (
        <span style={{ background: color, width: 12, height: 3, borderRadius: 2, display: 'inline-block' }} />
      )}
      <span>{label}</span>
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────── */
/* SECTION B — Parish activity map + breakdown                              */
/* ──────────────────────────────────────────────────────────────────────── */

interface ParishStat {
  parish: string
  rat: number
  mosq: number
  total: number
  visits30: number
}

const PARISH_SHAPES: {
  name: string
  label: string
  path: string
  labelX: number
  labelY: number
}[] = [
  { name: 'Sandys',       label: 'Sandys',   path: 'M 20 175 L 100 170 L 100 240 L 25 245 Z', labelX: 40, labelY: 210 },
  { name: 'Southampton',  label: "S'ton",    path: 'M 100 170 L 170 160 L 170 230 L 100 240 Z', labelX: 118, labelY: 200 },
  { name: 'Warwick',      label: 'Warwick',  path: 'M 170 160 L 235 150 L 235 220 L 170 230 Z', labelX: 185, labelY: 190 },
  { name: 'Paget',        label: 'Paget',    path: 'M 235 150 L 305 140 L 305 210 L 235 220 Z', labelX: 252, labelY: 180 },
  { name: 'Pembroke',     label: 'Pembroke', path: 'M 240 75 L 330 70 L 330 135 L 280 145 L 240 135 Z', labelX: 260, labelY: 108 },
  { name: 'Devonshire',   label: 'Devon.',   path: 'M 305 130 L 380 125 L 380 195 L 305 200 Z', labelX: 318, labelY: 165 },
  { name: 'Smiths',       label: 'Smiths',   path: 'M 380 110 L 450 105 L 450 180 L 380 185 Z', labelX: 393, labelY: 148 },
  { name: 'Hamilton',     label: 'Ham. P.',  path: 'M 450 90 L 525 80 L 525 155 L 450 165 Z', labelX: 462, labelY: 125 },
  { name: "St. George's", label: 'St. G.',   path: 'M 525 55 L 590 50 L 590 130 L 525 135 Z', labelX: 540, labelY: 95 }
]

const PRIORITY_LABELS = ['None', 'Low', 'Medium', 'High', 'Critical']
const COMBINED_RAMP = ['#C8D8BE', '#2E7D32', '#E8A020', '#E8621A', '#C0392B']
const RAT_RAMP      = ['#C8D8BE', '#A0622A', '#8B4513', '#6B3010', '#4A1A08']
const MOSQ_RAMP     = ['#C8D8BE', '#90CAF9', '#42A5F5', '#1976D2', '#0D47A1']

function tier(n: number): number {
  if (n === 0) return 0
  if (n <= 2) return 1
  if (n <= 5) return 2
  if (n <= 8) return 3
  return 4
}

function ParishActivityMap({
  cases,
  updates,
  activeLayer,
  setActiveLayer
}: {
  cases: Case[]
  updates: CaseUpdate[]
  activeLayer: Layer
  setActiveLayer: (l: Layer) => void
}) {
  const [hover, setHover] = useState<{ parish: string; x: number; y: number } | null>(null)

  const stats: Record<string, ParishStat> = useMemo(() => {
    // Map case_id → parish for visit lookups
    const caseParish = new Map<string, string>()
    for (const c of cases) caseParish.set(c.id, c.parish)

    const thirtyAgo = subDays(new Date(), 30).getTime()
    const visitsByParish = new Map<string, number>()
    for (const u of updates) {
      if (
        u.update_type !== 'inspection' &&
        u.update_type !== 'bait_placed' &&
        u.update_type !== 'ovitrap_placed'
      ) continue
      if (new Date(u.created_at).getTime() < thirtyAgo) continue
      const p = caseParish.get(u.case_id)
      if (!p) continue
      visitsByParish.set(p, (visitsByParish.get(p) ?? 0) + 1)
    }

    const out: Record<string, ParishStat> = {}
    for (const p of PARISHES) {
      const open = cases.filter((c) => c.parish === p && c.status !== 'closed')
      const rat = open.filter((c) => c.pest_type === 'rodent').length
      const mosq = open.filter((c) => c.pest_type === 'mosquito').length
      out[p] = { parish: p, rat, mosq, total: rat + mosq, visits30: visitsByParish.get(p) ?? 0 }
    }
    return out
  }, [cases, updates])

  const sortedParishes = useMemo(() => {
    const arr = [...PARISHES]
    arr.sort((a, b) => {
      const sa = stats[a], sb = stats[b]
      if (activeLayer === 'rat') return sb.rat - sa.rat
      if (activeLayer === 'mosq') return sb.mosq - sa.mosq
      return sb.total - sa.total
    })
    return arr
  }, [stats, activeLayer])

  const maxRat = Math.max(1, ...Object.values(stats).map((s) => s.rat))
  const maxMosq = Math.max(1, ...Object.values(stats).map((s) => s.mosq))

  function fillFor(parish: string): string {
    const s = stats[parish]
    if (!s) return COMBINED_RAMP[0]
    if (activeLayer === 'rat') return RAT_RAMP[tier(s.rat)]
    if (activeLayer === 'mosq') return MOSQ_RAMP[tier(s.mosq)]
    return COMBINED_RAMP[tier(s.total)]
  }

  function priorityLabel(parish: string): { label: string; color: string } {
    const s = stats[parish]
    const t = tier(activeLayer === 'rat' ? s.rat : activeLayer === 'mosq' ? s.mosq : s.total)
    return { label: PRIORITY_LABELS[t], color: COMBINED_RAMP[t] }
  }

  return (
    <div className="card p-5 report-map">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-brand-border pb-3 mb-4">
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <LayerBtn current={activeLayer} value="both" onClick={setActiveLayer} label="All activity" color="var(--color-action-primary)" />
          <LayerBtn current={activeLayer} value="rat" onClick={setActiveLayer} label="Rodents only" color="#8B4513" />
          <LayerBtn current={activeLayer} value="mosq" onClick={setActiveLayer} label="Mosquitoes only" color="#1976D2" />
        </div>
        <p className="hidden print:block text-xs text-brand-muted">
          Layer: {activeLayer === 'both' ? 'All activity' : activeLayer === 'rat' ? 'Rodents only' : 'Mosquitoes only'}
        </p>
        <div className="text-right">
          <h3 className="font-heading text-navy text-base">Parish activity map</h3>
          <p className="text-xs text-brand-muted print:hidden">Open cases by parish — hover for detail</p>
          <p className="hidden print:block text-xs text-brand-muted">Open cases and visits by parish</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Map — 60% width */}
        <div className="lg:col-span-3 relative">
          <svg viewBox="0 0 600 320" width="100%" style={{ background: 'var(--color-canvas)', borderRadius: 8 }}>
            {PARISH_SHAPES.map((p) => (
              <g key={p.name}>
                <path
                  d={p.path}
                  fill={fillFor(p.name)}
                  stroke="rgba(255,255,255,0.6)"
                  strokeWidth={1.5}
                  style={{ cursor: 'pointer', transition: 'fill 0.2s' }}
                  onMouseEnter={(e) => {
                    const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect()
                    const parentRect = (e.currentTarget.ownerSVGElement!.parentElement as HTMLElement).getBoundingClientRect()
                    setHover({
                      parish: p.name,
                      x: rect.left - parentRect.left + (p.labelX / 600) * rect.width,
                      y: rect.top - parentRect.top + (p.labelY / 320) * rect.height
                    })
                  }}
                  onMouseLeave={() => setHover(null)}
                />
                <text
                  x={p.labelX}
                  y={p.labelY}
                  fill="#FFFFFF"
                  fontSize={8}
                  fontFamily="sans-serif"
                  pointerEvents="none"
                  textAnchor="middle"
                >
                  {p.label}
                </text>
              </g>
            ))}
          </svg>

          {/* Tooltip */}
          {hover && stats[hover.parish] && (
            <div
              className="absolute z-10 pointer-events-none bg-white shadow-lg border border-brand-border rounded-md p-2"
              style={{
                left: Math.min(hover.x + 8, 400),
                top: Math.max(hover.y - 60, 4),
                fontSize: 12,
                minWidth: 170
              }}
            >
              <div className="font-bold text-navy text-[13px] mb-1">{hover.parish}</div>
              <div className="text-brand-muted">Rodent cases: {stats[hover.parish].rat}</div>
              <div className="text-brand-muted">Mosquito cases: {stats[hover.parish].mosq}</div>
              <div className="text-brand-muted">Inspector visits (30d): {stats[hover.parish].visits30}</div>
              <div className="mt-1">
                Priority:{' '}
                <span style={{ color: priorityLabel(hover.parish).color, fontWeight: 600 }}>
                  {priorityLabel(hover.parish).label}
                </span>
              </div>
            </div>
          )}

          {/* Legend */}
          <div
            className="absolute bg-white shadow-sm border border-brand-border"
            style={{ bottom: 8, right: 8, borderRadius: 8, padding: '8px 12px' }}
          >
            {[
              { l: 'Critical (9+)', c: COMBINED_RAMP[4] },
              { l: 'High (6–8)',    c: COMBINED_RAMP[3] },
              { l: 'Medium (3–5)',  c: COMBINED_RAMP[2] },
              { l: 'Low (1–2)',     c: COMBINED_RAMP[1] },
              { l: 'None',          c: COMBINED_RAMP[0] }
            ].map((row) => (
              <div key={row.l} className="flex items-center gap-2" style={{ fontSize: 10, marginBottom: 2 }}>
                <span style={{ background: row.c, width: 16, height: 10, borderRadius: 2, display: 'inline-block' }} />
                <span className="text-brand-muted">{row.l}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Breakdown — 40% width */}
        <div className="lg:col-span-2 space-y-[6px]">
          {sortedParishes.map((p) => {
            const s = stats[p]
            return (
              <div key={p}>
                <div className="text-[13px] text-brand-text truncate" style={{ maxWidth: 90 }}>{p}</div>
                {(activeLayer === 'both' || activeLayer === 'rat') && (
                  <BreakdownBar value={s.rat} max={maxRat} color="#8B4513" />
                )}
                {(activeLayer === 'both' || activeLayer === 'mosq') && (
                  <BreakdownBar value={s.mosq} max={maxMosq} color="#1976D2" />
                )}
              </div>
            )
          })}
        </div>
      </div>
      <table className="hidden print:table w-full text-xs mt-4">
        <thead><tr><th className="text-left">Parish</th><th className="text-right">Open rodent</th><th className="text-right">Open mosquito</th><th className="text-right">Visits (30 days)</th><th className="text-right">Priority</th></tr></thead>
        <tbody>
          {sortedParishes.map((parish) => (
            <tr key={parish}>
              <td>{parish}</td><td className="text-right">{stats[parish].rat}</td><td className="text-right">{stats[parish].mosq}</td>
              <td className="text-right">{stats[parish].visits30}</td><td className="text-right">{priorityLabel(parish).label}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LayerBtn({
  current,
  value,
  onClick,
  label,
  color
}: {
  current: Layer
  value: Layer
  onClick: (l: Layer) => void
  label: string
  color: string
}) {
  const active = current === value
  return (
    <button
      onClick={() => onClick(value)}
      className="text-xs px-3 py-1 rounded-md transition-colors"
      style={
        active
          ? { background: color, color: 'white' }
          : { background: 'transparent', color: 'var(--color-ink-secondary)', border: '1px solid var(--color-border)' }
      }
    >
      {label}
    </button>
  )
}

function BreakdownBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max ? (value / max) * 100 : 0
  return (
    <div className="flex items-center gap-2 mt-1">
      <div className="flex-1 bg-brand-bg rounded-full overflow-hidden" style={{ height: 5 }}>
        <div style={{ width: `${pct}%`, background: color, height: '100%', borderRadius: 3 }} />
      </div>
      <span className="text-[12px] text-brand-muted" style={{ minWidth: 16, textAlign: 'right' }}>
        {value}
      </span>
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────── */
/* SECTION C — Return visit frequency                                       */
/* ──────────────────────────────────────────────────────────────────────── */

const PARISH_SHORT: Record<string, string> = {
  Sandys: 'Sandys',
  Southampton: "S'ton",
  Warwick: 'Warwick',
  Paget: 'Paget',
  Pembroke: 'Pembroke',
  Devonshire: 'Devon.',
  Smiths: 'Smiths',
  Hamilton: 'Ham. P.',
  "St. George's": 'St. G.'
}

function ReturnVisitFrequency({
  cases,
  updates,
  activeLayer
}: {
  cases: Case[]
  updates: CaseUpdate[]
  activeLayer: Layer
}) {
  const data = useMemo(() => {
    const ninetyAgo = subDays(new Date(), 90).getTime()
    const visitsByCase = new Map<string, number>()
    for (const u of updates) {
      if (
        u.update_type !== 'inspection' &&
        u.update_type !== 'bait_placed' &&
        u.update_type !== 'ovitrap_placed'
      ) continue
      visitsByCase.set(u.case_id, (visitsByCase.get(u.case_id) ?? 0) + 1)
    }

    type Agg = { sum: number; n: number }
    const grouped = new Map<string, { rat: Agg; mosq: Agg }>()
    for (const p of PARISHES) grouped.set(p, { rat: { sum: 0, n: 0 }, mosq: { sum: 0, n: 0 } })

    for (const c of cases) {
      if (c.status !== 'closed' || !c.closed_at) continue
      if (new Date(c.closed_at).getTime() < ninetyAgo) continue
      const v = visitsByCase.get(c.id) ?? 0
      const g = grouped.get(c.parish)
      if (!g) continue
      const slot = c.pest_type === 'rodent' ? g.rat : g.mosq
      slot.sum += v
      slot.n += 1
    }

    const rows = PARISHES.map((p) => {
      const g = grouped.get(p)!
      return {
        parish: PARISH_SHORT[p] ?? p,
        rat: g.rat.n ? Math.round((g.rat.sum / g.rat.n) * 10) / 10 : 0,
        mosq: g.mosq.n ? Math.round((g.mosq.sum / g.mosq.n) * 10) / 10 : 0,
        hasData: g.rat.n + g.mosq.n > 0
      }
    })
    return rows
  }, [cases, updates])

  const hasAny = data.some((d) => d.hasData)

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-brand-border pb-3 mb-4">
        <div>
          <h3 className="font-heading text-navy text-base">Average inspector visits per case</h3>
          <p className="text-xs text-brand-muted">
            Closed cases in the last 90 days. Target: under 4 visits.
          </p>
        </div>
      </div>

      {!hasAny ? (
        <p className="text-sm text-brand-muted italic py-8 text-center">
          No closed cases yet. This chart will populate as cases are resolved.
        </p>
      ) : (
        <>
          <div className="flex items-center gap-4 mb-2 text-xs text-brand-muted">
            {(activeLayer === 'both' || activeLayer === 'rat') && (
              <LegendItem color="#8B4513" label="Rodent visits" />
            )}
            {(activeLayer === 'both' || activeLayer === 'mosq') && (
              <LegendItem color="#1976D2" label="Mosquito visits" />
            )}
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" vertical={false} />
              <XAxis dataKey="parish" tick={{ fontSize: 11, fill: '#5A7068' }} />
              <YAxis
                domain={[0, 6.5]}
                ticks={[0, 1, 2, 3, 4, 5, 6]}
                tick={{ fontSize: 11, fill: '#5A7068' }}
                tickFormatter={(v) => v.toFixed(1)}
              />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid #D0DDD8' }}
                formatter={(v: number, name: string) => {
                  const labels: Record<string, string> = { rat: 'Rodent avg', mosq: 'Mosquito avg' }
                  return [v, labels[name] ?? name]
                }}
              />
              <ReferenceLine
                y={4}
                stroke="#C0392B"
                strokeDasharray="6 3"
                label={{ value: 'target (4)', position: 'insideTopRight', fontSize: 11, fill: '#C0392B' }}
              />
              {(activeLayer === 'both' || activeLayer === 'rat') && (
                <Bar dataKey="rat" fill="#8B4513" barSize={14} radius={[4, 4, 0, 0]} />
              )}
              {(activeLayer === 'both' || activeLayer === 'mosq') && (
                <Bar dataKey="mosq" fill="#1976D2" barSize={14} radius={[4, 4, 0, 0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
          <table className="hidden print:table w-full text-xs mt-3">
            <thead><tr><th className="text-left">Parish</th><th className="text-right">Rodent average</th><th className="text-right">Mosquito average</th></tr></thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.parish}>
                  <td>{row.parish}</td><td className="text-right">{row.rat}</td><td className="text-right">{row.mosq}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}

/* ──────────────────────────────────────────────────────────────────────── */

function Row({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return (
    <div>
      <div className="flex justify-between text-xs text-brand-muted">
        <span>{label}</span>
        <span>{pct}% ({value})</span>
      </div>
      <div className="h-2 bg-brand-bg rounded-full overflow-hidden">
        <div className="h-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  )
}
