import { FormEvent, useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import type { Case, TrapInstallation } from '../../types'

interface Props {
  caseItem: Case
  onUpdated: (caseItem: Case) => void
}

const INSTALL_TYPES = [
  { value: 'bait_box', label: 'Bait box', singular: 'bait box', plural: 'bait boxes' },
  { value: 'ovitrap', label: 'Ovitrap', singular: 'ovitrap', plural: 'ovitraps' },
  { value: 'rebate_box', label: 'Rebate box', singular: 'rebate box', plural: 'rebate boxes' },
  { value: 'rebate_ovitrap', label: 'Rebate ovitraps', singular: 'rebate ovitrap', plural: 'rebate ovitraps' }
] as const

export default function TrapInstallations({ caseItem, onUpdated }: Props) {
  const [installations, setInstallations] = useState<TrapInstallation[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [trapType, setTrapType] = useState<TrapInstallation['trap_type']>('bait_box')
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [location, setLocation] = useState('')
  const [quantity, setQuantity] = useState('')
  const [saving, setSaving] = useState(false)
  const isRebate = trapType === 'rebate_box' || trapType === 'rebate_ovitrap'

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError(null)
    ;(async () => {
      try {
        const { data, error } = await supabase
          .from('trap_installations')
          .select('*')
          .eq('case_id', caseItem.id)
          .order('installation_date', { ascending: false })
          .order('created_at', { ascending: false })
        if (!active) return
        if (error) {
          setLoadError(error.message)
        } else {
          setInstallations((data ?? []) as TrapInstallation[])
        }
      } catch (error) {
        if (active) setLoadError(error instanceof Error ? error.message : 'Unexpected error')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [caseItem.id])

  async function addInstallation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const count = Number(quantity)
    if (!location.trim() || !Number.isInteger(count) || count < 1 || count > 2147483647) {
      toast.error('Enter a location and a valid number of traps.')
      return
    }
    setSaving(true)
    let saved = false
    try {
      const { data, error } = await supabase
        .from('trap_installations')
        .insert({
          case_id: caseItem.id,
          trap_type: trapType,
          installation_date: date,
          location: location.trim(),
          quantity: count
        })
        .select()
        .single()
      if (error) {
        toast.error(`Could not confirm the installation was saved: ${error.message}. Reopen the case to check before retrying.`)
        return
      }

      saved = true
      setInstallations((current) =>
        [data as TrapInstallation, ...current].sort(
          (a, b) => b.installation_date.localeCompare(a.installation_date) ||
            b.created_at.localeCompare(a.created_at)
        )
      )
      setQuantity('')
      setLocation('')

      const { data: updatedCase, error: caseError } = await supabase
        .from('cases')
        .select('*, inspector:inspectors(*)')
        .eq('id', caseItem.id)
        .single()
      if (caseError) {
        toast.error(`Installation saved, but case totals could not be refreshed: ${caseError.message}`)
      } else {
        onUpdated(updatedCase as Case)
        toast.success('Installation recorded')
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected error'
      toast.error(saved
        ? `Installation saved, but case totals could not be refreshed: ${message}`
        : `Could not confirm the installation was saved: ${message}. Reopen the case to check before retrying.`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <h4 className="label">Trap installations and rebates</h4>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="card p-3">
          <p className="text-xs text-brand-muted">Bait boxes installed</p>
          <p className="font-heading text-navy text-xl">{caseItem.bait_boxes_installed ?? 0}</p>
        </div>
        <div className="card p-3">
          <p className="text-xs text-brand-muted">Ovitraps installed</p>
          <p className="font-heading text-navy text-xl">{caseItem.ovitraps_installed ?? 0}</p>
        </div>
      </div>

      <form onSubmit={addInstallation} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-sm">
            <span className="label">Install type</span>
            <select
              className="input"
              value={trapType}
              onChange={(e) => {
                const selected = INSTALL_TYPES.find((type) => type.value === e.target.value)
                if (selected) setTrapType(selected.value)
              }}
            >
              {INSTALL_TYPES.map((type) => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="label">{isRebate ? 'Rebate date' : 'Installation date'}</span>
            <input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="text-sm">
            <span className="label">{isRebate ? 'Number rebated' : 'Number installed'}</span>
            <input className="input" type="number" min="1" max="2147483647" step="1" required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </label>
          <label className="text-sm">
            <span className="label">Location</span>
            <input className="input" type="text" required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. behind the house" />
          </label>
        </div>
        <button type="submit" className="btn-primary text-xs" disabled={saving || loading || !!loadError}>
          {saving ? 'Saving…' : isRebate ? 'Record rebate' : 'Record installation'}
        </button>
      </form>

      <div className="mt-4">
        <p className="label">Installation and rebate history</p>
        {loading ? (
          <p className="text-sm text-brand-muted">Loading installations…</p>
        ) : loadError ? (
          <p className="text-sm text-red-600" role="alert">
            Could not load installations: {loadError}. Close and reopen the case to retry.
          </p>
        ) : installations.length === 0 ? (
          <p className="text-sm text-brand-muted">No installation records yet.</p>
        ) : (
          <ul className="space-y-2">
            {installations.map((installation) => (
              <li key={installation.id} className="text-sm border-l-2 border-teal pl-3 py-1">
                <p className="text-xs text-brand-muted">
                  {format(parseISO(installation.installation_date), 'd MMM yyyy')}
                </p>
                <p>
                  {installation.quantity}{' '}
                  {INSTALL_TYPES.find((type) => type.value === installation.trap_type)?.[
                    installation.quantity === 1 ? 'singular' : 'plural'
                  ] ?? installation.trap_type} — {installation.location}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
