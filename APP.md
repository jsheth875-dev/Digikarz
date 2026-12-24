# DigiKarz mobile app (Android and iPhone)

## How the app works

```
 Phone                                         Internet
┌──────────────────────────────┐
│  DigiKarz app (Capacitor)    │
│  ┌────────────────────────┐  │   loads    ┌───────────────────────────┐
│  │  www.digikarz.com      │◄─┼────────────┤ Vercel: website + /api    │──► Neon database
│  │  (the live website)    │  │            └───────────────────────────┘
│  │  + site/native.js      │  │   SLiQ journey (inside the same screen)
│  └────────────────────────┘  │◄────────────── las.sliqfin.com / api.valuenable.in
│  native parts: icon, splash, │
│  notifications, Face ID /    │◄──── push: Firebase (Android) / Apple push (iPhone)
│  fingerprint lock, back      │           sent by our server when a lead's status changes
│  button, app links, offline  │
└──────────────────────────────┘
```

- The app is a native shell that shows **the live website** full screen. Every page (Apply, OTP,
  SLiQ journey, Track, Admin) is the same as on digikarz.com, so a website change reaches the app
  at once, with no store update.
- Inside the app the website gets extra native features from `site/native.js`. In a normal
  browser that file does nothing.
  - **Notifications:** after a customer applies, the app offers to notify them. Status changes
    in the admin portal (documents needed, sent to lender, approved, money sent, rejected) then
    reach their phone.
  - **Fingerprint / Face ID lock** (optional).
  - **App links:** `https://www.digikarz.com/...` links from SMS, email, KYC or MF Central open
    the app.
  - **Android back button**, splash screen, status bar, an "offline" bar and offline screen.
  - **App settings** (link at the bottom of every page, inside the app only): notifications,
    lock, track, *delete my data*, complaints.
- **Why the live website and not a copy inside the app:** SLiQ's servers only accept requests
  from website addresses they allow. Inside the app the page address is still
  `https://www.digikarz.com`. So once SLiQ allows www.digikarz.com, the journey works on the
  website and in the app.

## What is in the repository

| Path | What it is |
|---|---|
| `capacitor.config.json` | App ID `com.digikarz.app`, name, the website address, the sites allowed inside the app |
| `android/` | Android Studio project (Gradle). Permissions: camera, microphone (KYC), approximate location (video KYC), notifications, fingerprint. No contacts, photos, files, SMS or call logs. |
| `ios/` | Xcode project (Swift Package Manager, no CocoaPods). iPhone only, portrait. |
| `assets/` | Icon and splash source images. Run `npm run app:icons` after changing them. |
| `app-shell/offline.html` | Screen shown when the phone has no internet |
| `site/native.js` | Native features for the website inside the app |
| `api/_lib/push.ts` | Sends notifications (Firebase for Android, Apple push for iPhone) |
| `.github/workflows/app-android.yml`, `app-ios.yml` | Build the apps on GitHub, no Mac needed |

---

## One-time setup

Do these in order. Steps A–C are accounts and can take 1–2 weeks, so start them first.

### A. Accounts

1. **D-U-N-S number** for Arham Money Advisory Services LLP. It is free at dnb.com and takes about 1–2 weeks. Both stores need it for a company account.
2. **Google Play Console**: play.google.com/console. Choose **Organization**, use the D-U-N-S number, and pay $25 once.
3. **Apple Developer Program**: developer.apple.com/programs. Enroll as an **Organization** (D-U-N-S again); it costs $99 a year. Use a `@digikarz.com` email: Apple checks it matches your website.
4. **Firebase** (free): console.firebase.google.com. This is for Android notifications.

### B. Android: signing key and Firebase

1. **Create the upload key** once, on any computer with Java. Android Studio includes it. In Windows Command Prompt:
   ```
   keytool -genkeypair -v -keystore digikarz-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```
   Choose a strong password and **keep the file and password safe** (for example in a password
   manager and a second backup). Every future update must be signed with it. If it is lost,
   Google can reset it, but that takes days.
2. Turn the key into text for GitHub. In PowerShell:
   ```
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("digikarz-upload.jks")) | Set-Clipboard
   ```
3. Set up Firebase:
   1. Create a project called "DigiKarz".
   2. Choose Add app → Android, with package name `com.digikarz.app`.
   3. Download `google-services.json`.
4. In **GitHub → the repo → Settings → Secrets and variables → Actions → New repository secret**, add:

   | Secret | Value |
   |---|---|
   | `ANDROID_KEYSTORE_BASE64` | the text copied in step 2 |
   | `ANDROID_KEYSTORE_PASSWORD` | the keystore password |
   | `ANDROID_KEY_ALIAS` | `upload` |
   | `ANDROID_KEY_PASSWORD` | the key password (same as the keystore password if you pressed Enter) |
   | `GOOGLE_SERVICES_JSON` | the whole content of `google-services.json` |

5. Get the Firebase key for the server: Firebase → ⚙ Project settings → **Service accounts** → **Generate new private key**. Keep this JSON file for step E.

