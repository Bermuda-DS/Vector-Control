/**
 * Create or promote an internal user (admin or inspector).
 *
 * Usage (from project root, with .env populated):
 *   node scripts/create-admin.mjs <email> <password> [role]
 *
 * role defaults to 'admin'. Pass 'inspector' for a regular inspector account.
 *
 * Uses SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from .env.
 * Sets app_metadata.role so RLS policies recognise the user.
 */
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// minimal .env loader
try {
  const envPath = resolve(process.cwd(), '.env')
  const raw = readFileSync(envPath, 'utf8')
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2]
  }
} catch {
  // no .env, rely on real env
}

const [, , email, password, roleArg] = process.argv
if (!email || !password) {
  console.error('Usage: node scripts/create-admin.mjs <email> <password> [admin|inspector]')
  process.exit(1)
}
const role = roleArg ?? 'admin'
if (role !== 'admin' && role !== 'inspector') {
  console.error(`Invalid role "${role}" — must be 'admin' or 'inspector'.`)
  process.exit(1)
}

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env.')
  process.exit(1)
}

const admin = createClient(url, key, { auth: { persistSession: false } })

// Try to find existing user (paginate through listUsers; first 1000 users only)
const { data: list, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
if (listErr) {
  console.error('listUsers failed:', listErr.message)
  process.exit(1)
}
const existing = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())

if (existing) {
  // Hard-delete soft-deleted tombstones so we can re-create cleanly.
  if (existing.deleted_at) {
    console.log(`Hard-deleting soft-deleted user ${email}…`)
    await admin.auth.admin.deleteUser(existing.id, false)
  } else {
    const { error } = await admin.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      app_metadata: { ...(existing.app_metadata ?? {}), role }
    })
    if (error) {
      console.error('updateUserById failed:', error.message)
      process.exit(1)
    }
    console.log(`✓ Updated existing user → ${role} (${email}, id=${existing.id})`)
    process.exit(0)
  }
}

const { data: created, error: createErr } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  app_metadata: { role }
})
if (createErr) {
  console.error('createUser failed:', createErr.message)
  process.exit(1)
}
console.log(`✓ Created ${role} user ${email} (id=${created.user?.id})`)
