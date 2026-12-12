import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import PestTypeSelector from './PestTypeSelector'
import SeveritySelector from './SeveritySelector'
import { PARISHES, PROPERTY_TYPES } from '../../types'
import type { Parish, PestType, Severity } from '../../types'

interface FormState {
  pest_type: PestType | null
  severity: Severity | null
  first_name: string
  last_name: string
  phone: string
  email: string
  address: string
  parish: Parish | ''
  property_type: string
  is_rental: boolean
  description: string
  has_pets_children: boolean
  previous_case: boolean
  previous_case_ref: string
}

const INITIAL: FormState = {
  pest_type: null,
  severity: null,
  first_name: '',
  last_name: '',
  phone: '',
  email: '',
  address: '',
  parish: '',
  property_type: '',
  is_rental: false,
  description: '',
  has_pets_children: false,
  previous_case: false,
  previous_case_ref: ''
}

export default function PublicReportForm() {
  const [form, setForm] = useState<FormState>(INITIAL)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{ caseRef: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  function set<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm((f) => ({ ...f, [k]: v }))
  }

  function validate(): string | null {
    if (!form.pest_type) return 'Please select a pest type.'
    if (!form.severity) return 'Please select a severity level.'
    if (!form.first_name.trim() || !form.last_name.trim()) return 'Please enter your name.'
    if (!/\d/.test(form.phone)) return 'Please enter a valid phone number.'
    if (!form.address.trim()) return 'Please enter your address.'
    if (!form.parish) return 'Please select your parish.'
    if (!form.description.trim()) return 'Please describe the problem.'
    return null
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const err = validate()
    if (err) {
      setError(err)
      toast.error(err)
      return
    }
    setError(null)
    setSubmitting(true)

    const payload = {
      pest_type: form.pest_type,
      severity: form.severity,
      status: 'open',
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      address: form.address.trim(),
      parish: form.parish,
      property_type: form.property_type || null,
      is_rental: form.is_rental,
      description: form.description.trim(),
      has_pets_children: form.has_pets_children,
      previous_case: form.previous_case
    }

    try {
      const res = await fetch('/.netlify/functions/submit-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || 'Submission failed')
      }
      const data = (await res.json()) as { caseRef: string }
      setResult(data)
      toast.success(`Report submitted — ${data.caseRef}`)
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Submission failed'
      setError(msg)
      toast.error('Submission failed. Please call (441) 246-7745.')
    } finally {
      setSubmitting(false)
    }
  }

  if (result) {
    return (
      <div className="max-w-xl mx-auto card p-8 text-center">
        <p className="text-xs uppercase tracking-wider text-brand-muted">
          Report Received
        </p>
        <h2 className="font-heading text-navy text-2xl mt-2">Thank you</h2>
        <div
          className="my-6 p-5 rounded-card border-l-4"
          style={{ borderColor: 'var(--color-action-primary)', background: 'var(--color-canvas)' }}
        >
          <p className="text-xs text-brand-muted">Your case reference</p>
          <p className="font-heading text-3xl text-teal mt-1">{result.caseRef}</p>
          <p className="text-xs text-brand-muted mt-2">
            Save this number — you will need it to track your case.
          </p>
        </div>
        <p className="text-sm text-brand-muted">
          An inspector will contact you within 48 hours. If you provided an email,
          you'll receive a confirmation shortly.
        </p>
        <div className="mt-6 flex gap-3 justify-center">
          <Link to={`/track?ref=${result.caseRef}`} className="btn-primary">
            Track Your Case
          </Link>
          <button
            className="btn-ghost"
            onClick={() => {
              setResult(null)
              setForm(INITIAL)
            }}
          >
            Submit Another
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="report-form max-w-6xl mx-auto card overflow-hidden">
      <div className="px-4 sm:px-6 py-3 bg-slate-50 border-b border-brand-border">
        <p className="text-sm text-brand-muted">Fields marked * are required.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-brand-border">
        <section className="p-4 sm:p-6 space-y-4">
          <h2 className="font-heading text-navy text-lg">Pest details</h2>
          <fieldset>
            <legend className="label">What pest are you reporting? *</legend>
            <PestTypeSelector value={form.pest_type} onChange={(v) => set('pest_type', v)} />
          </fieldset>
          <fieldset aria-describedby="severity-help">
            <legend className="label">How severe is the issue? *</legend>
            <SeveritySelector value={form.severity} onChange={(v) => set('severity', v)} />
            <p id="severity-help" className="text-xs text-brand-muted mt-2">
              Low: occasional signs. Moderate: increasing activity. High: persistent infestation or health risk.
            </p>
          </fieldset>
          <div>
            <label htmlFor="report-description" className="label">Describe the problem *</label>
            <textarea
              id="report-description"
              className="input min-h-[84px]"
              placeholder="For example, droppings, burrows, standing water or mosquito activity."
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </div>
          <div>
            <YesNo
              name="has_pets_children"
              label="Pets or young children on property?"
              value={form.has_pets_children}
              onChange={(v) => set('has_pets_children', v)}
            />
            {form.has_pets_children && (
              <InfoBox>
                Please ensure pets and children cannot access bait boxes. Our
                inspector will take all necessary precautions.
              </InfoBox>
            )}
          </div>
          <div>
            <YesNo
              name="previous_case"
              label="Have you reported this address before?"
              value={form.previous_case}
              onChange={(v) => set('previous_case', v)}
            />
            {form.previous_case && (
              <div className="mt-2">
                <label htmlFor="previous-case-ref" className="label">Previous case reference (optional)</label>
                <input
                  id="previous-case-ref"
                  className="input"
                  placeholder="e.g. VC-0001"
                  value={form.previous_case_ref}
                  onChange={(e) => set('previous_case_ref', e.target.value)}
                />
              </div>
            )}
          </div>
        </section>

        <section className="p-4 sm:p-6 space-y-4 border-t md:border-t-0 border-brand-border">
          <h2 className="font-heading text-navy text-lg">Contact and property details</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="report-first-name" className="label">First name *</label>
              <input id="report-first-name" className="input" autoComplete="given-name" value={form.first_name} onChange={(e) => set('first_name', e.target.value)} />
            </div>
            <div>
              <label htmlFor="report-last-name" className="label">Last name *</label>
              <input id="report-last-name" className="input" autoComplete="family-name" value={form.last_name} onChange={(e) => set('last_name', e.target.value)} />
            </div>
            <div>
              <label htmlFor="report-phone" className="label">Phone *</label>
              <input id="report-phone" className="input" type="tel" autoComplete="tel" placeholder="(441) XXX-XXXX" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
            </div>
            <div>
              <label htmlFor="report-email" className="label">Email (optional)</label>
              <input id="report-email" className="input" type="email" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
            </div>
            <div className="col-span-2">
              <label htmlFor="report-address" className="label">Address *</label>
              <input id="report-address" className="input" autoComplete="street-address" value={form.address} onChange={(e) => set('address', e.target.value)} />
            </div>
            <div>
              <label htmlFor="report-parish" className="label">Parish *</label>
              <select id="report-parish" className="input" value={form.parish} onChange={(e) => set('parish', e.target.value as Parish)}>
                <option value="">Select parish…</option>
                {PARISHES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="report-property-type" className="label">Property type</label>
              <select id="report-property-type" className="input" value={form.property_type} onChange={(e) => set('property_type', e.target.value)}>
                <option value="">Select…</option>
                {PROPERTY_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div>
            <YesNo
              name="is_rental"
              label="Is this property rented?"
              value={form.is_rental}
              onChange={(v) => set('is_rental', v)}
            />
            {form.is_rental && (
              <InfoBox>
                Please discuss with your landlord before we visit. We may need their
                permission to access certain areas of the property.
              </InfoBox>
            )}
          </div>
        </section>
      </div>

      <div className="px-4 sm:px-6 py-4 border-t border-brand-border space-y-3">
        {error && (
          <div role="alert" className="p-3 border-l-4 border-brand-red bg-red-50 text-sm text-brand-text">
            {error} — if the problem persists, call (441) 246-7745.
          </div>
        )}
        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit Report'}
          </button>
        </div>
      </div>
    </form>
  )
}

function YesNo({
  name,
  label,
  value,
  onChange
}: {
  name: string
  label: string
  value: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex gap-5">
        {[
          { v: true, t: 'Yes' },
          { v: false, t: 'No' }
        ].map((opt) => (
          <label
            key={opt.t}
            className="selection-control radio"
          >
            <input
              type="radio"
              name={name}
              value={String(opt.v)}
              checked={value === opt.v}
              onChange={() => onChange(opt.v)}
              className="selection-input"
            />
            <span className="selection-visual" aria-hidden="true" />
            <span className="selection-label">{opt.t}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function InfoBox({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="mt-3 px-4 py-3 rounded-input text-sm"
      style={{ background: '#FFF8E5', borderLeft: '4px solid #E8A020', color: '#5A4500' }}
    >
      {children}
    </div>
  )
}
