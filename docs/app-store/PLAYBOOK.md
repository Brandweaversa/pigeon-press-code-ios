# Dot54 — App Store Submission Playbook

Everything needed to take this repository to a live Apple App Store listing
**without owning an iPhone, iPad, or a Mac**. Written for the "Dot54" digital
newsstand (Next.js PWA + Capacitor iOS wrapper).

Read this once end-to-end before starting; then follow the phases in order.

---

## 0. What you have now (added in this repo)

| Piece | Where | What it does |
|---|---|---|
| Native wrapper | `capacitor.config.ts`, `www/` | A minimal iOS shell that loads the live site, with branded icon + splash |
| Wrapper assets | `assets/` | 1024px icon and 2732px splash sources (generated from the brand mark) |
| CI builds | `.github/workflows/ios.yml` | Builds the iOS app on GitHub's macOS runners — simulator screenshots and a signed .ipa, no Mac needed |
| In-app account deletion | `Profile → Delete account` + `DELETE /api/account` | Satisfies guideline 5.1.1(v) |
| Content reporting | `Report` button on every magazine/edition + Admin → Reports | Satisfies UGC guideline 1.2 |
| Privacy/docs fixes | removed `/api/debug-env`, `.env.example`, updated privacy seed | Removes an information-disclosure endpoint; keeps local setup sane |

---

## 1. One-time account setup (~1 hour, all doable in a browser on Windows)

1. **Enrol in the Apple Developer Program** — https://developer.apple.com/programs →
   *Enrol*. USD 99/year (this is the only unavoidable cost; there is no free
   route to the public App Store). Use the legal entity of the business
   (Pigeon Comms) if you have one; company enrolment needs a D-U-N-S number,
   individual enrolment does not. Approval takes 1–2 days.
2. **App Store Connect** — https://appstoreconnect.apple.com → sign in with
   the Apple ID used for enrolment. Accept the latest agreements (they block
   everything otherwise).

## 2. Create the App Record (browser only)

1. App Store Connect → **Apps → + → New App**.
2. Bundle ID: `za.co.pigeoncomms.dot54` — first **Register a new bundle ID**
   (Certificates, IDs & Profiles → Identifiers → + → App IDs → App):
   description `Dot54`, no extra capabilities needed.
   ⚠️ The bundle ID must match `appId` in `capacitor.config.ts` exactly.
   If you change it there, change it here too.
3. Name: **Dot54** · Primary language: English (South Africa or U.S. — pick
   U.S. for a wider default storefront, ZA is fine for a local audience) ·
   SKU: `dot54` · User access: Full.

## 3. Create signing material **without a Mac**

Apple needs (a) an *iOS Distribution certificate* and (b) an *App Store
provisioning profile*. Both are created in the browser, but the certificate
needs a Certificate Signing Request (CSR). You can generate the CSR **and**
the matching .p12 with OpenSSL on any PC:

```bash
# 1. private key + CSR (CN is arbitrary but use something identifiable)
openssl req -newkey rsa:2048 -nodes -keyout dot54.key -out dot54.csr \
  -subj "/CN=Dot54 Distribution/O=Pigeon Comms/C=ZA"

# 2. Upload dot54.csr at:
#    Certificates, IDs & Profiles → Certificates → + → "Apple Distribution"
#    Download the .cer file Apple gives you → dot54.cer

# 3. Convert to a .p12 (this is what CI imports)
openssl x509 -in dot54.cer -inform DER -out dot54.pem -outform PEM
openssl pkcs12 -export -out dot54_dist.p12 -inkey dot54.key -in dot54.pem \
  -passout pass:YOUR_P12_PASSWORD
```

4. Provisioning profile: Certificates, IDs & Profiles → Profiles → + →
   **App Store Connect** distribution → select bundle ID
   `za.co.pigeoncomms.dot54` → select the certificate → name it
   **`Dot54 AppStore`** → download the `.mobileprovision` file.

## 4. Give GitHub the secrets

Repo on GitHub → Settings → Environments → create environment `ios-signing`
(or store as repo secrets) → **Add secrets**:

