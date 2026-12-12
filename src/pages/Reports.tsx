import { useEffect, useMemo, useState } from 'react'
import { format, subDays } from 'date-fns'
import { AnalyticsDashboard } from './Analytics'
import { getInventory, supabase } from '../lib/supabase'
import { formatCaseLabel } from '../lib/formatCaseLabel'
import { PARISHES } from '../types'
import type { Case, CaseStatus, CaseUpdate, InventoryItem, Parish, PestType } from '../types'

type ReportType = 'all' | PestType | 'analytics'

const REPORT_LABELS: Record<ReportType, string> = {
  all: 'All cases',
  rodent: 'Rodent cases',
  mosquito: 'Mosquito cases',
  analytics: 'Analytics'
}

interface ReportData {
  cases: Case[]
  updates: CaseUpdate[]
  inventory: InventoryItem[]
  generatedAt: Date
}

async function collectPages<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{
    data: T[] | null
    count: number | null
    error: { message: string } | null
  }>
): Promise<T[]> {
  const rows: T[] = []
  while (true) {
    const { data, count, error } = await fetchPage(rows.length, rows.length + 499)
    if (error) throw new Error(error.message)
    if (!data || count === null) throw new Error('The report data could not be counted.')
    rows.push(...data)
    if (rows.length >= count) return rows
    if (data.length === 0) throw new Error('The report data could not be loaded completely.')
  }
}

async function loadReportData(includeAnalytics: boolean): Promise<ReportData> {
  const casesPromise = collectPages<Case>((from, to) =>
    supabase.from('cases')
      .select('*, inspector:inspectors(*)', { count: 'exact' })
      .order('id')
      .range(from, to)
  )

  if (!includeAnalytics) {
    return { cases: await casesPromise, updates: [], inventory: [], generatedAt: new Date() }
  }

  const since = subDays(new Date(), 365).toISOString()
  const updatesPromise = collectPages<CaseUpdate>((from, to) =>
    supabase.from('case_updates')
      .select('*', { count: 'exact' })
      .gte('created_at', since)
      .order('id')
      .range(from, to)
  )
  const [cases, updates, inventoryResult] = await Promise.all([
    casesPromise,
    updatesPromise,
    getInventory()
  ])
  if (inventoryResult.error) throw new Error(inventoryResult.error.message)
  if (!inventoryResult.data) throw new Error('Inventory data could not be loaded.')
  return {
    cases,
    updates,
    inventory: inventoryResult.data as InventoryItem[],
    generatedAt: new Date()
  }
}

