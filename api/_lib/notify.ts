/**
 * Emails over SMTP (nodemailer): Zoho Mail, Google Workspace, Hostinger, Brevo, Amazon SES...
 * Needs SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS. If SMTP is not set, nothing is sent and nothing breaks.
 *  - teamAlert: new lead / complaint alert to LEAD_EMAIL_TO
 *  - sendMail: customer status updates and password links
 */
import nodemailer, { type Transporter } from 'nodemailer';
import { env } from './http.js';

let transporter: Transporter | null = null;

export const smtpReady = () => !!(env('SMTP_HOST', false) && env('SMTP_USER', false) && env('SMTP_PASS', false));

function mailer(): Transporter | null {
  if (!smtpReady()) return null;
  if (!transporter) {
    const port = Number(env('SMTP_PORT', false) || 587);
    transporter = nodemailer.createTransport({
      host: env('SMTP_HOST'), port,
      secure: port === 465, // 465 = SSL, 587 = STARTTLS
      auth: { user: env('SMTP_USER'), pass: env('SMTP_PASS') },
      connectionTimeout: 8_000, greetingTimeout: 8_000, socketTimeout: 10_000,
    });
  }
  return transporter;
}

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const defaultFrom = () => env('MAIL_FROM', false) || `DigiKarz <${env('SMTP_USER', false)}>`;

/** Returns true if the email was accepted by the SMTP server. Never throws. */
export async function sendMail(to: string | string[], subject: string, html: string, opts: { from?: string; replyTo?: string } = {}): Promise<boolean> {
  const t = mailer();
  if (!t) return false;
  try {
    await t.sendMail({ from: opts.from || defaultFrom(), to, subject, html, replyTo: opts.replyTo || env('MAIL_REPLY_TO', false) || undefined });
    return true;
  } catch (e) {
    console.error('Email failed:', subject, e);
    return false;
  }
}

export const wrap = (inner: string) =>
  `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1d1d1f;max-width:560px">${inner}</div>`;

/** Table of fields to the team inbox (LEAD_EMAIL_TO, comma-separated). */
export async function teamAlert(subject: string, rows: [string, unknown][], replyTo?: string): Promise<void> {
  const to = env('LEAD_EMAIL_TO', false);
  if (!to) return;
  const html = `<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">${rows
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `<tr><td style="color:#555"><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('')}</table>`;
  await sendMail(to.split(',').map((s) => s.trim()), subject, html, { replyTo });
}
