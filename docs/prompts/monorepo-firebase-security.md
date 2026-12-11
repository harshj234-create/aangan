# Aangan security checklist (Bazaar + Vyapar + Command Centre)

## Reality check

We do **not** claim APKs/IPAs cannot be copied or reverse-engineered. We claim: **cloned or modded clients cannot unlock paid value or trusted APIs** without passing Auth + App Integrity + server entitlement checks.

## Mobile apps (Aangan Bazaar & Aangan Vyapar)

### Must before store launch

- [ ] All privileged logic in Cloud Functions / Firestore rules (plans, approve, payouts, refunds).
- [ ] No service accounts, Razorpay secrets, or KYC keys in the app binary — only `EXPO_PUBLIC_*`.
- [ ] `@expo/app-integrity` wired; Functions verify Play Integrity / App Attest on high-value callables.
- [ ] Firebase App Check enabled for both apps.
- [ ] Release builds: R8 minify (Android), Hermes production, no Flipper/debug menus, no PII logs.
- [ ] EAS production signing; Play App Signing; Apple distribution certs offline/backed up.
- [ ] EAS Update **code signing** enabled for OTA.
- [ ] Deep links limited to `aanganbazaar.in` hosts.
- [ ] Root/jailbreak signals reported to backend (signal only — never sole gate).
- [ ] Certificate pinning **off** by default (document if enabling later).

### High-value actions that require integrity + auth

- Plan purchase / entitlement change
- Bank / payout detail change
- Document submit for verification
- Refund / large money movements (admin)
- Session mint after OTP (optional step-up)

## Command Centre

- [ ] Google allowlist + mandatory TOTP (Identity Platform MFA)
- [ ] Session cookie httpOnly, 8h; re-auth if older than 10 minutes for docs/refunds/exports
- [ ] PII masked; `adminRevealField` audited
- [ ] Every admin callable writes `auditLogs` (contract test enforces)
- [ ] `robots: noindex`
- [ ] Service account only in server env

## India compliance touchpoints

- [ ] Grievance ack ≤ 48h / resolve ≤ 1 month
- [ ] DPDP export/delete jobs with due dates
- [ ] Seller legal details available for e-commerce disclosure rules

## Incident runbook pointers

See `docs/runbook.md` (ops). Rotate compromised keys immediately; revoke App Check debug tokens; force MFA reset via Team page.
