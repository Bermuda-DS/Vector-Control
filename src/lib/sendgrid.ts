// Browser-side stub: SendGrid is server-only. Use Netlify Functions for sends.
// This file exists so client code never accidentally imports the SendGrid SDK.
export const SENDGRID_NOTICE =
  'SendGrid is only invoked from netlify/functions/*.ts — do not import @sendgrid/mail in client code.'
