import type { Handler } from '@netlify/functions'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export const handler: Handler = async () => {
  const { data, error } = await supabase
    .from('cases')
    .select('case_ref')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    return { statusCode: 500, body: JSON.stringify({ error: error.message }) }
  }

  const lastNum = data ? parseInt(String(data.case_ref).replace('VC-', ''), 10) || 0 : 0
  const caseRef = `VC-${String(lastNum + 1).padStart(4, '0')}`

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ caseRef })
  }
}
