import type { Handler } from '@netlify/functions'
import { createClient } from '@supabase/supabase-js'
import sgMail from '@sendgrid/mail'
import { formatCaseLabel } from '../../src/lib/formatCaseLabel'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

sgMail.setApiKey(process.env.SENDGRID_API_KEY ?? '')

const FROM = process.env.SENDGRID_FROM_EMAIL ?? 'mark.hamilton@bermuda-ds.com'
const FROM_NAME = process.env.SENDGRID_FROM_NAME ?? 'Vector Control'
const APP_URL = process.env.APP_URL ?? 'https://bermuda-vector-control.netlify.app'

type Status = 'open' | 'active' | 'urgent' | 'closed'
type PestType = 'rodent' | 'mosquito'

interface RequestBody {
  case_id: string
  new_status: Status
  inspector_name?: string
  notes?: string
}

const PREVENTION_TIPS: Record<PestType, string> = {
  rodent:
    'Use bins with tight-fitting lids. Remove food sources. Seal entry points. Store pet food in sealed containers.',
  mosquito:
    "Remove all standing water weekly. Check gutters, plant pots, buckets. Mosquito removal is the resident's responsibility under the Public Health Act."
}

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' }
  }

  let body: RequestBody
  try {
    body = JSON.parse(event.body || '{}') as RequestBody
  } catch {
    return { statusCode: 400, body: 'Invalid JSON' }
  }

  if (!body.case_id || !body.new_status) {
    return { statusCode: 400, body: 'Missing case_id or new_status' }
  }

  const { data: c, error } = await supabase
    .from('cases')
    .select('*, inspector:inspectors(*)')
    .eq('id', body.case_id)
    .single()

  if (error || !c) {
    return { statusCode: 404, body: 'Case not found' }
  }

  if (!c.email) {
    return {
      statusCode: 200,
      body: JSON.stringify({ skipped: true, reason: 'No email on file' })
    }
  }

  const inspectorName = body.inspector_name ?? c.inspector?.full_name ?? 'your inspector'
  const subject =
    body.new_status === 'closed'
      ? `Your Vector Control Case ${c.case_ref} is now closed`
      : `Update on your Vector Control Case ${c.case_ref}`

  const nextSteps =
    body.new_status === 'closed'
      ? `<p>Your case is now closed. Thank you for working with us.</p>
         <h4 style="color:#0D2B3E;margin-top:16px">Prevention tips</h4>
         <p style="color:#5A7068;font-size:14px;line-height:1.6">
           ${PREVENTION_TIPS[c.pest_type as PestType]}
         </p>
         <p style="font-size:14px">
           If the problem returns, please report again at
           <a href="${APP_URL}/report" style="color:#007B6E">${APP_URL}/report</a>.
         </p>`
      : body.new_status === 'active'
      ? '<p>Treatment is underway. Your inspector will visit weekly until the case can be closed.</p>'
      : body.new_status === 'urgent'
      ? '<p>This case has been escalated to urgent priority. Your inspector will be in touch shortly.</p>'
      : '<p>Your case has been received and will be visited soon.</p>'

  try {
    await sgMail.send({
      from: { email: FROM, name: FROM_NAME },
      to: c.email,
      subject,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
          <div style="background:#0D2B3E;padding:24px;border-radius:8px 8px 0 0">
            <p style="color:#00A896;font-size:12px;margin:0;letter-spacing:2px">
              GOVERNMENT OF BERMUDA
            </p>
            <h1 style="color:white;margin:8px 0 0;font-size:20px">
              Vector Control Case Update
            </h1>
          </div>
          <div style="background:#F2F5F4;padding:24px;border-radius:0 0 8px 8px">
            <p>Dear ${escapeHtml(c.first_name)},</p>
            <p>Your case <strong>${c.case_ref}</strong> has been updated.</p>
            <table style="width:100%;font-size:14px;margin:12px 0">
              <tr><td style="color:#5A7068;padding:4px 0">New status</td>
                  <td><strong>${escapeHtml(formatCaseLabel(body.new_status))}</strong></td></tr>
              <tr><td style="color:#5A7068;padding:4px 0">Inspector</td>
                  <td><strong>${escapeHtml(inspectorName)}</strong></td></tr>
            </table>
            ${body.notes ? `<p style="background:white;border-left:4px solid #007B6E;padding:12px;font-size:14px">${escapeHtml(body.notes)}</p>` : ''}
            ${nextSteps}
            <a href="${APP_URL}/track?ref=${c.case_ref}"
               style="display:inline-block;background:#007B6E;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;margin-top:16px">
              View Your Case →
            </a>
            <p style="margin-top:24px;font-size:12px;color:#5A7068">
              Questions? Call (441) 246-7745 or email vectorcontrol@gov.bm
            </p>
          </div>
        </div>
      `
    })
  } catch (e) {
    console.error('[send-status-update] email failed', e)
    return { statusCode: 500, body: JSON.stringify({ error: 'Email send failed' }) }
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ok: true })
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
