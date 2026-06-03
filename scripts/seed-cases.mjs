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
// Curated pool of real Bermuda addresses with on-land coordinates.
// Each entry: [address, parish, latitude, longitude]
const ADDRESS_POOL = [
  // Pembroke / Hamilton city
  ['12 Front Street, Hamilton',        'Pembroke',     32.2935, -64.7820],
  ['5 Reid Street, Hamilton',          'Pembroke',     32.2945, -64.7822],
  ['10 Queen Street, Hamilton',        'Pembroke',     32.2940, -64.7836],
  ['22 Court Street, Hamilton',        'Pembroke',     32.2960, -64.7825],
  ['14 Pitts Bay Road, Pembroke',      'Pembroke',     32.2978, -64.7895],
  ['8 Cedar Avenue, Hamilton',         'Pembroke',     32.2952, -64.7840],
  // Devonshire
  ['30 Middle Road, Devonshire',       'Devonshire',   32.3007, -64.7592],
  ['22 Tee Street, Devonshire',        'Devonshire',   32.3070, -64.7575],
  ['18 Vesey Street, Devonshire',      'Devonshire',   32.3015, -64.7625],
  ['40 South Road, Devonshire',        'Devonshire',   32.2920, -64.7560],
  ['12 Brighton Hill Road',            'Devonshire',   32.3050, -64.7610],
  // Paget
  ['14 Harbour Road, Paget',           'Paget',        32.2865, -64.7795],
  ['60 Middle Road, Paget',            'Paget',        32.2860, -64.7745],
  ['22 Cobbs Hill Road, Paget',        'Paget',        32.2820, -64.7740],
  ['35 South Road, Paget',             'Paget',        32.2790, -64.7780],
  ['18 Stowe Hill, Paget',             'Paget',        32.2845, -64.7720],
  // Warwick
  ['50 Middle Road, Warwick',          'Warwick',      32.2725, -64.8125],
  ['18 Khyber Pass, Warwick',          'Warwick',      32.2745, -64.8060],
  ['8 Spice Hill Road, Warwick',       'Warwick',      32.2710, -64.8085],
  ['25 Tribe Road 4, Warwick',         'Warwick',      32.2750, -64.8155],
  ['12 Warwick Lane, Warwick',         'Warwick',      32.2700, -64.8050],
  // Southampton
  ['12 Middle Road, Southampton',      'Southampton',  32.2570, -64.8400],
  ['8 Sound View Road, Southampton',   'Southampton',  32.2615, -64.8505],
  ['30 Tribe Road 1, Southampton',     'Southampton',  32.2540, -64.8345],
  ['14 Frank Stockdale Drive',         'Southampton',  32.2555, -64.8430],
  // Sandys
  ['5 Mangrove Bay Road, Sandys',      'Sandys',       32.3035, -64.8650],
  ['18 Somerset Road, Sandys',         'Sandys',       32.2975, -64.8720],
  ['12 Beacon Hill Road, Sandys',      'Sandys',       32.3000, -64.8665],
  ['25 Long Bay Lane, Sandys',         'Sandys',       32.2950, -64.8645],
  ['8 Scaur Hill Road, Sandys',        'Sandys',       32.2890, -64.8645],
  // Smith's
  ["18 South Road, Smith's",           'Smiths',       32.2960, -64.7340],
  ["22 Verdmont Lane, Smith's",        'Smiths',       32.3005, -64.7370],
  ["8 Knapton Hill, Smith's",          'Smiths',       32.3055, -64.7405],
  ['30 Harrington Sound Road',         'Smiths',       32.3220, -64.7300],
  ["15 Collectors Hill, Smith's",      'Smiths',       32.3000, -64.7350],
  // Hamilton Parish
  ['12 North Shore Road, Hamilton',    'Hamilton',     32.3375, -64.7150],
  ['25 Wilkinson Avenue, Hamilton',    'Hamilton',     32.3360, -64.7220],
  ['8 Crawl Hill, Hamilton',           'Hamilton',     32.3445, -64.7095],
  ['30 Flatts Road, Hamilton',         'Hamilton',     32.3220, -64.7390],
  ['14 Store Hill, Hamilton',          'Hamilton',     32.3395, -64.7180],
  // St. George's
  ["22 York Street, St. George's",     "St. George's", 32.3815, -64.6790],
  ["8 Cut Road, St. George's",         "St. George's", 32.3820, -64.6755],
  ["14 Wellington Hill, St. George's", "St. George's", 32.3795, -64.6810],
  ["30 Mullet Bay Road, St. George's", "St. George's", 32.3760, -64.6900],
  ["18 Old Military Road, St. George's", "St. George's", 32.3690, -64.7000]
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
const shuffledPool = shuffle(ADDRESS_POOL)
const repeatAddresses = []
for (let i = 0; i < 20; i++) {
  const first = pick(FIRST_NAMES)
  const last = pick(LAST_NAMES)
  const [address, parish, latitude, longitude] = shuffledPool[i % shuffledPool.length]
  repeatAddresses.push({
    address, parish, latitude, longitude,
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
    // tiny on-the-street jitter so multiple cases at the same address aren't a single dot
    const dLat = (Math.random() - 0.5) * 0.0006
    const dLng = (Math.random() - 0.5) * 0.0006
    cases.push({
      case_ref: `VC-${pad4(nextRef++)}`,
      pest_type: pests[pestIdx++],
      severity: pick(SEVERITIES),
      status,
      address: a.address,
      parish: a.parish,
      latitude: a.latitude + dLat,
      longitude: a.longitude + dLng,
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

// 60 unique cases (drawn cyclically from the address pool with jitter)
for (let i = 0; i < 60; i++) {
  const first = pick(FIRST_NAMES)
  const last = pick(LAST_NAMES)
  const [address, parish, latitude, longitude] = shuffledPool[(20 + i) % shuffledPool.length]
  const dLat = (Math.random() - 0.5) * 0.0012
  const dLng = (Math.random() - 0.5) * 0.0012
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
    address,
    parish,
    latitude: latitude + dLat,
    longitude: longitude + dLng,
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
