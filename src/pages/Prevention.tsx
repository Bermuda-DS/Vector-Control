import { PublicFooter, PublicHeader } from './PublicReport'

const RODENT_TIPS = [
  'Use bins with tight-fitting lids.',
  'Remove food sources from yards and outdoor areas.',
  'Seal gaps around pipes, vents, and under doors.',
  'Store pet food in sealed containers — never leave outside overnight.',
  'Remove debris and clutter from gardens and sheds.'
]

const MOSQUITO_TIPS = [
  'Remove all standing water from your property at least once per week.',
  'Check gutters, plant saucers, buckets, tyres, and water features.',
  'The Public Health Act requires every person to keep their property free from mosquitoes.',
  'Inspectors use ovitraps — not sprays — to monitor and control mosquito populations.',
  'Report persistent breeding sites to (441) 246-7745 or vectorcontrol@gov.bm.'
]

export default function Prevention() {
  return (
    <div className="min-h-screen bg-brand-bg">
      <PublicHeader />
      <div className="px-4 md:px-8 py-8 max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <p className="text-xs uppercase tracking-[0.2em] text-teal font-semibold">
            Environmental Health
          </p>
          <h1 className="font-heading text-navy text-3xl mt-1">Prevention Tips</h1>
          <p className="text-sm text-brand-muted mt-2 max-w-xl mx-auto">
            Most pest problems can be reduced — and many entirely avoided — by
            simple actions taken regularly at home.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card title="Rodent Prevention" accent="#8B4513" emoji="🐀" tips={RODENT_TIPS} />
          <Card title="Mosquito Prevention" accent="#1976D2" emoji="🦟" tips={MOSQUITO_TIPS} />
        </div>

        <div className="card p-6 mt-8 text-center">
          <p className="text-sm">
            Spotted a problem? Submit a report — we respond within 48 hours.
          </p>
          <a href="/report" className="btn-primary mt-3 inline-flex">
            Report a Pest →
          </a>
        </div>
      </div>
      <PublicFooter />
    </div>
  )
}

function Card({
  title,
  accent,
  emoji,
  tips
}: {
  title: string
  accent: string
  emoji: string
  tips: string[]
}) {
  return (
    <div className="card p-6" style={{ borderTop: `3px solid ${accent}` }}>
      <div className="flex items-center gap-3 mb-3">
        <span className="text-3xl">{emoji}</span>
        <h3 className="font-heading text-navy text-lg">{title}</h3>
      </div>
      <ul className="space-y-2 text-sm">
        {tips.map((t) => (
          <li key={t} className="flex gap-2">
            <span style={{ color: accent }}>•</span>
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
