# DigiKarz: how it works and how to set it up (Neon + Vercel + SLiQ)

## 1. The big picture

```
                         ┌──────────────────────── Vercel (one project: digikarz.com) ────────────────────────┐
 Customer's browser      │  Website (React, static)            Backend functions (/api, Node)                 │
 ───────────────────     │  ───────────────────────            ───────────────────────────────                │
 visits digikarz.com ───►│  pages, calculators, forms  ──POST─► /api/leads        save lead → email           │
                         │                             ──POST─► /api/sliq-token   save lead → SLiQ token      │
                         │                             ──GET──► /api/health       settings check              │
                         └──────────────┬──────────────────────────────┬──────────────────┬───────────────────┘
                                        │ loads las.js (SDK)           │ SQL              │ SMTP
                                        ▼                              ▼                  ▼
                         SLiQ / ValuEnable (UAT or prod)          Neon Postgres       Your mail provider
                         • token API  (server → SLiQ)             table: leads        team alert + customer
                         • loan journey UI (browser → SLiQ)                           confirmation
                           → MF Central / CDSL / NSDL, KYC, lender (e.g. Bajaj Finance)
```

| Part | What it is | What it does for DigiKarz |
|---|---|---|
| **Website** (`src/`) | React app built into one HTML file | About 82 pages: products, 13 calculators, 47 card pages, 6 articles, plus the Apply and Contact forms |
| **Backend** (`api/`) | Vercel serverless functions, in the same project | Checks forms, saves leads, talks to SLiQ with the secret, sends emails |
| **Neon** | Serverless Postgres database | Stores every lead with its source (UTM), status and SLiQ `req_id` |
| **SMTP** | Any mail provider (Zoho, Google Workspace, Hostinger, Brevo, SES) | Emails your team for every lead, and emails the customer a confirmation |
| **SLiQ token API** | `generate-sdk-token` (server to server) | Proves to SLiQ that DigiKarz sent this customer. Returns a token (UAT) or texts an OTP (production) |
| **SLiQ SDK** (`las.js`) | SLiQ's complete loan app, which opens full screen on our page | Runs the whole loan against mutual funds / shares journey. We don't build any of those screens |

### What the SDK is used for
The SDK **is** the loan product. A loan against mutual funds or shares needs these regulated steps:
1. OTP login
2. PAN check
3. Fetching holdings (MF Central, CDSL or NSDL consent)
4. Eligibility and lender offers
5. KYC and video KYC
6. Pledge with the registrar's or depository's OTP
7. Key Fact Statement, agreement and e-sign
8. Mandate and disbursal

SLiQ and the lender already run all of this. The SDK puts it inside digikarz.com, so the customer never leaves your site. Your logo can be shown (`brandingLogo`) and SLiQ's branding hidden (`branding: false`). Without the SDK, you would have to build all of it on the LAMF API stack, which covers mutual funds only and has no agreement, mandate or disbursal APIs.

## 2. How each process works, step by step

### OTP (step 1 of every Apply form): done on OUR page, checked by SLiQ
1. The customer types their mobile on step 1 ("Verify your mobile") and clicks **Send OTP**.
2. The browser calls **`/api/otp-send`**. Our server calls SLiQ's token API **without** `verificationTime`, so **SLiQ sends the SMS** and returns `otp_ref`. Limits: 3 per mobile and 10 per network every 15 minutes.
3. The customer types the 6-digit OTP on our page and clicks **Continue**.
4. The browser calls **`/api/otp-verify`**. Our server calls SLiQ's **login API** (`POST /lamf/customer/login` with `phone_number`, `otp_ref`, `otp`, `source`) and gets back:
   - SLiQ's **customer token** (valid 30 minutes; the same kind of token the SDK takes)
   - `req_id` (mutual funds) and `shares_req_id` (shares)
5. Our server returns that token plus a signed **"mobile verified" proof** (valid 3 hours).
   - Wrong OTP: "This OTP is not correct." Expired: the Send OTP button comes back. 5 wrong tries lock that number for 15 minutes.
6. Every lead saved after this gets `mobile_verified = true` in Neon.
7. If the OTP can't be sent, the original message shows, and the customer can still continue unverified (as in the original site). The lead is then saved with `mobile_verified = false`.

UAT: SLiQ's test OTP is **100000**. Production: a real SMS from SLiQ.

