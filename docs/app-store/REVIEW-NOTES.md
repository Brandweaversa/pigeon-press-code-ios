# App Review Notes — paste into App Store Connect

Copy everything below the line into
**App Store Connect → App Review Information → Notes**.

---

Dot54 is a digital newsstand for South African magazines. Readers browse,
favourite and read editions from independent publishers; publishers register
and are **manually approved by our moderation team before any of their
content becomes visible**. The app is free; there are no purchases,
subscriptions or ads-for-purchase anywhere in the app.

**Demo accounts (also valid on production):**

- Reader (browse, save favourites, receive alerts):
  reader@pigeoncomms.co.za / Reader@12345
- Publisher (approved — can publish magazines and editions):
  publisher@pigeoncomms.co.za / Publisher@12345
- Platform administrator (moderation console: approvals, content reports,
  featuring, legal pages): admin@pigeoncomms.co.za / Admin@12345

**Moderation (guideline 1.2):** only approved publishers may publish.
Every magazine and edition page has a **Report** button available to
readers and guests; reports appear in Admin → Reports where an
administrator can open, delete the reported content, or resolve/dismiss the
report. Revoking a publisher hides all of their content instantly.
Terms: in-app (Profile → Terms and Conditions / Terms of Use / Privacy
Policy) and at https://pigeon-press-code-ios.vercel.app/legal/terms

**Offline (guideline 2.1/4.2):** the app handles airplane mode gracefully.
Launching offline shows a branded "You're offline" screen (not a blank
page) that reconnects automatically the moment the network returns; mid-
session offline is covered by a cached offline page as well. Feel free to
toggle airplane mode — nothing breaks.

**Account deletion (guideline 5.1.1(v)):** fully supported inside the app —
Profile → Delete account (password-confirmed, immediate). A web fallback
exists at https://pigeon-press-code-ios.vercel.app/account/delete for users who can no
longer sign in.

**Data:** email + display name on registration; no third-party trackers; no
advertising identifiers; push subscriptions (if the reader enables alerts)
stored per device — on iOS the device's APNs token is stored server-side
only after the reader turns alerts on. Privacy policy:
https://pigeon-press-code-ios.vercel.app/legal/privacy

**Contact:** admin@pigeoncomms.co.za

---

## Checklist before you press "Submit for Review"

- [ ] All three legal pages edited from **Admin → Legal pages** with real
      business details (company name, contact email, POPIA note for SA).
- [ ] Demo accounts still work on production (sign in once with each).
- [ ] Privacy policy page mentions in-app deletion and the report feature.
- [ ] Screenshots uploaded from the CI simulator job (real app frames).
- [ ] Age rating questionnaire completed (should give 4+).
- [ ] App Privacy labels completed per PRIVACY-LABELS.md.
- [ ] Support URL set and reachable.
- [ ] Version number reads 1.0.0 (not 0.x) — set in App Store Connect.
- [ ] The build was smoke-tested in TestFlight first.
