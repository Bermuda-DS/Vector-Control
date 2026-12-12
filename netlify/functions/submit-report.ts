import type { Handler } from '@netlify/functions'
import { createClient } from '@supabase/supabase-js'
import sgMail from '@sendgrid/mail'
import { formatCaseLabel } from '../../src/lib/formatCaseLabel'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

sgMail.setApiKey(process.env.SENDGRID_API_KEY ?? '')

const FROM = process.env.SENDGRID_FROM_EMAIL ?? 'vectorcontrol@gov.bm'
const FROM_NAME = process.env.SENDGRID_FROM_NAME ?? 'Vector Control'
const INTERNAL_ALERT_TO = process.env.INTERNAL_ALERT_EMAIL ?? 'vectorcontrol@gov.bm'
const APP_URL = process.env.APP_URL ?? 'https://bermuda-vector-control.netlify.app'

interface ReportBody {
  pest_type: 'rodent' | 'mosquito'
  severity: 'low' | 'medium' | 'high'
  status?: string
  first_name: string
  last_name: string
  phone: string
  email?: string | null
  address: string
  parish: string
  property_type?: string | null
  is_rental?: boolean
  description?: string
  has_pets_children?: boolean
  previous_case?: boolean
}

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' }
  }

  let body: ReportBody
  try {
    body = JSON.parse(event.body || '{}') as ReportBody
  } catch {
    return { statusCode: 400, body: 'Invalid JSON' }
  }

  if (!body.pest_type || !body.severity || !body.first_name || !body.last_name || !body.phone || !body.address || !body.parish) {
    return { statusCode: 400, body: 'Missing required fields' }
  }

  // Generate next case reference (atomic-ish; for high concurrency use a sequence).
  const { data: lastCase } = await supabase
    .from('cases')
    .select('case_ref')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const lastNum = lastCase ? parseInt(String(lastCase.case_ref).replace('VC-', ''), 10) || 0 : 0
  const caseRef = `VC-${String(lastNum + 1).padStart(4, '0')}`

  const insertPayload = {
    pest_type: body.pest_type,
    severity: body.severity,
    status: 'open',
    first_name: body.first_name,
    last_name: body.last_name,
    phone: body.phone,
    email: body.email ?? null,
    address: body.address,
    parish: body.parish,
    property_type: body.property_type ?? null,
    is_rental: !!body.is_rental,
    has_pets_children: !!body.has_pets_children,
    previous_case: !!body.previous_case,
    description: body.description ?? null,
    case_ref: caseRef
  }

  const { data: newCase, error } = await supabase
    .from('cases')
    .insert(insertPayload)
    .select()
    .single()

  if (error || !newCase) {
    return { statusCode: 500, body: JSON.stringify({ error: error?.message ?? 'Insert failed' }) }
  }

  // Confirmation email to reporter
  if (body.email) {
    try {
      await sgMail.send({
        from: { email: FROM, name: FROM_NAME },
        to: body.email,
        subject: `Your Vector Control Report — Reference ${caseRef}`,
        html: confirmationHtml(body, caseRef, APP_URL)
      })
    } catch (e: any) {
      const detail = e?.response?.body ?? e?.message ?? String(e)
      console.error('[submit-report] confirmation email failed', JSON.stringify(detail, null, 2))
    }
  }

  // Internal alert
  try {
    await sgMail.send({
      from: { email: FROM, name: 'Platform Alerts' },
      to: INTERNAL_ALERT_TO,
      subject: `[NEW CASE] ${caseRef} — ${formatCaseLabel(body.pest_type)} — ${body.parish}`,
      html: `
        <p>New case submitted via the platform.</p>
        <p>
          <strong>Ref:</strong> ${caseRef}<br/>
          <strong>Type:</strong> ${escapeHtml(formatCaseLabel(body.pest_type))}<br/>
          <strong>Severity:</strong> ${escapeHtml(formatCaseLabel(body.severity))}<br/>
          <strong>Address:</strong> ${escapeHtml(body.address)}, ${escapeHtml(body.parish)}<br/>
          <strong>Name:</strong> ${escapeHtml(body.first_name)} ${escapeHtml(body.last_name)}<br/>
          <strong>Phone:</strong> ${escapeHtml(body.phone)}<br/>
          <strong>Description:</strong> ${escapeHtml(body.description ?? '')}
        </p>
      `
    })
  } catch (e: any) {
    const detail = e?.response?.body ?? e?.message ?? String(e)
    console.error('[submit-report] internal alert failed', JSON.stringify(detail, null, 2))
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ caseRef, id: newCase.id })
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

function confirmationHtml(body: ReportBody, caseRef: string, appUrl: string): string {
  return `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
      <div style="background:#0D2B3E;padding:24px;border-radius:8px 8px 0 0">
        <p style="color:#00A896;font-size:12px;margin:0;letter-spacing:2px">
          GOVERNMENT OF BERMUDA
        </p>
        <h1 style="color:white;margin:8px 0 0;font-size:22px">
          Vector Control Report Received
        </h1>
      </div>
      <div style="background:#F2F5F4;padding:24px;border-radius:0 0 8px 8px">
        <p>Dear ${escapeHtml(body.first_name)},</p>
        <p>Your pest report has been received. Here are your details:</p>
        <div style="background:white;border-radius:8px;padding:16px;margin:16px 0;border-left:4px solid #007B6E">
          <strong style="font-size:20px;color:#0D2B3E">${caseRef}</strong>
          <p style="margin:8px 0 0;color:#5A7068;font-size:14px">
            Keep this reference number — you will need it to track your case.
          </p>
        </div>
        <table style="width:100%;font-size:14px">
          <tr><td style="color:#5A7068;padding:4px 0">Pest Type</td>
              <td><strong>${escapeHtml(formatCaseLabel(body.pest_type))}</strong></td></tr>
          <tr><td style="color:#5A7068;padding:4px 0">Address</td>
              <td><strong>${escapeHtml(body.address)}</strong></td></tr>
          <tr><td style="color:#5A7068;padding:4px 0">Severity</td>
              <td><strong>${escapeHtml(formatCaseLabel(body.severity))}</strong></td></tr>
        </table>
        <div style="margin-top:20px">
          <h3 style="color:#0D2B3E">What happens next:</h3>
          <ol style="color:#5A7068;font-size:14px;line-height:1.8">
            <li>An inspector will contact you within <strong>48 hours</strong></li>
            <li>They will visit your property and assess the situation</li>
            <li>Bait boxes will be installed at <strong>$15 per box</strong> (installation is free)</li>
            <li>The inspector will visit weekly until the case is closed</li>
          </ol>
        </div>
        <a href="${appUrl}/track?ref=${caseRef}"
           style="display:inline-block;background:#007B6E;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;margin-top:16px">
          Track Your Case →
        </a>
        <p style="margin-top:24px;font-size:12px;color:#5A7068">
          Questions? Call (441) 246-7745 or email vectorcontrol@gov.bm<br/>
          Opening hours: 7:00am – 3:00pm, Monday to Friday
        </p>
      </div>
    </div>
  `
}
