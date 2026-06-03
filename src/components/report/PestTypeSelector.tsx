import type { PestType } from '../../types'

interface PestTypeSelectorProps {
  value: PestType | null
  onChange: (v: PestType) => void
}

const OPTIONS: { value: PestType; emoji: string; title: string; desc: string }[] = [
  {
    value: 'rodent',
    emoji: '🐀',
    title: 'Rodent',
    desc: 'Rats, mice — droppings, burrows, gnawing, live sightings.'
  },
  {
    value: 'mosquito',
    emoji: '🦟',
    title: 'Mosquito',
    desc: 'Standing water, larvae, swarms, frequent bites around property.'
  }
]

export default function PestTypeSelector({ value, onChange }: PestTypeSelectorProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {OPTIONS.map((o) => {
        const selected = value === o.value
        const accent = o.value === 'rodent' ? '#8B4513' : '#1976D2'
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className="text-left card p-5 transition"
            style={{
              borderColor: selected ? accent : undefined,
              borderWidth: selected ? 2 : 1,
              boxShadow: selected ? `0 0 0 4px ${accent}22` : undefined
            }}
          >
            <div className="text-4xl mb-2">{o.emoji}</div>
            <h4 className="font-heading text-navy" style={{ color: accent }}>
              {o.title}
            </h4>
            <p className="text-sm text-brand-muted mt-1">{o.desc}</p>
          </button>
        )
      })}
    </div>
  )
}
