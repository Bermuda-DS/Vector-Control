/**
 * Seed the cases table with 100 demo records (50 rodent + 50 mosquito) and
 * a smattering of case_updates so the Analytics page has data to chart.
 *
 *  - 20 addresses repeat (each generates 2 cases marked previous_case=true on
 *    the second) → 40 repeat-incident cases, well above the "≥ 20" floor.
 *  - 60 addresses are unique → 60 cases.
 *  - Cases are spread randomly across the last 120 days.
 *  - Statuses are weighted: 40% closed, 30% active, 20% open, 10% urgent.
 *  - Closed cases get a closed_at and 2–5 inspection updates; open/active get
 *    0–3 updates.
 *
 * Usage:
 *   node scripts/seed-cases.mjs            # seeds 100 cases
 *   node scripts/seed-cases.mjs --clean    # delete demo cases first
 *
 * "Demo" cases are identified by case_ref ≥ VC-1000 so the original
 * VC-0001..VC-0005 (and any real production cases) are left alone.
 */
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// load .env
try {
  const raw = readFileSync(resolve(process.cwd(), '.env'), 'utf8')
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
  }
} catch {
  /* no .env */
}

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env.')
  process.exit(1)
}

const sb = createClient(url, key, { auth: { persistSession: false } })

const PARISHES = [
  'Devonshire', 'Hamilton', 'Paget', 'Pembroke', 'Sandys',
  'Smiths', 'Southampton', "St. George's", 'Warwick'
]
const FIRST_NAMES = [
  'Mark', 'Sarah', 'James', 'Emma', 'David', 'Olivia', 'Michael', 'Sophia',
  'Daniel', 'Charlotte', 'Andrew', 'Isabella', 'Thomas', 'Mia', 'Robert',
  'Ava', 'William', 'Grace', 'Benjamin', 'Lily', 'Khalil', 'Trenae'
]
const LAST_NAMES = [
  'Hamilton', 'Smith', 'Outerbridge', 'Trott', 'Tucker', 'Burrows', 'Simons',
  'Wilson', 'Bean', 'Talbot', 'DeSilva', 'Furbert', 'Brangman', 'Caisey',
  'Lightbourne', 'Cox', 'Saltus', 'Pearman', 'Symonds', 'Place'
]
const STREETS = [
  'Harbour Road', 'Middle Road', 'South Road', 'North Shore Road',
  'Tribe Road', 'Spice Hill Road', 'Khyber Pass', 'Cobbs Hill Road',
  'Crow Lane', 'Cedar Hill', 'Verdmont Lane', 'Knapton Hill',
  'Mullet Bay Road', 'Old Military Road', 'Wellington Street',
  "Queen's Park Road", 'Reid Street', 'Front Street', 'Devonshire Bay Road',
  'Tee Street'
]
const STATUSES = [
  ...Array(40).fill('closed'),
  ...Array(30).fill('active'),
  ...Array(20).fill('open'),
  ...Array(10).fill('urgent')
]
const SEVERITIES = [
  ...Array(40).fill('low'),
  ...Array(40).fill('medium'),
  ...Array(20).fill('high')
]

function pick(a) { return a[Math.floor(Math.random() * a.length)] }
function shuffle(a) {
  const arr = [...a]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
function pad4(n) { return String(n).padStart(4, '0') }
function daysAgo(d) {
  const dt = new Date()
  dt.setDate(dt.getDate() - d)
  dt.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60), 0, 0)
  return dt
}

// ---------------------------------------------------------------------------
const args = process.argv.slice(2)
if (args.includes('--clean')) {
  console.log('Deleting demo cases (case_ref >= VC-1000)…')
  const { error } = await sb.from('cases').delete().gte('case_ref', 'VC-1000')
  if (error) {
    console.error('clean failed:', error.message)
    process.exit(1)
  }
  console.log('Demo cases deleted.')
  process.exit(0)
}

// Build 100 case payloads ----------------------------------------------------
// 20 repeat addresses (each yields 2 cases) + 60 unique addresses = 100
const repeatAddresses = []
for (let i = 0; i < 20; i++) {
  const first = pick(FIRST_NAMES)
  const last = pick(LAST_NAMES)
  repeatAddresses.push({
    address: `${10 + Math.floor(Math.random() * 200)} ${pick(STREETS)}`,
    parish: pick(PARISHES),
    first_name: first,
    last_name: last,
    phone: `441555${pad4(Math.floor(Math.random() * 10000))}`,
    email: `${first}.${last}@example.bm`.toLowerCase()
  })
}

const cases = []
let nextRef = 1000

// pest types: 50 rodent + 50 mosquito, shuffled
const pests = shuffle([...Array(50).fill('rodent'), ...Array(50).fill('mosquito')])
let pestIdx = 0

