# Aangan runbook (for Harsh, until a programmer is hired)

Plain language. Nothing here needs you to write code. Where something has not been checked yet, it says **CHECK**.

## 1. What runs where
- **app.aanganbazaar.in**: the web app, hosted on Netlify. **test.aanganbazaar.in** is the practice copy (Netlify site aangan-test).
- **aanganbazaar.in**: the website, a separate Netlify site.
- **Database and sign-in**: Supabase, Mumbai region. Server rules live in `supabase/migrations/`.
- **Money**: Razorpay (Aangan never holds card data).
- **Crash reports**: Sentry. Off until a DSN is set. **CHECK** that the live build was made with `EXPO_PUBLIC_SENTRY_DSN`.
- **Code**: private GitHub repo harshj234-create/aangan. **Rule: nothing goes live unless the green tick "checks" shows on GitHub.**

## 2. Every week (10 minutes)
1. GitHub, Actions tab: is the latest "checks" and "uptime" run green?
2. Dependabot opens update requests. Do not merge them yourself. Ask Claude to test and merge one at a time.
3. Netlify: any failed deploys? Supabase: database size and any warnings.
4. Sentry (once on): any new errors?

## 3. If the app is down or broken
1. Open app.aanganbazaar.in on your phone on mobile data, not wifi. If it opens, the problem is local.
2. Netlify, Deploys: click the **last deploy that worked** and press **Publish deploy**. This brings back the old version in a minute and is safe.
3. If sign-in codes (OTP) are not arriving, check Supabase, Authentication, Logs, and your SMS provider balance.
4. If orders look wrong or someone reports a leak, pause the app (section 5) and tell Claude what happened.

## 4. Backups
- **Code**: on GitHub (all branches) and on your Mac. The SSD copy script is `copy-to-ssd.sh`.
- **Database**: **CHECK** in Supabase, Database, Backups, which plan you are on. The free plan has no point-in-time restore. Before any change to the live database, take a manual backup first (Supabase, Database, Backups) or ask Claude to export one.
- **Restore test**: once a quarter, restore a backup into the test project to prove it works. A backup nobody has restored is only a hope.

## 5. Emergency pause and breach plan
- Pause: Netlify, Site configuration, "Stop auto publishing" and publish a maintenance page; or in Supabase turn off sign-ups (Authentication, Providers).
- If personal data may have leaked: write down what, when and how many people. The data protection law asks for a report to the Data Protection Board and to the people affected within 72 hours (check the current rules with a CA or lawyer). Tell Claude straight away.
- Grievance officer contact is on the website's privacy and terms pages. Complaints must be acknowledged in 48 hours and resolved in a month.

## 6. Going live safely (the only way)
1. Ask Claude to show the change on test.aanganbazaar.in.
2. You try it. Say "OK to go live".
3. Database migrations run first (019 to 024 are still waiting for live), then the app is built and published.
4. Keep the previous Netlify deploy as the way back.

## 7. Accounts to protect
Turn on two-step verification on: GitHub, Netlify, Supabase, Razorpay, Sentry, Google, your domain registrar and your SMS provider. Keep recovery codes somewhere offline. Give a future programmer their own login, never your password.