| Secret | Value |
|---|---|
| `BUILD_CERTIFICATE_BASE64` | `base64 -w0 dot54_dist.p12` (Windows: `certutil -encode`) |
| `P12_PASSWORD` | the password used above |
| `BUILD_PROVISION_PROFILE_BASE64` | base64 of the `.mobileprovision` |
| `KEYCHAIN_PASSWORD` | any long random string (CI keychain only) |
| `TEAM_ID` | your 10-char Team ID (Membership details page) |
| `PROVISIONING_PROFILE_SPECIFIER` | `Dot54 AppStore` |

Optional (direct upload, skips Transporter):

| Secret | Value |
|---|---|
| `APP_STORE_CONNECT_ISSUER_ID` | App Store Connect → Users and Access → Integrations → API keys → Issuer ID |
| `APP_STORE_CONNECT_KEY_ID` | the key ID |
| `APP_STORE_CONNECT_PRIVATE_KEY` | base64 of the `.p8` file |

## 5. Build

1. Push this branch to GitHub.
2. Actions → **iOS build** → *Run workflow* → mode **`appstore`**.
3. The `appstore` job produces a **signed `.ipa`** as an artifact
   (30-day retention). Download it.
4. Upload:
   - **With API key secrets** — the workflow uploads automatically.
   - **Without** — install Apple's **Transporter** app (free, runs on
     **Windows**), sign in with the Apple ID, drag the .ipa in, Deliver.
5. The build appears in App Store Connect → TestFlight within ~15–30 min.

> The `simulator` job (runs automatically on pushes to `main`) also produces
> an unsigned simulator build + real **App Store screenshots** — see §7.

## 6. Complete the App Store listing

**App information** — Category: News → Magazines & Newspapers (or Books →
Magazines & Newspapers if available). Sub-category optional.

**Age rating** — answer the questionnaire truthfully:
No violence/profanity/gambling/contests... → result should be **4+**.
Alcohol/tobacco: only if magazines carry such advertising — answer "No"
unless content genuinely features it; the moderation console lets you act on
reports regardless.

**Pricing** — Free. Availability: at least South Africa; all storefronts is
fine.

**App Privacy** (privacy "labels") — see `PRIVACY-LABELS.md` for the exact
mapping. Summary: *Identifiers* (user id) + *Contact Info* (email, name)
+ *User Content* (favourites, ratings, reports) + *Usage Data* (session
presence), all for **App Functionality**, **not linked to identity** except
email/name, **no tracking**.

**Privacy policy URL** — `https://pigeon-press-code-ios.vercel.app/legal/privacy`
(live, editable from Admin → Legal pages).

**Support URL** — use `https://pigeon-press-code-ios.vercel.app` or a dedicated page;
**Marketing URL** optional.

**Screenshots** — see §7. **Description** — write 2–4 sentences: what Dot54
is, who it is for (independent South African publishers), reading features
(discover, save favourites, alerts, offline-friendly). Do not mention
"beta", do not keyword-stuff the name/subtitle.

**App Review information** — see `REVIEW-NOTES.md`. Paste the demo accounts
and the moderator notes. This is the single most effective rejection-avoider
for apps with approval flows.

## 7. Screenshots without a device

Two supported paths:

1. **GitHub Actions (recommended)** — the `simulator` job boots real iPhone
   simulators, launches Dot54 against the live site and saves screenshots
   already resized to the exact pixel sizes App Store Connect wants:
   - `iphone-69-…png` → **1320 × 2868** (6.9", iPhone 16 Pro Max slot)
   - `iphone-65-…png` → **1284 × 2778** (6.5" slot)
   Download the `ios-simulator-app-and-screenshots` artifact, review the
   frames, upload the good ones to the listing.
2. **Playwright WebKit locally** — WebKit is the engine Safari uses, so
   local WebKit screenshots at iPhone viewports are a faithful preview
   (see "Working without an iOS device" below).

Rules that avoid metadata rejections: screenshots must show the **actual
app** (no marketing banners with device frames cropped oddly, no fake
content), no Android-style UI, no mention of other platforms in the frame.

## 8. The rejection-avoidance checklist (what reviewers check)

| Guideline | Risk for a wrapped web app | Dot54's answer (already in the code) |
|---|---|---|
| 4.2 Minimum functionality | "It's just a website" | Real app UI: splash, tab bar, swipe navigation, offline page, native splash/status-bar styling, native push capability compiled in (APNs entitlement + registration). The wrapper loads the *product*, not a marketing page. Airplane mode at launch shows a branded offline screen that auto-reconnects. |
| 1.2 UGC | No reporting/moderation | Publishers are **approved** before publishing; readers can **report** any magazine/edition (guests too); Admin → Reports console with resolve/dismiss + one-tap content removal; publisher revocation hides all their content. |
| 5.1.1(v) account deletion | Email-only deletion | **In-app deletion** (Profile → Delete account, password-confirmed, immediate cascade). Web fallback page kept for users who cannot sign in. |
| 5.1.1(v) registration | Forced sign-up | Browsing, reading and reporting all work **without an account**. |
| 5.1.1 privacy policy | Missing/broken policy | Live privacy policy, terms and terms-of-use pages, linked in the app footer and Profile. |
| 3.1.1 In-app purchase | Selling digital content without IAP | The app is free; no purchases, subscriptions or paywalls exist. Ad banners are admin-managed and link out to websites, not to purchases of digital content. Keep it that way. |
| 2.1 App completeness | Broken links, placeholder data | Seed/demo content exists; the reviewer uses the demo accounts. Check every footer link resolves. |
| 2.3.1 accurate metadata | Screenshots ≠ app | Use the simulator screenshots (real app frames). |
| Export compliance | Encryption questionnaire | `ITSAppUsesNonExemptEncryption=false` is set by CI (the app only uses standard HTTPS). |
| 5.1.2 data use | Undisclosed collection | Privacy labels map 1:1 to the actual data (see PRIVACY-LABELS.md). |

**Extra habits that get apps through review faster:**

- Fill **every** metadata field; reviewers reject "placeholder" listings.
- Demo account credentials go in the *App Review Information → Notes* field,
  **never** in public metadata.
- Submit the first build to **TestFlight** and test it there before the
  public release — TestFlight is included in the $99 and needs no separate
  review for internal testers.
- If rejected: fix, respond **in Resolution Center**, keep replies factual
  and short; quote the guideline you addressed.
- Do not bump version numbers to "0.x" — set marketing version **1.0.0** in
  App Store Connect (the wrapper defaults to 1.0).

## 9. Working without an iOS device

- **GitHub Actions simulator screenshots** (§7) show the real app running
  under real iOS — use them to smoke-test every deploy.
- **Playwright WebKit** on any PC: `pip install playwright && playwright
  install webkit`, then drive `http://localhost:3000` with an iPhone
  viewport (390×844, device scale 3). WebKit ≈ Safari engine.
- **TestFlight** (once enrolled): invite yourself + anyone with an iPhone
  as testers; feedback + screenshots come back through the TestFlight app.
- The iOS **Simulator app** built by CI (`Dot54-sim.app`) can be run by
  anyone with a Mac (friend/colleague) by simply dragging it into an open
  Simulator window — no signing, no developer account needed on that Mac.

## 10. After approval

- The PWA install path keeps working in parallel ("Add to Home Screen" in
  Safari) — it is free and untouched by this process.
- **Push notifications are pre-loaded**: the Capacitor Push Notifications
  plugin is compiled into the app and the iOS entitlement is set by CI
  (`scripts/ios-post-cap.py`), so the capability is real — registration only
  fires when a reader turns alerts on in the native app, and the device
  token lands in the same table Web Push uses (stored as `apns://<token>`).
  To actually send over APNs later (phase 2):
  1. developer.apple.com → Identifiers → `za.co.pigeoncomms.dot54` → enable
     **Push Notifications**, then regenerate the provisioning profile and
     update the `BUILD_PROVISION_PROFILE_BASE64` secret;
  2. create an APNs Auth Key (.p8) for your team and use it in your sender
     (or extend `/api/push` to deliver in-app notification payloads to the
     `apns://` rows — the rows are already stored);
  3. if the App Store build ever fails on the entitlement and you want to
     ship without push first, re-run the workflow with
     **push_entitlements = false**.
- Update the legal pages from Admin → Legal pages whenever policies change;
  Apple requires the privacy policy URL to stay live.