### C. iPhone: App ID, push key and upload key

1. Register the App ID: developer.apple.com → Certificates, IDs & Profiles → **Identifiers** → **+** → App IDs → App.
   - Bundle ID: `com.digikarz.app`
   - Tick **Associated Domains** and **Push Notifications**
2. Create the app in App Store Connect: appstoreconnect.apple.com → Apps → **+** → New App.
   - Platform: iOS. Name: DigiKarz. Bundle ID: `com.digikarz.app`. SKU: `digikarz`.
3. Create the push key: developer.apple.com → **Keys** → **+**.
   - Tick **Apple Push Notifications service (APNs)**, then download the `.p8` file. You can only download it once.
   - Note the **Key ID**. Your **Team ID** is under Membership details.
4. Create an upload key for GitHub: App Store Connect → Users and Access → **Integrations** → App Store Connect API → **Team Keys** → **+**.
   - Access: **Admin**, needed so GitHub can create the signing certificate.
   - Download the `.p8` file. Note the **Key ID** and the **Issuer ID** at the top of the page.
5. Turn that upload `.p8` into text in PowerShell:
   ```
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("AuthKey_XXXXXXXXXX.p8")) | Set-Clipboard
   ```
6. Add these GitHub secrets:

   | Secret | Value |
   |---|---|
   | `APPLE_TEAM_ID` | Team ID (10 characters) |
   | `ASC_KEY_ID` | the API key's Key ID |
   | `ASC_ISSUER_ID` | the Issuer ID |
   | `ASC_KEY_P8_BASE64` | the text copied in step 5 |

### D. Neon: one new table

Run `db/schema.sql` again in the Neon SQL Editor. It is safe to run again: it only adds what is missing. This time it adds the `app_devices` table, which stores the phones to notify.

### E. Vercel settings

In Vercel → digikarz → Settings → Environment Variables, add these, then click **Redeploy**:

| Name | Value |
|---|---|
| `FCM_SERVICE_ACCOUNT` | the whole Firebase service-account JSON from B5 |
| `APNS_KEY` | the whole push `.p8` file from C3, including the `-----BEGIN PRIVATE KEY-----` lines |
| `APNS_KEY_ID` | that key's Key ID |
| `APPLE_TEAM_ID` | your Team ID |
| `ANDROID_CERT_SHA256` | see below (after the first Play upload) |

Getting `ANDROID_CERT_SHA256`:
1. Upload the first `.aab` to Play Console (see "Build and test" below).
2. Open Play Console → the app → **Test and release → App integrity → App signing**.
3. Copy **both** "SHA-256 certificate fingerprint" values: the app signing key and the upload key.
4. Paste them comma-separated.

Check the settings:
- Open `https://www.digikarz.com/api/health`. The `app` section should show `true` for every item.
- `https://www.digikarz.com/.well-known/assetlinks.json` and `https://www.digikarz.com/.well-known/apple-app-site-association` should show JSON.

These keys are secrets. Put them only into Vercel and GitHub, never into chat, email or the code.

---

## Build and test

### Android
1. GitHub → **Actions** → **Android app** → **Run workflow**. Enter the version, for example `1.0.0`. It takes about 10 minutes.
2. Open the finished run → **Artifacts** → download the zip. It contains:
   - `app-debug.apk`: copy it to an Android phone and open it. Allow "install unknown apps" when asked. This is for your own testing.
   - `app-release.aab`: the file for Google Play.
3. Play Console → the app → **Test and release → Testing → Internal testing** → Create release → upload `app-release.aab`.
   - Add testers' Gmail addresses and share the opt-in link.
   - With an organization account you do **not** need the "12 testers for 14 days" test that personal accounts have.

### iPhone
1. GitHub → **Actions** → **iPhone app** → **Run workflow**, with the same version number. It takes about 15–20 minutes.
   - Without the Apple secrets it only checks that the app builds.
   - With the secrets it signs the app and uploads it to App Store Connect.
2. After 10–30 minutes it appears in App Store Connect → the app → **TestFlight**.
   - Add testers: internal ones are your team; external ones need a quick Apple review.
3. Testers install the **TestFlight** app from the App Store and open the invite.

### What to test on real phones
- Home → Apply → OTP → form → Submit. For loan against investments, the SLiQ journey should open.
  - Until SLiQ allows www.digikarz.com it shows "Welcome Guest ₹0". That is SLiQ's side, and the same as the website.
- In the SLiQ journey:
  - Selfie / KYC: the camera asks for permission once.
  - Video KYC: microphone and location are asked for.
  - MF Central / KYC redirects come back into the app.
- After applying:
  - "Turn on notifications" → allow.
  - In the admin portal (on a computer), change that lead's status to *Documents needed*. The phone should get a notification within seconds. Tapping it opens Track.
- App settings (bottom of any page): turn on the lock, close the app, wait 2 minutes, open it again. It should ask for your fingerprint or Face ID.
- Turn on airplane mode: you should see the offline bar or offline screen.
- On Android, press back on a sub-page (goes back) and on Home (the app closes to the background).

