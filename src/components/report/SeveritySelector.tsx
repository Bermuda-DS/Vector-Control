import type { Severity } from '../../types'

interface SeveritySelectorProps {
  value: Severity | null
  onChange: (v: Severity) => void
}

const OPTIONS: { value: Severity; label: string; color: string; desc: string }[] = [
  { value: 'low', label: 'Low', color: '#2E7D32', desc: 'Occasional signs, no immediate risk.' },
  { value: 'medium', label: 'Moderate', color: '#E8A020', desc: 'Active signs, increasing activity.' },
  { value: 'high', label: 'High', color: '#C0392B', desc: 'Persistent infestation or health risk.' }
]

export default function SeveritySelector({ value, onChange }: SeveritySelectorProps) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {OPTIONS.map((o) => {
        const selected = value === o.value
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className="text-center px-3 py-4 rounded-card border transition"
            style={{
              background: selected ? o.color : 'white',
              color: selected ? 'white' : '#1A2E28',
              borderColor: selected ? o.color : '#D0DDD8'
            }}
          >
            <p className="font-heading text-lg" style={{ color: selected ? 'white' : o.color }}>
              {o.label}
            </p>
            <p className="text-xs mt-1 opacity-80">{o.desc}</p>
          </button>
        )
      })}
    </div>
  )
}
