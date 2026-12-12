export default function MapLegend() {
  const items = [
    { color: '#8B4513', label: 'Rodent (Active)' },
    { color: '#1976D2', label: 'Mosquito (Active)' },
    { color: '#C0392B', label: 'High severity' },
    { color: '#9E9E9E', label: 'Closed case' }
  ]
  return (
    <div className="card p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted mb-2">
        Map Legend
      </p>
      <ul className="space-y-1.5">
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-2 text-xs">
            <span
              className="w-3 h-3 rounded-full"
              style={{ background: i.color, border: '2px solid white', boxShadow: '0 0 0 1px #D0DDD8' }}
            />
            {i.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