---

## Sending to the stores

### Google Play (Play Console → the app)
1. **Store listing:**
   - Name "DigiKarz"
   - Short description (80 characters), for example: *"Loans against shares & mutual funds, personal & business loans, credit cards."*
   - Full description
   - Icon (512×512: use `assets/icon-only.png`)
   - Feature graphic (1024×500)
   - At least 4 phone screenshots (1080×1920 or larger)
2. **App content:**
   - **Privacy policy:** `https://www.digikarz.com/privacy`. It must name your lending partners, so add them first.
   - **Data safety.** The app and its pages collect:
     - Name, phone, email, address/PIN code
     - Financial info (income, loan amount, investments)
     - Approximate location (video KYC)
     - Photos and videos (KYC selfie, document uploads)
     - Device ID (the notification token)

     Answers:
     - Purpose: app functionality and account management.
     - Shared with: lending partners and SLiQ / ValuEnable, for processing the loan.
     - Encrypted in transit: yes.
     - Users can ask for deletion: yes.
   - **Delete account URL:** `https://www.digikarz.com/privacy#data-rights`. The form there creates a deletion request in Admin → Data requests.
   - **Financial features → Personal loans.** Declare:
     - that you are a lending service provider (LSP), not a lender
     - each lending partner's name and RBI registration
     - proof of your agreement with them

     **The app must be on the RBI list "DLAs deployed by Regulated Entities".** Your lending partners (through SLiQ) report it to the RBI. Ask them for this early; Google rejects personal loan apps that are not on the list.
   - Content rating questionnaire. Target audience: 18+. Ads: no.
3. **Release:**
   1. Promote the internal-testing build to **Production**.
   2. Countries: India.
   3. Send for review. It takes a few days, or longer for loan apps.

### Apple App Store (App Store Connect → the app)
1. **App information:**
   - Category: Finance
   - Privacy policy URL
   - Age rating questionnaire (answer "unrestricted web access": No; the app only opens our site and SLiQ's journey)
2. **App Privacy:** the same data as Google's Data safety list. Tracking: **No**.
3. **Screenshots:** 6.9-inch iPhone (1320×2868) and 6.5-inch (1284×2778), at least 3 each.
4. **Version page:**
   - Description, keywords, support URL (`https://www.digikarz.com/contact`)
   - Select the TestFlight build
5. **App Review notes**, important. Write something like:
   > DigiKarz is a lending service provider (LSP) for RBI-regulated lenders. The app lets customers
   > apply for loans against shares and mutual funds, personal and business loans and credit cards,
   > track their application and get status notifications. Loans are given by [lender names, RBI
   > registration]. Maximum APR: [x]%, tenure [x–y] months. To test: [test mobile number and OTP].
   > Account deletion: App settings (bottom of any page) → Delete my data.

   Apple rejects loan apps that hide the APR, or that charge more than 36% APR or ask for full
   repayment within 60 days. Get the real figures from the lenders first.
6. **Submit for review.** It usually takes 1–3 days.

### Test number for reviewers
Both stores test the apply flow. SLiQ's production OTP is a real SMS, so ask SLiQ for a reviewer
test number (it is on our SLiQ list). Until then, explain in the review notes that applying needs
an Indian mobile number, and include a screen recording of the full flow.

---

## Updates later

| You changed | What to do |
|---|---|
| The website (`site/`, `api/`, texts, pages) | Nothing for the app: push to GitHub as usual and the app shows it straight away. |
| `capacitor.config.json`, `android/`, `ios/`, the icon, a new Capacitor plugin | Run both workflows with a higher version, for example `1.0.1`, then upload the new `.aab` to Play and submit the new TestFlight build in App Store Connect. The build number goes up by itself. |

## Building on your own computer (optional)
You don't need to; the GitHub workflows do it. If you want to:

1. Install **Node.js 24**, then run `npm install`.
2. **Android:** install Android Studio, then run `npm run app:android`. Android Studio opens; click ▶ with a phone connected by USB.
3. **iPhone** (Mac only): install Xcode, then run `npm run app:ios`.
   - Choose your team under Signing & Capabilities, then click ▶.
   - For notifications from such a build, set `APNS_SANDBOX=true` in Vercel while you test.

## Still needed from SLiQ for the app
1. Allow `https://www.digikarz.com` and `https://digikarz.com` on their servers. This is the same fix as for the website.
2. Confirm their journey (camera KYC, video KYC, file upload) is supported inside an Android WebView and an iOS WKWebView.
3. Give the full list of websites their journey opens: KYC, MF Central, CDSL/NSDL, e-sign, mandate.
   - Sites in `capacitor.config.json` → `server.allowNavigation` stay inside the app.
   - Any other site opens the phone's browser and comes back through the app link.
   - Add their list there.
4. Ask their lending partners to report the DigiKarz app to the RBI's DLA list. Google Play needs this.
5. A test mobile number and OTP on production, for the store reviewers.
6. Lender APR, fees and tenure ranges, for the store disclosures.