### A. Loan against mutual funds or shares (SLiQ)
1. The customer opens **#apply-securities**, verifies the OTP on step 1, and fills steps 2–5 (choosing **Mutual funds** or **Shares** on step 4).
2. On step 5 **Continue**, the website calls **`/api/sliq-token`**, which:
   1. checks the input and enforces the limit (3 per mobile and 15 per network in 10 minutes)
   2. **saves the lead in Neon** (status `journey_starting`, `mobile_verified`, UTM source)
   3. **reuses the SLiQ token from the OTP step** if it's still valid. Otherwise it calls SLiQ's token API again, in which case SLiQ sends a new OTP and the SDK asks for it.
   4. stores SLiQ's **`req_id`** on the lead and emails the team
3. The browser loads `las.js` and calls `launch()` with that token. The journey opens full screen **without asking for the OTP again**.
4. The customer goes through SLiQ's journey: PAN, fetching funds, lender, KYC, pledge, agreement.
   - When they're sent to MF Central or a KYC page and come back (`?result=` / `?page=`), the journey **resumes by itself**.
5. When they finish or press back, SLiQ calls `closeSliqSdk`, and the customer sees step 11 ("Track status").
6. **Still missing:** SLiQ telling us the outcome (KYC done, sanctioned, disbursed). That needs a webhook from SLiQ, or the Dashboard and User Actions APIs called with the customer's token.
7. If SLiQ is down, the lead is still saved (status `partner_error`), the team gets a **[CALL NOW]** email, and the customer goes to step 11.

### B. Loan against insurance, personal loan, business loan, credit card (call-back)
1. The customer fills in the short form (name, mobile, and optionally email, PIN code, amount, business name) and ticks consent.
2. `/api/leads` checks the input, enforces the limit, saves to Neon (status `new`), emails the team, and emails the customer if they gave an email.
3. **Your team calls the customer** (Neon view `leads_to_call`) and updates `status` to `contacted`, `converted` or `rejected`.
4. Later, as you sign lender, marketplace or affiliate APIs, each one becomes another `/api/...` function, the same way SLiQ was added.

### C. Contact form
`/api/leads` with `product = contact` saves the message, emails the team (reply-to is the customer) and sends the customer an acknowledgement.

### D. Calculators, eligibility checker, card and article pages
These run entirely in the browser. They give estimates only, and nothing is saved.

### E. Track Application and Login
Both show "not available yet". Track needs SLiQ's status API or webhook. Login needs an OTP provider and is only worth adding if customers need an account.

### PAN verification
- **SLiQ journey:** done by SLiQ inside the journey (their `verify-pan`, part of the LAMF stack).
- **Other products:** not done. That needs a KYC provider (Surepass, Signzy, IDfy, Digio or Setu), with consent. Lenders do KYC themselves for call-back leads.

---

## 3. Setup

### Step 1: Neon database (about 10 minutes)
1. Sign up at **https://neon.tech** (Google or GitHub login is fine).
2. **Create project**:
   - Name: `digikarz`
   - Postgres version: **16**
   - Region: **AWS Asia Pacific (Singapore)**, the closest to India. Neon has no India region yet; see the data note below.
   - Database name: `digikarz`
3. Open **SQL Editor** in the left menu, paste all of **`db/schema.sql`**, and click **Run**. It creates:
   - the table `leads`
   - the indexes
   - two views: `leads_today` and `leads_to_call`

   Running it again is safe.
4. Get the connection string: **Dashboard → Connect** → choose the `digikarz` database → turn on **Connection pooling** → copy the string. The host must contain **`-pooler`**:
   `postgresql://neondb_owner:****@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/digikarz?sslmode=require`
   This becomes the Vercel variable **`DATABASE_URL`**. It's a secret: never put it in a `VITE_` variable or commit it.
5. *(Optional, easier)* In Vercel, go to **Storage → Connect Database → Neon**. This creates the project and adds `DATABASE_URL` to Vercel for you. You still run `db/schema.sql` once.
6. **Using it day to day:**
   - **Neon → Tables → leads** to browse and edit rows (change `status` after calling a customer).
   - SQL Editor: `select * from leads_to_call;` and `select * from leads_today;`
   - Export: run a query and click **Download CSV**, or connect any Postgres tool (TablePlus, DBeaver, Metabase).
   - Team access: **Settings → Members → Invite**.
