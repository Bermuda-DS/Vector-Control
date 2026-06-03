import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import CaseTable from '../components/cases/CaseTable'
import CaseFilters, { CaseFilterValues } from '../components/cases/CaseFilters'
import CaseModal from '../components/cases/CaseModal'
import { useCases } from '../hooks/useCases'
import { getInspectors } from '../lib/supabase'
import type { Case, Inspector } from '../types'

const INITIAL_FILTERS: CaseFilterValues = {
  search: '',
  pest: 'all',
  status: 'all',
  parish: 'all',
  severity: 'all'
}

export default function CaseManagement() {
  const [params] = useSearchParams()
  const { cases, refresh } = useCases()
  const [filters, setFilters] = useState<CaseFilterValues>(INITIAL_FILTERS)
  const [selected, setSelected] = useState<Case | null>(null)
  const [inspectors, setInspectors] = useState<Inspector[]>([])

  useEffect(() => {
    ;(async () => {
      try {
        const { data, error } = await getInspectors()
        if (error) console.error('[CaseManagement] inspectors', error)
        setInspectors((data ?? []) as Inspector[])
      } catch (e) {
        console.error('[CaseManagement] threw', e)
      }
    })()
  }, [])

  useEffect(() => {
    const ref = params.get('ref')
    if (ref) {
      const match = cases.find((c) => c.case_ref === ref)
      if (match) setSelected(match)
    }
  }, [params, cases])

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase()
    return cases.filter((c) => {
      if (filters.pest !== 'all' && c.pest_type !== filters.pest) return false
      if (filters.status !== 'all' && c.status !== filters.status) return false
      if (filters.parish !== 'all' && c.parish !== filters.parish) return false
      if (filters.severity !== 'all' && c.severity !== filters.severity) return false
      if (q) {
        const hay = `${c.case_ref} ${c.first_name} ${c.last_name} ${c.address}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [cases, filters])

  return (
    <div className="space-y-4">
      <CaseFilters value={filters} onChange={setFilters} />
      <CaseTable cases={filtered} onSelect={setSelected} />
      {selected && (
        <CaseModal
          caseItem={selected}
          inspectors={inspectors}
          onClose={() => {
            setSelected(null)
            refresh()
          }}
          onUpdated={(c) => setSelected(c)}
        />
      )}
    </div>
  )
}
