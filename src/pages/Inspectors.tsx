import { useEffect, useState } from 'react'
import InspectorList from '../components/inspectors/InspectorList'
import WeeklySchedule from '../components/inspectors/WeeklySchedule'
import { useCases } from '../hooks/useCases'
import { getInspectors } from '../lib/supabase'
import type { Inspector } from '../types'

export default function Inspectors() {
  const { cases } = useCases()
  const [inspectors, setInspectors] = useState<Inspector[]>([])

  useEffect(() => {
    ;(async () => {
      try {
        const { data, error } = await getInspectors()
        if (error) console.error('[Inspectors] load', error)
        setInspectors((data ?? []) as Inspector[])
      } catch (e) {
        console.error('[Inspectors] threw', e)
      }
    })()
  }, [])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <InspectorList inspectors={inspectors} cases={cases} />
      <WeeklySchedule inspectors={inspectors} cases={cases} />
    </div>
  )
}
