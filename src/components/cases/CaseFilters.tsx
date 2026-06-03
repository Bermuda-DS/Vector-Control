import { PARISHES } from '../../types'
import type { CaseStatus, Parish, PestType, Severity } from '../../types'

export interface CaseFilterValues {
  search: string
  pest: PestType | 'all'
  status: CaseStatus | 'all'
  parish: Parish | 'all'
  severity: Severity | 'all'
}

interface CaseFiltersProps {
  value: CaseFilterValues
  onChange: (v: CaseFilterValues) => void
}

export default function CaseFilters({ value, onChange }: CaseFiltersProps) {
  function set<K extends keyof CaseFilterValues>(k: K, v: CaseFilterValues[K]) {
    onChange({ ...value, [k]: v })
  }

  return (
    <div className="card p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
      <div className="md:col-span-2">
        <label className="label">Search</label>
        <input
          className="input"
          placeholder="Ref, name, address…"
          value={value.search}
          onChange={(e) => set('search', e.target.value)}
        />
      </div>
      <div>
        <label className="label">Pest</label>
        <select
          className="input"
          value={value.pest}
          onChange={(e) => set('pest', e.target.value as CaseFilterValues['pest'])}
        >
          <option value="all">All</option>
          <option value="rodent">Rodent</option>
          <option value="mosquito">Mosquito</option>
        </select>
      </div>
      <div>
        <label className="label">Status</label>
        <select
          className="input"
          value={value.status}
          onChange={(e) =>
            set('status', e.target.value as CaseFilterValues['status'])
          }
        >
          <option value="all">All</option>
          <option value="open">Open</option>
          <option value="active">Active</option>
          <option value="urgent">Urgent</option>
          <option value="closed">Closed</option>
        </select>
      </div>
      <div>
        <label className="label">Parish</label>
        <select
          className="input"
          value={value.parish}
          onChange={(e) =>
            set('parish', e.target.value as CaseFilterValues['parish'])
          }
        >
          <option value="all">All</option>
          {PARISHES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
