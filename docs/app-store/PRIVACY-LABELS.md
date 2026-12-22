# App Privacy labels — exact mapping for App Store Connect

Answer the App Privacy questionnaire with **only** the data types below.
Nothing is collected for tracking, advertising or third-party marketing.

| App Store data type | Collected in Dot54 | Purpose | Linked to identity? | Tracking? |
|---|---|---|---|---|
| **Contact Info → Email address** | Yes — registration | App functionality | Yes | No |
| **Contact Info → Name** | Yes — registration | App functionality | Yes | No |
| **Identifiers → User ID** | Yes — internal account id | App functionality | Yes | No |
| **User Content → Other user content** (favourites, ratings, publisher profiles/magazines) | Yes | App functionality | Yes | No |
| **User Content → Photos or videos** | Publishers only — magazine logos & edition covers they upload | App functionality | Yes | No |
| **Usage Data → Product interaction** | Session heartbeat rows (presence), ad click counts | App functionality | No | No |
| **Diagnostics → Crash data** | Not collected (no crash SDK) | — | — | — |
| **Location** | Not collected | — | — | — |
| **Search history** | Not collected | — | — | — |
| **Browsing history** | Not collected (no analytics SDK) | — | — | — |

**Declarations to make in the questionnaire:**

- "Do you or your third-party partners use this data for tracking?" → **No**
  for every type (there are no trackers, no ad networks, no cross-site
  behaviour — the only cookies are the NextAuth session cookie).
- "Is this data linked to the user's identity?" → Yes for Contact Info,
  Identifiers, User Content; No for Usage Data.
- Push notification tokens: stored per account — web-push subscription
  endpoints in browsers, APNs device tokens (`apns://<token>`) in the native
  iOS app, collected only after the reader turns alerts on. Declare under
  **Identifiers → Device ID** to be exhaustive; purpose App Functionality,
  linked: Yes, tracking: No.

**Privacy policy URL to enter in the listing:**
`https://pigeon-press-code-ios.vercel.app/legal/privacy`

The page is served from the database (Admin → Legal pages), so keep it
updated when the data model changes. It must always mention: what is
collected, that passwords are hashed, that in-app account deletion exists,
and a contact address. POPIA (South Africa) is the governing privacy law for
a ZA audience; the policy text seeded in `scripts/seed.ts` is written to be
POPIA-compatible.

**Other compliance fields:**

- `ITSAppUsesNonExemptEncryption` = false (set automatically by CI) — the
  app uses only HTTPS; this skips the export-compliance interview.
- Age rating: **4+** (answer the questionnaire accordingly).
- If a reviewer asks how "User Content" is moderated, point them at
  publisher pre-approval + the in-app Report mechanism + Admin → Reports
  (documented in REVIEW-NOTES.md).
