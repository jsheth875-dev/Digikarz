# DigiKarz: how it works and how to set it up

The site is the **11 December design** (blue/red, "One simple platform for Loans & Credit Cards"), recovered
from that deployment and connected to our own backend. Everything that used to need Supabase now runs on
**Vercel functions + Neon**. Email goes out over **SMTP**. OTP and the loan-against-investments journey are **SLiQ's**.

## 1. The big picture

```
 Browser                      Vercel (digikarz.com)                               Outside services
 ───────                      ─────────────────────                               ────────────────
 Website pages      ──────►   /api/rpc       public forms: leads, track,        ┌► Neon Postgres (all data,
 Admin portal       ──────►   /api/db        admin + partner reads/writes  ─────┤   documents too)
 Partner portal     ──────►   /api/auth      sign-in, password links      ─────►├► SMTP (emails)
 Upload-link page   ──────►   /api/storage   documents (10 MB, in pieces)       │
                    ──────►   /api/otp-send, /api/otp-verify   ────────────────►├► SLiQ API (OTP SMS, token)
                    ──────►   /api/fn        SLiQ token for the journey         │
                              /api/cron      daily clean-up (Vercel Cron)       │
                              /api/health    settings check                     │
 SLiQ journey (las.js) ◄──────────────────── loaded only for loans against investments ──► SLiQ / lenders
```

Nine functions in total, under Vercel Hobby's limit of 12.

## 2. What is on the site

**Public website** (38 pages, unchanged from 11 December): home, personal / business loan, loan against
investments, credit cards (+ card pages), 13 calculators, eligibility checker, Apply, articles, Track,
Contact, Grievance (complaints + data-rights requests), About, Privacy, Terms.

**Admin portal** (`/admin`): Dashboard, Leads (filters, bulk assign, export, lead page with notes, documents,
upload links, consent history, erase personal data), Tasks with SLA, Messages (WhatsApp queue / email),
Reports, Partners, Payouts (commissions, lenders, payout grid), Products, Team, Compliance (complaints,
data requests, consents), Audit log, Settings.

**Partner portal** (same `/admin` address, partners see their own portal): add leads, see own leads
(mobile masked), upload documents for their own leads, earnings and account.

**Customer upload page** (`/upload/<link>`): the team sends a link; the customer uploads documents without an account.

### Who can do what (checked on the server, not only in the page)

| | Admin | Manager | Agent | Partner |
|---|---|---|---|---|
| Leads | all, can delete | all | only assigned to them | only own, via partner portal |
| Team logins | add / edit | partner logins only | – | – |
| Payout rates, lenders | edit | see | – | – |
| Commissions | edit | edit | – | own payout only |
| Audit log | see | – | – | – |
| Erase personal data | yes | – | – | – |
| Open documents | yes | yes | assigned leads | upload only, cannot open |

## 3. Setup (about 20 minutes)

### Step 1: database (Neon)
1. Neon Console → your project (the one connected to Vercel) → **SQL Editor**.
2. Open `db/schema.sql`, copy everything, paste, **Run**. It is safe to run again.
   Leads saved by the earlier version are kept (table `leads_v1`) and copied into the new `leads` table.
3. Add yourself as the first admin. Change the name and email, then run:
   ```sql
   insert into team (name, email, role) values ('Your Name', 'you@yourdomain.com', 'admin') on conflict (email) do nothing;
   ```

### Step 2: Vercel settings
Vercel → project **digikarz** → Settings → **Environment Variables** → add these for Production and Preview.
`DATABASE_URL` is already there from the Neon integration. Full list with notes: `.env.example`.

| Name | Value |
|---|---|
| `SITE_URL` | `https://www.digikarz.com` |
| `ALLOWED_ORIGINS` | `https://digikarz.com,https://www.digikarz.com` |
| `SLIQ_ENV` | `uat` now, `production` once SLiQ gives production keys |
| `SLIQ_TOKEN_URL` | `https://api-uat.valuenable.in/lamf/customer/generate-sdk-token` |
| `SLIQ_CLIENT_ID`, `SLIQ_CLIENT_SECRET` | from SLiQ (the UAT ones from the Arham Share document for now) |
| `SLIQ_SOURCE_CODE` | `Arham Share` (until SLiQ gives DigiKarz its own) |
| `SLIQ_OTP_BYPASS` | `false` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | from your mail provider (Zoho, Google Workspace app password, Hostinger, Brevo...) |
| `MAIL_FROM` | e.g. `DigiKarz <leads@digikarz.com>` |
| `LEAD_EMAIL_TO` | your team inbox for new-lead alerts |

Also add the SPF / DKIM DNS records your mail provider gives you, so emails don't land in spam.

### Step 3: deploy
Push the code to GitHub `main`; Vercel builds it (`npm run build`, output `dist/`). `vercel.json` sets this up,
including the clean page addresses and the daily clean-up job. If Vercel still shows "Vite" as the framework
in Settings → Build, set it to **Other**.

### Step 4: check
1. Open `https://www.digikarz.com/api/health`. Everything under `configured` should be `true`.
2. Run `bash scripts/test-backend.sh https://www.digikarz.com`. It creates one lead called "TEST LEAD": delete it afterwards.
3. Open `/admin`, type your email, tap **Forgot password?**, open the email, choose a password. You are in.
4. Add your team in **Team**: after saving each person, open **Edit → Send password link**.
5. Try `/apply` (OTP), `/loan-against-securities` (SLiQ journey), `/track`, `/grievance`.

## 4. How each part works

