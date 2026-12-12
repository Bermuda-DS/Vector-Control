import type { InventoryItem } from '../../types'

interface InventoryPanelProps {
  items: InventoryItem[]
}

const LABELS: Record<string, string> = {
  bait_box: 'Bait Boxes',
  ovitrap: 'Ovitraps',
  snap_trap_rat: 'Snap Traps (Rat)',
  snap_trap_mouse: 'Snap Traps (Mouse)'
}

export default function InventoryPanel({ items }: InventoryPanelProps) {
  return (
    <div className="card p-5">
      <h3 className="font-heading text-navy text-base mb-4">Inventory</h3>
      {items.length === 0 ? (
        <p className="text-sm text-brand-muted">No inventory configured yet.</p>
      ) : (
        <ul className="space-y-4">
          {items.map((it) => {
            const total = Math.max(it.total_stock, 1)
            const pct = Math.min(100, Math.round((it.deployed / total) * 100))
            return (
              <li key={it.id}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">{LABELS[it.item_type] ?? it.item_type}</span>
                  <span className="text-brand-muted">
                    {it.deployed} / {it.total_stock} deployed
                  </span>
                </div>
                <div className="mt-1 h-2 bg-brand-bg rounded-full overflow-hidden">
                  <div
                    className="h-full"
                    style={{ width: `${pct}%`, background: 'var(--color-action-primary)' }}
                  />
                </div>
                {it.unit_cost && (
                  <p className="text-xs text-brand-muted mt-1">
                    Unit cost: ${Number(it.unit_cost).toFixed(2)}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
