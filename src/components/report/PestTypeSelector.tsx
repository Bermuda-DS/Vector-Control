import type { PestType } from '../../types'

interface PestTypeSelectorProps {
  value: PestType | null
  onChange: (v: PestType) => void
}

const OPTIONS: { value: PestType; title: string; desc: string }[] = [
  {
    value: 'rodent',
    title: 'Rodent',
    desc: 'Rats or mice'
  },
  {
    value: 'mosquito',
    title: 'Mosquito',
    desc: 'Mosquitoes or larvae'
  }
]

export default function PestTypeSelector({ value, onChange }: PestTypeSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {OPTIONS.map((o) => {
        const selected = value === o.value
        return (
          <label
            key={o.value}
            className={`selection-control radio rounded-input border px-3 ${
              selected ? 'border-teal bg-red-50' : 'border-brand-border bg-white'
            }`}
          >
            <input
              type="radio"
              name="pest_type"
              value={o.value}
              checked={selected}
              onChange={() => onChange(o.value)}
              className="selection-input"
            />
            <span className="selection-visual" aria-hidden="true" />
            <span className="selection-label">
              <span className="block font-semibold">{o.title}</span>
              <span className="block text-xs text-brand-muted">{o.desc}</span>
            </span>
          </label>
        )
      })}
    </div>
  )
}
