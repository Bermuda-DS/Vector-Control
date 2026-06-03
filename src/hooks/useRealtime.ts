import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Case } from '../types'

export function useRealtimeCases(
  onInsert: (newCase: Case) => void,
  onUpdate: (updatedCase: Case) => void
) {
  useEffect(() => {
    const channel = supabase
      .channel(`cases-realtime-${Math.random().toString(36).slice(2, 10)}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'cases' },
        (payload) => onInsert(payload.new as Case)
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'cases' },
        (payload) => onUpdate(payload.new as Case)
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

export interface RealtimeEvent {
  type: 'insert' | 'update'
  case: Case
  at: Date
}

export function useRealtimeFeed(limit = 20) {
  const [events, setEvents] = useState<RealtimeEvent[]>([])

  useRealtimeCases(
    (c) =>
      setEvents((prev) =>
        [{ type: 'insert' as const, case: c, at: new Date() }, ...prev].slice(0, limit)
      ),
    (c) =>
      setEvents((prev) =>
        [{ type: 'update' as const, case: c, at: new Date() }, ...prev].slice(0, limit)
      )
  )

  return events
}