### OTP on the Apply page (who sends it: SLiQ)
1. The customer types their mobile and taps **Send OTP**. `/api/otp-send` asks SLiQ's token API (without
   the bypass); **SLiQ sends the SMS** and gives us an `otp_ref`. Limits: 3 per mobile and 10 per IP every 15 minutes.
2. The customer types the OTP and taps **Continue**. `/api/otp-verify` checks it with SLiQ's login API.
   Right → we get a signed "mobile verified" proof (3 hours) and SLiQ's customer token (30 minutes).
   Wrong → "This OTP is not correct". Expired → the Send OTP button comes back.
3. If SLiQ is down, the customer sees "We could not send the OTP right now" and can continue unverified;
   the lead is saved with `mobile_verified = false` and the team verifies on the call.
4. The lead is saved with `mobile_verified = true` when the proof matches the mobile.

### Loan against investments (SLiQ journey)
- **Where:** the form at the top of `/loan-against-securities` (name + mobile + Apply Now), and the Apply page when
  "Loan Against Shares / Mutual Funds / Insurance" is chosen (the journey opens when they submit).
- **How:** the lead is saved first (so it is never lost) → `/api/fn?name=sliq-token` gets a token from SLiQ with the
  secret (server only) → the page loads SLiQ's `las.js` (UAT or production, matching `SLIQ_ENV`) and opens the
  journey full screen with `branding: false`. If the mobile was already verified on our page, SLiQ's token is
  reused, so the customer is not asked for a second OTP. Otherwise SLiQ's SDK asks for SLiQ's OTP.
- SLiQ's `req_id` is saved on the lead (`sliq_req_id`), so payouts can be matched later.
- If SLiQ is not set up or fails, the customer sees the normal "we'll call you" message and the lead is marked `partner_error`.
- Your logo inside the journey: set `SLIQ_LOGO` near the top of the SLiQ code in `site/app.jsx` to a full https URL.

### Leads and the admin portal
- Every website form (Apply, quick forms, card forms, Contact, Register) saves a lead with a reference like
  `DK7K2M9Q`, the page and campaign tags, and the customer's consents.
- New lead → bell notification for admins/managers + email to `LEAD_EMAIL_TO`.
- Status change → a customer update is prepared if the customer agreed to updates and the status is ticked in
  **Settings** (default: New, Docs pending, Sent to bank, Sanctioned, Disbursed). If an "updates from" email is set in
  Settings and SMTP works, it is emailed straight away; otherwise it waits in **Messages** for one-tap WhatsApp.
  Updates not sent within 7 days are skipped automatically.
- Marked **Disbursed** with lender and amount → a commission row is created from the payout grid
  (rate % + flat amount); the partner's share is their payout % of the disbursed amount.
- Assigning a lead, new documents and new tasks → notification to that person.
- Every change to leads, team, partners, payouts, lenders and products goes into the **Audit log**.

### Documents
- Stored in Neon (no extra storage service), up to 10 MB, PDF / JPG / PNG / WEBP. The real file type is checked.
- Sent in 3 MB pieces because Vercel accepts at most 4.5 MB per request.
- Opening a document gives a link that works for 2 minutes.
- Documents are deleted 90 days after a lead closes (daily job). "Erase personal data" deletes them at once.

### Sign-in
- Team and partners sign in with email + password at `/admin`. Passwords are hashed (scrypt).
- "Forgot password?" / "Send password link" emails a one-time link valid for 1 hour (needs SMTP).
- Changing a password, or switching a member off in Team, signs them out everywhere.
- Customer sign-in (`/login`): "Register" saves the customer as a lead; customer accounts are not built yet.

### Database tables (`db/schema.sql`)
`leads`, `lead_activity`, `lead_documents`, `stored_files` + `stored_file_parts` (file contents), `upload_links`,
`tasks`, `team`, `partners`, `lenders`, `payout_rules`, `commissions`, `notifications`, `outbound_messages`,
`grievances`, `data_requests`, `consents`, `app_settings`, `product_settings`, `audit_log`, `otp_events` (rate limits).
Every table has an `extra` column: fields the site sends that have no column of their own are kept there.

## 5. Editing the site
- Text, pages and admin screens: `site/app.jsx` (React; one file because it was recovered from the built site).
  Places changed for the new backend are marked `DIGIKARZ:`.
- Calls to the backend: `site/backend.js`. Server code: `api/`.
- Local test: put `DATABASE_URL` (and optionally SLIQ_* / SMTP_*) in `.env.local`, then
  `npm run build && node --env-file=.env.local scripts/dev.mjs` → http://localhost:3000.

## 6. Still needed from SLiQ
1. Add `https://digikarz.com` and `https://www.digikarz.com` to their API's CORS allow-list. Until then the journey
   opens but cannot load the customer's data ("Welcome Guest ₹0").
2. Production credentials and confirmation of the production URLs.
3. DigiKarz's own `source_code`.
4. Approval of our OTP flow (we send / verify through their API, then open the SDK with their token).
5. A production SDK release that supports `branding: false` / `brandingLogo` (the current production `las.js` does not;
   the UAT one does).
6. A webhook or status API by `req_id` (KYC, sanction, disbursal), so statuses update in the admin portal automatically.
7. Whether the LAIP (insurance) journey is enabled for us.

## 7. Security notes
- Secrets (`SLIQ_CLIENT_SECRET`, `DATABASE_URL`, `SMTP_PASS`) live only in Vercel settings, never in the page or in git.
- `SLIQ_OTP_BYPASS` must stay `false`; the server never sends the bypass in production anyway.
- All permissions are checked on the server. PAN numbers typed on the Apply page are not saved.