// 40 repeat cases (20 addresses × 2)
for (const a of repeatAddresses) {
  const created1 = daysAgo(60 + Math.floor(Math.random() * 60))   // 60-120d ago
  const created2 = daysAgo(1 + Math.floor(Math.random() * 50))    // 1-50d ago
  for (let n = 0; n < 2; n++) {
    const created = n === 0 ? created1 : created2
    const status = pick(STATUSES)
    const closed_at =
      status === 'closed'
        ? new Date(created.getTime() + (24 + Math.random() * 96) * 3600_000).toISOString()
        : null
    cases.push({
      case_ref: `VC-${pad4(nextRef++)}`,
      pest_type: pests[pestIdx++],
      severity: pick(SEVERITIES),
      status,
      address: a.address,
      parish: a.parish,
      property_type: pick(['Residential', 'Commercial', 'Restaurant or Food Service', 'Public Space']),
      first_name: a.first_name,
      last_name: a.last_name,
      phone: a.phone,
      email: a.email,
      description: 'Seeded demo case (repeat report at same address).',
      has_pets_children: Math.random() < 0.4,
      is_rental: Math.random() < 0.3,
      previous_case: n === 1,
      bait_boxes_installed: status === 'closed' ? 1 + Math.floor(Math.random() * 4) : Math.floor(Math.random() * 2),
      ovitraps_installed: pests[pestIdx - 1] === 'mosquito' ? Math.floor(Math.random() * 3) : 0,
      created_at: created.toISOString(),
      updated_at: (closed_at ?? created.toISOString()),
      closed_at
    })
  }
}

// 60 unique cases
for (let i = 0; i < 60; i++) {
  const first = pick(FIRST_NAMES)
  const last = pick(LAST_NAMES)
  const created = daysAgo(1 + Math.floor(Math.random() * 120))
  const status = pick(STATUSES)
  const closed_at =
    status === 'closed'
      ? new Date(created.getTime() + (24 + Math.random() * 120) * 3600_000).toISOString()
      : null
  cases.push({
    case_ref: `VC-${pad4(nextRef++)}`,
    pest_type: pests[pestIdx++],
    severity: pick(SEVERITIES),
    status,
    address: `${10 + Math.floor(Math.random() * 200)} ${pick(STREETS)}`,
    parish: pick(PARISHES),
    property_type: pick(['Residential', 'Commercial', 'Restaurant or Food Service', 'Public Space', 'Industrial']),
    first_name: first,
    last_name: last,
    phone: `441555${pad4(Math.floor(Math.random() * 10000))}`,
    email: `${first}.${last}@example.bm`.toLowerCase(),
    description: 'Seeded demo case.',
    has_pets_children: Math.random() < 0.4,
    is_rental: Math.random() < 0.3,
    previous_case: false,
    bait_boxes_installed: status === 'closed' ? 1 + Math.floor(Math.random() * 4) : Math.floor(Math.random() * 2),
    ovitraps_installed: pests[pestIdx - 1] === 'mosquito' ? Math.floor(Math.random() * 3) : 0,
    created_at: created.toISOString(),
    updated_at: (closed_at ?? created.toISOString()),
    closed_at
  })
}

console.log(`Inserting ${cases.length} cases (${cases.filter((c) => c.pest_type === 'rodent').length} rodent, ${cases.filter((c) => c.pest_type === 'mosquito').length} mosquito, ${cases.filter((c) => c.previous_case).length} marked as repeats)…`)

// Insert in chunks of 25 to stay well under any payload limits
const inserted = []
for (let i = 0; i < cases.length; i += 25) {
  const chunk = cases.slice(i, i + 25)
  const { data, error } = await sb.from('cases').insert(chunk).select('id, case_ref, status, created_at, closed_at, pest_type')
  if (error) {
    console.error(`Insert failed at chunk starting ${i}:`, error.message)
    process.exit(1)
  }
  inserted.push(...data)
}
console.log(`✓ Inserted ${inserted.length} cases.`)

// Build case_updates ---------------------------------------------------------
const updates = []
for (const c of inserted) {
  const created = new Date(c.created_at)
  const closed = c.closed_at ? new Date(c.closed_at) : null
  const visitCount =
    c.status === 'closed'
      ? 2 + Math.floor(Math.random() * 4)        // 2–5 visits to close
      : Math.floor(Math.random() * 4)            // 0–3 visits in progress

  for (let v = 0; v < visitCount; v++) {
    // spread visits roughly evenly between created and (closed_at or now)
    const endT = (closed ?? new Date()).getTime()
    const t = created.getTime() + ((v + 1) / (visitCount + 1)) * (endT - created.getTime())
    updates.push({
      case_id: c.id,
      update_type: pick(c.pest_type === 'mosquito'
        ? ['inspection', 'inspection', 'ovitrap_placed', 'bait_placed']
        : ['inspection', 'inspection', 'bait_placed', 'bait_placed']),
      notes: 'Seeded visit.',
      created_at: new Date(t).toISOString()
    })
  }
  if (closed) {
    updates.push({
      case_id: c.id,
      update_type: 'closed',
      status_to: 'closed',
      notes: 'Case closed (seeded).',
      created_at: closed.toISOString()
    })
  }
}

console.log(`Inserting ${updates.length} case_updates…`)
for (let i = 0; i < updates.length; i += 50) {
  const chunk = updates.slice(i, i + 50)
  const { error } = await sb.from('case_updates').insert(chunk)
  if (error) {
    console.error(`case_updates insert failed at ${i}:`, error.message)
    process.exit(1)
  }
}

console.log(`✓ Seed complete. Last case_ref: VC-${pad4(nextRef - 1)}`)
