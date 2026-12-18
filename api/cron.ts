/**
 * GET /api/cron — daily housekeeping, run by Vercel Cron (vercel.json). Protected by CRON_SECRET if set.
 *  - customer updates not sent within 7 days -> "skipped"
 *  - documents of leads closed more than 90 days ago -> deleted
 *  - rate-limit log older than 30 days -> deleted
 */
import { env, fail, json } from './_lib/http.js';
import { q } from './_lib/db.js';

export async function GET(req: Request): Promise<Response> {
  const secret = env('CRON_SECRET', false);
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return fail(401, 'Not allowed.');
  try {
    const skipped = await q(`update outbound_messages set status = 'skipped' where status = 'pending' and created_at < now() - interval '7 days' returning id`);
    const old = await q<{ id: string }>(`select id from leads where closed_at < now() - interval '90 days' and exists (select 1 from lead_documents d where d.lead_id = leads.id)`);
    for (const l of old) {
      await q('delete from stored_files where path like $1', [`${l.id}/%`]);
      await q('delete from lead_documents where lead_id = $1', [l.id]);
      await q('insert into lead_activity (lead_id, kind, text, actor) values ($1, $2, $3, $4)', [l.id, 'update', 'Documents deleted automatically (90 days after closing)', 'System']);
    }
    await q(`delete from stored_files where not complete and created_at < now() - interval '1 day'`);
    await q(`delete from otp_events where created_at < now() - interval '30 days'`);
    return json({ ok: true, skipped_messages: skipped.length, leads_cleaned: old.length });
  } catch (e) {
    console.error('cron', e);
    return fail(500, 'Housekeeping failed.');
  }
}