export default function Reports() {
  const [reportType, setReportType] = useState<ReportType>('all')
  const [parish, setParish] = useState<Parish | 'all'>('all')
  const [status, setStatus] = useState<CaseStatus | 'all'>('all')
  const [data, setData] = useState<ReportData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setData(null)
    setError(null)
    loadReportData(reportType === 'analytics').then(
      (result) => { if (active) setData(result) },
      (reason: unknown) => {
        console.error('[Reports] Unable to load report', reason)
        if (active) setError(reason instanceof Error ? reason.message : 'Unable to load report data.')
      }
    )
    return () => { active = false }
  }, [reportType, attempt])

  const cases = useMemo(() => {
    if (!data) return []
    return data.cases
      .filter((c) =>
        (parish === 'all' || c.parish === parish) &&
        (status === 'all' || c.status === status) &&
        (reportType === 'all' || reportType === 'analytics' || c.pest_type === reportType)
      )
      .slice()
      .sort((a, b) =>
        a.parish.localeCompare(b.parish) ||
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime() ||
        a.case_ref.localeCompare(b.case_ref)
      )
  }, [data, parish, reportType, status])

  const updates = useMemo(() => {
    const caseIds = new Set(cases.map((c) => c.id))
    return data?.updates.filter((update) => caseIds.has(update.case_id)) ?? []
  }, [cases, data])

  return (
    <div className="space-y-5">
      <div className="card p-5 report-controls">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <label htmlFor="report-type" className="label">Choose a report</label>
            <select
              id="report-type"
              className="input"
              value={reportType}
              onChange={(e) => {
                const type = e.target.value as ReportType
                setData(null)
                setError(null)
                setReportType(type)
              }}
            >
              {(Object.keys(REPORT_LABELS) as ReportType[]).map((type) => (
                <option key={type} value={type}>{REPORT_LABELS[type]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="report-parish-filter" className="label">Parish</label>
            <select
              id="report-parish-filter"
              className="input"
              value={parish}
              onChange={(e) => setParish(e.target.value as Parish | 'all')}
            >
              <option value="all">All parishes</option>
              {PARISHES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="report-status-filter" className="label">Status</label>
            <select
              id="report-status-filter"
              className="input"
              value={status}
              onChange={(e) => setStatus(e.target.value as CaseStatus | 'all')}
            >
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="active">Active</option>
              <option value="urgent">Urgent</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <button type="button" className="btn-primary" disabled={!data || !!error} onClick={() => window.print()}>
            Print / Save as PDF
          </button>
        </div>
        <p className="text-sm text-brand-muted mt-3">
          Reports contain personal information. Choose “Save as PDF” in the print dialog and handle the file securely.
        </p>
      </div>

      {error && (
        <div role="alert" className="card p-4 border-l-4 border-brand-red">
          <p>Unable to prepare the report: {error}</p>
          <button className="btn-ghost mt-3" onClick={() => setAttempt((n) => n + 1)}>Retry</button>
        </div>
      )}
      {!data && !error && <p role="status" className="text-sm text-brand-muted">Preparing report…</p>}
      {data && (
        <article className="print-report">
          <header className="report-heading">
            <p className="report-government">Government of Bermuda</p>
            <p className="text-sm">Department of Health · Environmental Health Unit</p>
            <h1 className="font-heading text-2xl mt-3">{REPORT_LABELS[reportType]} report</h1>
            <p className="text-sm mt-1">
              Prepared {format(data.generatedAt, 'd MMM yyyy, HH:mm')} · {cases.length} {cases.length === 1 ? 'case' : 'cases'}
            </p>
            <p className="text-sm mt-1">
              Parish: {parish === 'all' ? 'All parishes' : parish} · Status: {status === 'all' ? 'All statuses' : formatCaseLabel(status)}
            </p>
            <p className="text-xs mt-1">Confidential · Contains personal information</p>
          </header>

          {reportType === 'analytics' && (
            <section className="report-analytics">
              <p className="text-sm text-brand-muted mb-4">
                Case metrics reflect the selected filters. Inventory is island-wide and is not filtered.
              </p>
              <AnalyticsDashboard cases={cases} updates={updates} inventory={data.inventory} />
              <h2 className="font-heading text-xl mt-8 mb-4">Case details</h2>
              <p className="text-sm text-brand-muted mb-4">
                Matching cases, including the fields in the CSV export, grouped by parish and ordered by submission date.
              </p>
            </section>
          )}
          <CaseReport cases={cases} />
        </article>
      )}
    </div>
  )
}

function displayDate(value: string | null | undefined): string {
  if (!value) return 'Not recorded'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : format(date, 'd MMM yyyy, HH:mm')
}

function CaseReport({ cases }: { cases: Case[] }) {
  if (!cases.length) return <p className="text-sm">No cases found for this report.</p>
  let previousParish = ''
  return (
    <div className="report-cases">
      {cases.map((c) => {
        const showParish = c.parish !== previousParish
        previousParish = c.parish
        const days = c.closed_at
          ? Math.round((new Date(c.closed_at).getTime() - new Date(c.created_at).getTime()) / 86_400_000 * 10) / 10
          : null
        const fields: [string, string | number][] = [
          ['Pest type', formatCaseLabel(c.pest_type)],
          ['Severity', formatCaseLabel(c.severity)],
          ['Status', formatCaseLabel(c.status)],
          ['Submitted', displayDate(c.created_at)],
          ['Address', c.address],
          ['Parish', c.parish],
          ['Property type', c.property_type || 'Not recorded'],
          ['Name', `${c.first_name} ${c.last_name}`],
          ['Phone', c.phone],
          ['Email', c.email || 'Not recorded'],
          ['Inspector', c.inspector?.full_name || 'Unassigned'],
          ['Inspector ID', c.inspector_id || 'Not assigned'],
          ['Rental property', c.is_rental == null ? 'Not recorded' : c.is_rental ? 'Yes' : 'No'],
          ['Pets or young children', c.has_pets_children == null ? 'Not recorded' : c.has_pets_children ? 'Yes' : 'No'],
          ['Previous report', c.previous_case == null ? 'Not recorded' : c.previous_case ? 'Yes' : 'No'],
          ['Bait boxes installed', c.bait_boxes_installed ?? 'Not recorded'],
          ['Ovitraps installed', c.ovitraps_installed ?? 'Not recorded'],
          ['Latitude', c.latitude ?? 'Not recorded'],
          ['Longitude', c.longitude ?? 'Not recorded'],
          ['Last updated', displayDate(c.updated_at)],
          ['Closed', displayDate(c.closed_at)],
          ['Days to close', days ?? 'Not closed'],
          ['Case ID', c.id]
        ]
        return (
          <section key={c.id} className="report-case-section">
            {showParish && <h2 className="report-parish">{c.parish}</h2>}
            <article className="report-case">
              <h3 className="font-heading text-base">{c.case_ref}</h3>
              <dl className="report-case-fields">
                {fields.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
                <div className="report-description">
                  <dt>Description</dt>
                  <dd>{c.description || 'Not recorded'}</dd>
                </div>
              </dl>
            </article>
          </section>
        )
      })}
    </div>
  )
}
