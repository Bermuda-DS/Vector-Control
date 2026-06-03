import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import CaseTracker from '../components/track/CaseTracker'
import { getCaseByRef } from '../lib/supabase'
import type { Case, CaseUpdate } from '../types'
import { PublicFooter, PublicHeader } from './PublicReport'

export default function TrackCase() {
  const [params, setParams] = useSearchParams()
  const [ref, setRef] = useState(params.get('ref') ?? '')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<(Case & { case_updates?: CaseUpdate[] }) | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function lookup(e?: React.FormEvent) {
    e?.preventDefault()
    setError(null)
    setResult(null)
    if (!ref.trim() || !phone.trim()) {
      setError('Please enter both your case reference and phone number.')
      return
    }
    setLoading(true)
    try {
      const { data, error: dbErr } = await getCaseByRef(ref.trim(), phone.trim())
      if (dbErr || !data) {
        setError(
          'No case found matching that reference and phone number. Please check both values or call (441) 246-7745.'
        )
        return
      }
      setResult(data as Case & { case_updates?: CaseUpdate[] })
      setParams({ ref: ref.trim() })
    } catch (e) {
      console.error('[TrackCase]', e)
      toast.error('Lookup failed — please try again.')
      setError('Lookup failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Don't auto-lookup; need phone for RLS.
  }, [])

  return (
    <div className="min-h-screen bg-brand-bg">
      <PublicHeader />
      <div className="px-4 md:px-8 py-8 max-w-2xl mx-auto">
        <div className="text-center mb-6">
          <p className="text-xs uppercase tracking-[0.2em] text-teal font-semibold">
            Case Lookup
          </p>
          <h1 className="font-heading text-navy text-3xl mt-1">Track Your Case</h1>
          <p className="text-sm text-brand-muted mt-2">
            Enter the reference number from your confirmation and the phone
            number used when reporting.
          </p>
        </div>

        <form onSubmit={lookup} className="card p-6 space-y-4">
          <div>
            <label className="label">Case Reference</label>
            <input
              className="input"
              placeholder="VC-0001"
              value={ref}
              onChange={(e) => setRef(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Phone Number</label>
            <input
              className="input"
              placeholder="(441) XXX-XXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          {error && (
            <p className="text-sm text-brand-red">{error}</p>
          )}
          <div className="flex justify-end">
            <button className="btn-primary" disabled={loading}>
              {loading ? 'Looking up…' : 'Track Case'}
            </button>
          </div>
        </form>

        {result && (
          <div className="mt-8">
            <CaseTracker caseItem={result} />
          </div>
        )}
      </div>
      <PublicFooter />
    </div>
  )
}
