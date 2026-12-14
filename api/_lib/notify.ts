/**
 * Emails over SMTP (nodemailer): Zoho Mail, Google Workspace, Hostinger, Brevo, Amazon SES...
 *
 * 1. notifyTeam: alert to your team for every lead / contact message.
 * 2. notifyCustomer: "we got your request" email to the customer (only if they gave an email).
 * If SMTP is not configured, nothing is sent and the lead is still saved.
 */
import nodemailer, { type Transporter } from 'nodemailer';
import { env } from './http.js';
import type { Lead } from './db.js';

let transporter: Transporter | null = null;

function mailer(): Transporter | null {
  const host = env('SMTP_HOST', false);
  const user = env('SMTP_USER', false);
  const pass = env('SMTP_PASS', false);
  if (!host || !user || !pass) return null;
  if (!transporter) {
    const port = Number(env('SMTP_PORT', false) || 587);
    transporter = nodemailer.createTransport({
      host, port,
      secure: port === 465, // 465 = SSL, 587 = STARTTLS
      auth: { user, pass },
      connectionTimeout: 8_000, greetingTimeout: 8_000, socketTimeout: 10_000,
    });
  }
  return transporter;
}

const from = () => env('MAIL_FROM', false) || `DigiKarz <${env('SMTP_USER', false)}>`;
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const PRODUCT_NAMES: Record<Lead['product'], string> = {
  personal: 'Personal Loan', business: 'Business Loan', securities: 'Loan Against Shares / Mutual Funds',
  insurance: 'Loan Against Insurance', cards: 'Credit Card', contact: 'Contact message',
};

async function send(to: string | string[], subject: string, html: string, replyTo?: string) {
  const t = mailer();
  if (!t) return;
  try {
    await t.sendMail({ from: from(), to, subject, html, replyTo });
  } catch (e) {
    console.error('Email failed:', subject, e); // never block the customer because email failed
  }
}

export async function notifyTeam(lead: Lead, id: string): Promise<void> {
  const to = env('LEAD_EMAIL_TO', false);
  if (!to) return;
  const rows: [string, unknown][] = [
    ['Product', PRODUCT_NAMES[lead.product]], ['Name', lead.name], ['Mobile', lead.mobile], ['Email', lead.email],
    ['PIN code', lead.pincode], ['Amount', lead.amount ? `₹${Number(lead.amount).toLocaleString('en-IN')}` : ''],
    ['Business', lead.business_name], ['Pledge type', lead.pledge_type], ['Topic', lead.topic], ['Message', lead.message],
    ['Status', lead.status], ['Partner request ID', lead.partner_req_id],
    ['Source', lead.utm ? Object.entries(lead.utm).map(([k, v]) => `${k}=${v}`).join(', ') : ''], ['Lead ID', id],
  ];
  const html = `<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">${rows
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `<tr><td style="color:#555"><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('')}</table>`;
  const subject = lead.product === 'contact'
    ? `New contact message: ${lead.topic || ''}`
    : `New lead: ${PRODUCT_NAMES[lead.product]}: ${lead.name || lead.mobile}${lead.status === 'partner_error (call this customer)' ? ' [CALL NOW]' : ''}`;
  await send(to.split(',').map((s) => s.trim()), subject, html, lead.email);
}

export async function notifyCustomer(lead: Lead): Promise<void> {
  if (!lead.email) return;
  const first = esc((lead.name || '').split(' ')[0] || 'there');
  const body = lead.product === 'contact'
    ? `<p>Thank you for writing to us. We have received your message and will reply within 2 working days.</p>`
    : `<p>Thank you for your interest in a <b>${esc(PRODUCT_NAMES[lead.product])}</b>. We have received your request and our team will call you on <b>+91 ${esc(lead.mobile)}</b> shortly.</p>
       <p>DigiKarz will never ask for your OTP, PIN, CVV or passwords over a call, and never asks for any fee before your loan is sanctioned by a lender.</p>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1d1d1f;max-width:560px">
    <p>Hi ${first},</p>${body}<p>Team DigiKarz</p>
    <p style="font-size:12px;color:#777">You received this email because you submitted a request on digikarz.com.</p></div>`;
  await send(lead.email, lead.product === 'contact' ? 'We received your message: DigiKarz' : 'We received your request: DigiKarz', html, env('MAIL_REPLY_TO', false) || undefined);
}
