import { createClient } from '@supabase/supabase-js'
import type { Case, CaseStatus } from '../types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

if (!supabaseUrl || !supabaseAnonKey) {
  // Surface clear configuration errors in dev; never throw at module load in prod.
  // eslint-disable-next-line no-console
  console.warn(
    '[supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY — set them in .env'
  )
}

export const supabase = createClient(supabaseUrl ?? '', supabaseAnonKey ?? '', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
})

// ----- Helpers --------------------------------------------------------------

export async function getOpenCases() {
  return supabase
    .from('cases')
    .select('*, inspector:inspectors(*)')
    .neq('status', 'closed')
    .order('created_at', { ascending: false })
}

export async function getAllCases() {
  return supabase
    .from('cases')
    .select('*, inspector:inspectors(*)')
    .order('created_at', { ascending: false })
}

export async function getCaseByRef(caseRef: string, phone: string) {
  return supabase
    .from('cases')
    .select('*, inspector:inspectors(*), case_updates(*)')
    .eq('case_ref', caseRef)
    .eq('phone', phone)
    .single()
}

export async function insertCase(
  data: Omit<Case, 'id' | 'case_ref' | 'created_at' | 'updated_at' | 'inspector'>
) {
  return supabase.from('cases').insert(data).select().single()
}

export async function updateCaseStatus(
  caseId: string,
  status: CaseStatus,
  inspectorId: string,
  notes?: string
) {
  const patch: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString()
  }
  if (status === 'closed') patch.closed_at = new Date().toISOString()

  const { data, error } = await supabase
    .from('cases')
    .update(patch)
    .eq('id', caseId)
    .select()
    .single()

  if (!error) {
    await supabase.from('case_updates').insert({
      case_id: caseId,
      inspector_id: inspectorId,
      update_type: 'status_change',
      status_to: status,
      notes: notes ?? null
    })
  }
  return { data, error }
}

export async function getInspectors() {
  return supabase.from('inspectors').select('*').eq('is_active', true).order('full_name')
}

export async function getInventory() {
  return supabase.from('inventory').select('*').order('item_type')
}

export async function getOvitrapReadings() {
  return supabase
    .from('ovitrap_readings')
    .select('*, inspector:inspectors(*)')
    .order('reading_date', { ascending: false })
}
