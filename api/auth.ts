/**
 * POST /api/auth  — sign-in for the admin and partner portals (replaces Supabase Auth).
 *  { action: "login", email, password }      -> { session }
 *  { action: "me" }                           -> { user }            (Bearer token)
 *  { action: "reset", email, redirectTo }     -> emails a one-hour "set your password" link
 *  { action: "update_password", password }    -> { session }         (Bearer token: normal or from the link)
 * Add the first admin in Neon (see db/schema.sql), then use "Forgot password?" on /admin.
 */
import { randomBytes } from 'node:crypto';
import { clientIp, env, fail, isEmail, json, originAllowed, readJson, str } from './_lib/http.js';
import { logOtp, one, q, recentOtp } from './_lib/db.js';
import { checkPassword, currentMember, hashPassword, nonceHash, publicMember, resetToken, sessionToken, type Member } from './_lib/session.js';
import { sendMail, smtpReady, wrap, esc } from './_lib/notify.js';

const session = (m: Member) => {
  const { token, expires_at } = sessionToken(m);
  return { access_token: token, refresh_token: token, token_type: 'bearer', expires_at, user: publicMember(m) };
};

/** Only send people back to our own site. */
function safeRedirect(req: Request, wanted: string): string {
  const allowed = env('ALLOWED_ORIGINS', false).split(',').map((s) => s.trim()).filter(Boolean);
  const site = env('SITE_URL', false).replace(/\/$/, '');
  try {
    const u = new URL(wanted);
    const origin = req.headers.get('origin') || '';
    if (allowed.includes(u.origin) || u.origin === site || (!allowed.length && u.origin === origin)) return `${u.origin}${u.pathname}`;
  } catch { /* fall through */ }
  return `${site || req.headers.get('origin') || 'https://www.digikarz.com'}/admin`;
}

export async function POST(req: Request): Promise<Response> {
  if (!originAllowed(req)) return fail(403, 'Not allowed.');
  const b = await readJson(req);
  if (!b) return fail(400, 'Invalid request.');
  const ip = clientIp(req);
  try {
    switch (b.action) {
      case 'login': {
        const email = str(b.email, 200).toLowerCase();
        const password = typeof b.password === 'string' ? b.password.slice(0, 200) : '';
        if ((await recentOtp('login_fail', 'ip', ip, 15)) >= 20 || (await recentOtp('login_fail', 'mobile', email, 15)) >= 8)
          return fail(429, 'Too many tries. Please wait 15 minutes, or use "Forgot password?".');
        const m = await one<Member>('select * from team where lower(email) = $1', [email]);
        if (!m || !checkPassword(password, m.password_hash)) {
          await logOtp('login_fail', email, ip);
          return fail(400, 'Invalid login credentials');
        }
        await q('update team set last_login_at = now() where id = $1', [m.id]);
        return json({ ok: true, session: session(m) });
      }
      case 'me': {
        const m = await currentMember(req);
        return m ? json({ ok: true, user: publicMember(m) }) : fail(401, 'Not signed in.');
      }
      case 'reset': {
        const email = str(b.email, 200).toLowerCase();
        if (!isEmail(email)) return fail(400, 'Enter a valid email address.');
        if ((await recentOtp('reset', 'mobile', email, 60)) >= 3 || (await recentOtp('reset', 'ip', ip, 60)) >= 10)
          return fail(429, 'Too many requests. Please wait an hour and try again.');
        await logOtp('reset', email, ip);
        const m = await one<Member>('select * from team where lower(email) = $1 and active', [email]);
        if (m) {
          if (!smtpReady()) return fail(503, 'Email is not set up yet (SMTP settings missing in Vercel).');
          const nonce = randomBytes(16).toString('base64url');
          await q(`update team set reset_hash = $2, reset_expires = now() + interval '1 hour' where id = $1`, [m.id, nonceHash(nonce)]);
          const t = resetToken(m, nonce);
          const link = `${safeRedirect(req, str(b.redirectTo, 300))}#access_token=${t}&refresh_token=${t}&type=recovery`;
          const first = esc(m.name.split(' ')[0] || 'there');
          await sendMail(m.email, 'Set your DigiKarz password', wrap(
            `<p>Hi ${first},</p><p>Use this link to set your password for the DigiKarz ${m.role === 'partner' ? 'partner' : 'admin'} portal. It works once, for 1 hour.</p>
             <p><a href="${esc(link)}" style="display:inline-block;background:#004C8F;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Set my password</a></p>
             <p style="font-size:12px;color:#777">If you did not ask for this, you can ignore this email.</p>`));
        }
        return json({ ok: true }); // same answer whether or not the email exists
      }
      case 'update_password': {
        const m = await currentMember(req);
        if (!m) return fail(401, 'This link has expired or was already used. Ask for a new one.');
        const pw = typeof b.password === 'string' ? b.password : '';
        if (pw.length < 8 || pw.length > 200) return fail(400, 'Use at least 8 characters.');
        if (checkPassword(pw, m.password_hash)) return fail(400, 'New password should be different from the old password.');
        const h = hashPassword(pw);
        await q('update team set password_hash = $2, reset_hash = null, reset_expires = null where id = $1', [m.id, h]);
        return json({ ok: true, session: session({ ...m, password_hash: h }) });
      }
      default:
        return fail(400, 'Invalid request.');
    }
  } catch (e) {
    console.error('auth error', e);
    return fail(500, 'Something went wrong. Please try again.');
  }
}