7. **Plan:** Free works for testing. Its compute sleeps after 5 minutes idle, so the first request after a pause takes about a second. Before launch, move to **Launch** (paid) for more storage, history and restore.
8. **Data (DPDP Act):**
   - Only the fields in `schema.sql` are stored. No PAN, Aadhaar or documents.
   - Neon stores data in Singapore. Mention cross-border storage in your Privacy Policy, or ask your compliance advisor whether lead data must stay in India. If it must, use an India-hosted Postgres instead; the code works with any Postgres via `DATABASE_URL`.
   - Retention example: `delete from leads where created_at < now() - interval '12 months';`

### Step 2: Email (SMTP), about 10 minutes
1. Choose a provider: Zoho Mail, Google Workspace (create an *app password*), Hostinger, Brevo or Amazon SES.
2. Add these Vercel variables:
   - `SMTP_HOST`, `SMTP_PORT` (587, or 465 for SSL), `SMTP_USER`, `SMTP_PASS`
   - `MAIL_FROM` (for example `DigiKarz <leads@digikarz.com>`)
   - `LEAD_EMAIL_TO` (your team's addresses, comma-separated)
   - `MAIL_REPLY_TO` (optional)
3. Add the SPF and DKIM DNS records your provider gives you for digikarz.com, so emails don't land in spam.
4. If SMTP isn't set, leads are still saved; only the emails are skipped.

### Step 3: Put the code on GitHub
```bash
cd digikarz
git init && git add . && git commit -m "Backend, Neon leads, SLiQ integration"
git branch -M main
git remote add origin https://github.com/<your-org>/digikarz.git
git push -u origin main
```
`.gitignore` already excludes `.env*.local`. Never commit keys.

### Step 4: Vercel
1. In the digikarz.com project, go to **Settings → Git** and connect the repo.
   - Framework: **Vite**
   - Build: `npm run build`
   - Output: `dist`
   - The `api/` folder is picked up automatically.
2. Go to **Settings → Environment Variables** and add everything in `.env.example`.
   - Set **Preview** to UAT values and **Production** to live values.
   - `VITE_*` values are put into the website at build time, so redeploy after changing them.
3. Deploy, then open `https://<site>/api/health`. You want `database_reachable: true` and `sliq: true`.
4. Put your logo at `public/brand/logo.png` and set `VITE_SLIQ_BRANDING_LOGO=https://digikarz.com/brand/logo.png`.

### Step 5: Test
```bash
# Your deployed backend (creates 2 "TEST LEAD" rows: delete them after)
bash scripts/test-backend.sh https://<your-preview>.vercel.app

# SLiQ's APIs directly
SLIQ_CLIENT_ID=... SLIQ_CLIENT_SECRET=... npm run test:sliq
```
Manual UAT checklist (desktop and phone):
- [ ] #apply → personal loan with an email → a row appears in Neon, the team alert arrives, and the customer gets a confirmation
- [ ] #contact → message → a row with `product = contact` and both emails
- [ ] #apply-securities → the journey opens full screen, with no SLiQ branding and your logo
- [ ] The journey shows the customer's real data, not "Welcome Guest ₹0". **This needs SLiQ to allow-list your domain** (see section 5)
- [ ] Back or exit inside the journey → "Welcome back" on DigiKarz
- [ ] Mutual-fund journey through MF Central and back → it resumes by itself
- [ ] With `SLIQ_OTP_BYPASS=false` → an OTP SMS arrives and the SDK asks for it (production behaviour)
- [ ] The lead has `status = journey_started` and `partner_req_id` filled in
- [ ] `?utm_source=test#apply` → the lead's `utm` shows `test`
- [ ] 4 quick submissions with one number → the 4th is blocked

### Step 6: Go live
First run **db/schema.sql** again in the Neon SQL Editor. It is safe to run again, and adds the `mobile_verified` column and the `otp_events` table. Check `/api/health`: `otp_table` must be `true`.

In Vercel **Production**:
- `SLIQ_ENV=production`, `SLIQ_OTP_BYPASS=false`
- `SLIQ_TOKEN_URL=https://api.valuenable.in/lamf/customer/generate-sdk-token` (checked: this production server exists and has the same APIs as UAT; confirm with SLiQ)
- the production `SLIQ_CLIENT_ID`, `SLIQ_CLIENT_SECRET` and `SLIQ_SOURCE_CODE` (the UAT ones are rejected there with "Invalid client ID")
- `OTP_PROOF_SECRET` = any long random text (optional; if empty, one is derived from the client secret)
- `VITE_SLIQ_SDK_URL=https://las.sliqfin.com/sdk/las.js`
- `ALLOWED_ORIGINS` set to your live domains

Then redeploy and do one real journey.

---

## 4. Test results (December 2026)

| Test | Result |
|---|---|
| SLiQ SDK script (UAT) | ✅ Loads |
| SLiQ token API with OTP bypass | ✅ Token (valid 30 minutes) and `req_id` |
| SLiQ token API without bypass (production behaviour) | ✅ Returns `otp_ref`; the OTP is sent by SMS |
| Wrong secret / bad phone | ✅ Rejected (403 / 500) |
| SLiQ journey opens inside DigiKarz | ✅ Full screen, with SLiQ branding hidden |
| SLiQ journey loads customer data | ❌ **Blocked by SLiQ's CORS rules.** Their API only accepts allow-listed websites |
| Backend smoke test against real Postgres 16 (same engine as Neon) | ✅ 6 out of 6 |
| Full flow: securities lead + SLiQ `req_id` saved, personal lead, contact message | ✅ All rows saved correctly in Postgres |
| Emails (team alerts + customer confirmations) | ✅ 5 out of 5 sent |
| Repeat-submission limit (4th in 10 minutes blocked) | ✅ |

What the SDK code does that the guides don't mention:
- `branding: false` and `brandingLogo` control branding.
- `environment` can be `dev`, `uat` or `prod`, and is auto-detected from the script URL.
- `mobile` must be in the format `+91…`.
- A production `otpRef` is supported.
- The journey resumes automatically after a redirect.
- It loads `gateway.smallcase.com/scdk/stag/lasSdk.js` (staging) and `www.gstatic.com` (the Flutter engine).

## 5. What's needed to finish end to end

**From SLiQ (blockers):**
1. **Add our domains to their API's CORS allow-list:** `https://digikarz.com`, `https://www.digikarz.com`, and the Vercel preview domain.
2. Production token URL, production `las.js` URL and production credentials.
3. Our own `source_code`, and how our leads are credited. Their API currently issues tokens even without it.
4. A **webhook or status API** by `req_id`: KYC, sanction, disbursal, amount and date, plus how the webhook is signed.
5. Confirmation that white-labelling (`branding: false` and our logo) is allowed.
6. Confirmation of the production OTP flow (`otp_ref` → `launch({ otpRef })`).
7. Whether production should use smallcase's **staging** script (`stag/lasSdk.js`) or the live one.
8. Lender names and the regulated entities' details, for our disclosures.

**From you:**
1. Create the Neon project and run `db/schema.sql`.
2. An SMTP account and DNS records, plus the team email address.
3. The GitHub repo, the Vercel connection and the environment variables.
4. Your logo file, at `public/brand/logo.png`.
5. **Compliance pages:**
   - company details and CIN
   - your LSP role
   - lending partners
   - a grievance officer
   - Privacy Policy, including cross-border storage if you use Neon Singapore
   - Terms
6. An HDFC affiliate or partner agreement, if the 47 card pages stay up.
7. (Later) lender, marketplace or affiliate APIs for personal loans, business loans and cards; a KYC provider if a partner needs PAN-verified leads.

**From the developer, once SLiQ replies:**
1. `/api/sliq-webhook`: update lead status from SLiQ's events.
2. A Track Application page using that status.
3. Switch the environment variables to production, and add a Content Security Policy.

## 6. Files
| File | Purpose |
|---|---|
| `api/leads.ts` | Call-back leads and contact messages |
| `api/sliq-token.ts` | Securities lead + SLiQ token |
| `api/health.ts` | Settings and database check |
| `api/_lib/db.ts` | Neon / Postgres (`pg`, pooled) |
| `api/_lib/sliq.ts` | SLiQ token call (handles token or otp_ref) |
| `api/_lib/notify.ts` | SMTP emails |
| `api/_lib/http.ts` | Validation, origin check, helpers |
| `db/schema.sql` | Table + views |
| `src/lib/sliq.ts` | Loads las.js, launch, close, resume, branding |
| `src/lib/api.ts` | Website → backend calls |
| `src/lib/utm.ts` | Campaign tracking |
| `src/pages/Apply.tsx` | Apply form (SLiQ or call-back) |
| `scripts/test-backend.sh` | Smoke test for a deployed site |
| `scripts/test-sliq.mjs` | Live SLiQ API test |
| `.env.example` | Every setting, with comments |

Run locally: `npm i -g vercel && vercel link && vercel env pull .env.local && vercel dev`
