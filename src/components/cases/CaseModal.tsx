import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { supabase, updateCaseStatus } from '../../lib/supabase'
import type { Case, CaseStatus, CaseUpdate, Inspector } from '../../types'

interface CaseModalProps {
  caseItem: Case
  inspectors: Inspector[]
  onClose: () => void
  onUpdated: (c: Case) => void
}

const STATUSES: CaseStatus[] = ['open', 'active', 'urgent', 'closed']

export default function CaseModal({
  caseItem,
  inspectors,
  onClose,
  onUpdated
}: CaseModalProps) {
  const [updates, setUpdates] = useState<CaseUpdate[]>([])
  const [note, setNote] = useState('')
  const [savingStatus, setSavingStatus] = useState<CaseStatus | null>(null)
  const [assigning, setAssigning] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const { data, error } = await supabase
          .from('case_updates')
          .select('*, inspector:inspectors(*)')
          .eq('case_id', caseItem.id)
          .order('created_at', { ascending: false })
        if (!active) return
        if (error) console.error('[CaseModal] updates', error)
        setUpdates((data ?? []) as CaseUpdate[])
      } catch (e) {
        console.error('[CaseModal] threw', e)
      }
    })()
    return () => {
      active = false
    }
  }, [caseItem.id])

  async function changeStatus(status: CaseStatus) {
    setSavingStatus(status)
    try {
      const inspectorId = caseItem.inspector_id ?? inspectors[0]?.id
      if (!inspectorId) {
        toast.error('Assign an inspector first.')
        return
      }
      const { data, error } = await updateCaseStatus(
        caseItem.id,
        status,
        inspectorId,
        note || undefined
      )
      if (error) {
        toast.error(error.message)
        return
      }
      if (data) onUpdated(data as Case)
      toast.success(`Status updated → ${status}`)
      setNote('')
    } finally {
      setSavingStatus(null)
    }
  }

  async function assignInspector(inspectorId: string) {
    setAssigning(true)
    try {
      const { data, error } = await supabase
        .from('cases')
        .update({ inspector_id: inspectorId, updated_at: new Date().toISOString() })
        .eq('id', caseItem.id)
        .select('*, inspector:inspectors(*)')
        .single()
      if (error) {
        toast.error(error.message)
        return
      }
      await supabase.from('case_updates').insert({
        case_id: caseItem.id,
        inspector_id: inspectorId,
        update_type: 'note',
        notes: 'Case assigned to inspector'
      })
      if (data) onUpdated(data as Case)
      toast.success('Inspector assigned')
    } finally {
      setAssigning(false)
    }
  }

  async function addNote() {
    if (!note.trim()) return
    const inspectorId = caseItem.inspector_id ?? inspectors[0]?.id
    if (!inspectorId) {
      toast.error('No inspector available')
      return
    }
    const { error } = await supabase.from('case_updates').insert({
      case_id: caseItem.id,
      inspector_id: inspectorId,
      update_type: 'note',
      notes: note
    })
    if (error) {
      toast.error(error.message)
      return
    }
    setNote('')
    toast.success('Note added')
    const { data } = await supabase
      .from('case_updates')
      .select('*, inspector:inspectors(*)')
      .eq('case_id', caseItem.id)
      .order('created_at', { ascending: false })
    setUpdates((data ?? []) as CaseUpdate[])
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-card w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-brand-border flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-brand-muted">
              Case Detail
            </p>
            <h3 className="font-heading text-navy text-xl">{caseItem.case_ref}</h3>
          </div>
          <button onClick={onClose} className="btn-ghost text-xs">
            Close
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {caseItem.is_rental && (
            <div className="border-l-4 border-gold bg-gold/10 px-4 py-3 rounded text-sm">
              <strong>Rental property:</strong> tenant has indicated this is a rental.
              Confirm landlord has been notified before proceeding.
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <Field label="Pest" value={caseItem.pest_type} capitalize />
            <Field label="Severity" value={caseItem.severity} capitalize />
            <Field
              label="Status"
              value={<span className={`badge badge-${caseItem.status}`}>{caseItem.status}</span>}
            />
            <Field label="Parish" value={caseItem.parish} />
            <Field label="Property" value={caseItem.property_type ?? '—'} />
            <Field label="Submitted" value={format(new Date(caseItem.created_at), 'd MMM yyyy')} />
            <Field
              label="Reporter"
              value={`${caseItem.first_name} ${caseItem.last_name}`}
            />
            <Field label="Phone" value={caseItem.phone} />
            <Field label="Email" value={caseItem.email ?? '—'} />
          </div>

          <div>
            <p className="label">Address</p>
            <p className="text-sm">{caseItem.address}</p>
          </div>

          {caseItem.description && (
            <div>
              <p className="label">Description</p>
              <p className="text-sm whitespace-pre-wrap">{caseItem.description}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="card p-3">
              <p className="text-xs text-brand-muted">Bait boxes installed</p>
              <p className="font-heading text-navy text-xl">
                {caseItem.bait_boxes_installed}
              </p>
            </div>
            <div className="card p-3">
              <p className="text-xs text-brand-muted">Ovitraps installed</p>
              <p className="font-heading text-navy text-xl">
                {caseItem.ovitraps_installed}
              </p>
            </div>
          </div>

          <div>
            <p className="label">Inspector</p>
            <div className="flex items-center gap-2">
              <select
                className="input"
                disabled={assigning}
                value={caseItem.inspector_id ?? ''}
                onChange={(e) => assignInspector(e.target.value)}
              >
                <option value="" disabled>
                  Select inspector…
                </option>
                {inspectors.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.full_name} ({i.initials})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="label">Update Status</p>
            <div className="flex flex-wrap gap-2 mb-3">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  className={`btn-ghost text-xs ${
                    caseItem.status === s ? 'border-teal text-teal' : ''
                  }`}
                  disabled={savingStatus === s}
                  onClick={() => changeStatus(s)}
                >
                  {savingStatus === s ? 'Saving…' : s}
                </button>
              ))}
            </div>
            <textarea
              className="input min-h-[70px]"
              placeholder="Optional notes for this update…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <div className="mt-2 flex justify-end">
              <button className="btn-primary text-xs" onClick={addNote}>
                Add Note
              </button>
            </div>
          </div>

          <div>
            <p className="label">Activity Timeline</p>
            {updates.length === 0 ? (
              <p className="text-sm text-brand-muted">No updates yet.</p>
            ) : (
              <ul className="space-y-2">
                {updates.map((u) => (
                  <li
                    key={u.id}
                    className="text-sm border-l-2 border-teal pl-3 py-1"
                  >
                    <div className="flex items-center gap-2 text-xs text-brand-muted">
                      <span className="capitalize">{u.update_type.replace('_', ' ')}</span>
                      <span>·</span>
                      <span>{format(new Date(u.created_at), 'd MMM yyyy HH:mm')}</span>
                      {u.inspector?.initials && (
                        <>
                          <span>·</span>
                          <span>{u.inspector.initials}</span>
                        </>
                      )}
                    </div>
                    {u.status_to && (
                      <p className="text-xs">
                        Status → <strong>{u.status_to}</strong>
                      </p>
                    )}
                    {u.notes && <p className="text-sm">{u.notes}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Field({
  label,
  value,
  capitalize
}: {
  label: string
  value: React.ReactNode
  capitalize?: boolean
}) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-brand-muted">{label}</p>
      <p className={`text-sm ${capitalize ? 'capitalize' : ''}`}>{value}</p>
    </div>
  )
}
