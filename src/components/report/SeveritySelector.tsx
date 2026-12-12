import type { Severity } from '../../types'

interface SeveritySelectorProps {
  value: Severity | null
  onChange: (v: Severity) => void
}

const OPTIONS: { value: Severity; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Moderate' },
  { value: 'high', label: 'High' }
]

export default function SeveritySelector({ value, onChange }: SeveritySelectorProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {OPTIONS.map((o) => {
        const selected = value === o.value
        return (
          <label
            key={o.value}
            className={`selection-control radio rounded-input border px-2 ${
              selected ? 'border-teal bg-red-50' : 'border-brand-border bg-white'
            }`}
          >
            <input
              type="radio"
              name="severity"
              value={o.value}
              checked={selected}
              onChange={() => onChange(o.value)}
              className="selection-input"
            />
            <span className="selection-visual" aria-hidden="true" />
            <span className="selection-label font-semibold">{o.label}</span>
          </label>
        )
      })}
    </div>
  )
}
