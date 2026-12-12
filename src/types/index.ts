export type PestType = 'rodent' | 'mosquito'
export type Severity = 'low' | 'medium' | 'high'
export type CaseStatus = 'open' | 'active' | 'urgent' | 'closed'
export type UserRole = 'admin' | 'inspector' | 'public'
export type UpdateType =
  | 'inspection'
  | 'bait_placed'
  | 'ovitrap_placed'
  | 'status_change'
  | 'note'
  | 'closed'
export type ItemType = 'bait_box' | 'ovitrap' | 'snap_trap_rat' | 'snap_trap_mouse'

export interface Inspector {
  id: string
  user_id?: string
  full_name: string
  initials: string
  speciality: PestType | 'general'
  districts: string[]
  is_active: boolean
  created_at: string
}

export interface Case {
  id: string
  case_ref: string
  pest_type: PestType
  severity: Severity
  status: CaseStatus
  address: string
  parish: string
  property_type?: string
  first_name: string
  last_name: string
  phone: string
  email?: string
  description?: string
  has_pets_children: boolean
  is_rental: boolean
  previous_case: boolean
  inspector_id?: string
  inspector?: Inspector
  bait_boxes_installed: number
  ovitraps_installed: number
  latitude?: number
  longitude?: number
  created_at: string
  updated_at: string
  closed_at?: string
}

export interface CaseUpdate {
  id: string
  case_id: string
  inspector_id?: string
  inspector?: Inspector
  update_type: UpdateType
  notes?: string
  status_to?: CaseStatus
  created_at: string
}

export interface TrapInstallation {
  id: string
  case_id: string
  trap_type: 'bait_box' | 'ovitrap' | 'rebate_box' | 'rebate_ovitrap'
  installation_date: string
  location: string
  quantity: number
  created_at: string
}

export interface InventoryItem {
  id: string
  item_type: ItemType
  total_stock: number
  deployed: number
  unit_cost: number
  updated_at: string
}

export interface OvitrapReading {
  id: string
  case_id: string
  trap_location: string
  egg_count: number
  reading_date: string
  inspector_id: string
  parish: string
  notes?: string
  created_at: string
}

export const PARISHES = [
  'Devonshire',
  'Hamilton',
  'Paget',
  'Pembroke',
  'Sandys',
  'Smiths',
  'Southampton',
  "St. George's",
  'Warwick'
] as const

export type Parish = (typeof PARISHES)[number]

export const PROPERTY_TYPES = [
  'Residential',
  'Commercial',
  'Restaurant or Food Service',
  'Public Space',
  'Industrial'
] as const
