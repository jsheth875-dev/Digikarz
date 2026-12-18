# DigiKarz (powered by Arham Money Advisory Services LLP)

The DigiKarz website (the 11 December design), the admin portal and the partner portal, with a backend on
Vercel and the database on Neon. Loans against investments open SLiQ's journey; SLiQ also sends the OTP.

    npm install
    npm run build                                   # checks the backend code, builds dist/index.html
    node --env-file=.env.local scripts/dev.mjs      # local test server on http://localhost:3000

| Folder | What is in it |
|---|---|
| `site/app.jsx` | The whole website, admin portal and partner portal (recovered from the 11 December build; React and the other libraries are bundled in the same file). Search for `DIGIKARZ:` to find the places that talk to the new backend. |
| `site/backend.js` | The browser side of the backend: sends every read / write to `/api`. |
| `site/app.css`, `site/index.html` | Styles and page shell. Put logos or other files in `site/public/`. |
| `api/` | Vercel functions (the backend). `api/_lib/` holds shared code and is not public. |
| `db/schema.sql` | All database tables. Run it in Neon (safe to run again). |
| `scripts/` | Build, local server, deployed-site check (`test-backend.sh`), SLiQ check (`test-sliq.mjs`). |

Setup and how everything works: **INTEGRATION.md**.
