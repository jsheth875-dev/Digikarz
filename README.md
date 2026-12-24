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

## Mobile app (Android and iPhone)

The `android/` and `ios/` folders are the DigiKarz app, built with Capacitor. The app opens the live
website (www.digikarz.com) inside a native shell and adds notifications, fingerprint/Face ID lock,
app links and an offline screen (`site/native.js`). Website changes reach the app straight away;
only changes in `android/`, `ios/` or `capacitor.config.json` need a new store release.

Build it on GitHub (Actions → "Android app" / "iPhone app"), no Mac needed. Full steps for the
Play Store and App Store: **[APP.md](APP.md)**.
