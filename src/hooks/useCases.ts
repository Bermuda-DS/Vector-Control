import { useCallback, useEffect, useState } from 'react'
import { getAllCases, getOpenCases } from '../lib/supabase'
import type { Case } from '../types'
import { useRealtimeCases } from './useRealtime'

export interface UseCasesOptions {
  openOnly?: boolean
}

export function useCases(options: UseCasesOptions = {}) {
  const { openOnly = false } = options
  const [cases, setCases] = useState<Case[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = openOnly ? await getOpenCases() : await getAllCases()
      if (error) {
        console.error('[useCases]', error)
        setError(error.message)
        setCases([])
      } else {
        setError(null)
        setCases((data ?? []) as Case[])
      }
    } catch (e) {
      console.error('[useCases] threw', e)
      setError(e instanceof Error ? e.message : 'Unknown error')
      setCases([])
    } finally {
      setLoading(false)
    }
  }, [openOnly])

  useEffect(() => {
    refresh()
  }, [refresh])

  useRealtimeCases(
    (newCase) => setCases((prev) => [newCase, ...prev]),
    (updated) =>
      setCases((prev) => prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)))
  )

  return { cases, loading, error, refresh }
}
