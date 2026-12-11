# Aangan security notes

## What this app can and cannot do

- A React Native / Expo client **cannot be fully protected** from reverse engineering or cloning. Hermes + minify raise the bar; determined attackers can still inspect bundles.
- **Real protection** is server-side: Mumbai Supabase with RLS, no service-role key in the app, Razorpay for money, verified webhooks for payment state.

## Modes

| Mode | When | Auth | Admin | Payments |
|------|------|------|-------|----------|
| Demo | `__DEV__` and no Supabase env | OTP `123456` | Phone `9999999999` | Local “subscribed” flag |
| Online / production | `EXPO_PUBLIC_SUPABASE_*` set or release build | Real phone OTP | `profiles.is_admin` | Razorpay via Edge Functions |

## Secrets

- Allowed in the app: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- **Never** in the app: service role key, Razorpay key secret, webhook secret.
- Edge Functions: `create-subscription`, `create-order-payment`, `razorpay-webhook`, `delete-account`.

## Data residency

- Host Supabase in **Mumbai (ap-south-1)**.
- Run `supabase/schema.sql` then `supabase/migrations/002_payments_consent_security.sql`.

## Client hardening (EAS production)

- Use `eas build --profile production`.
- Native release builds use Hermes bytecode; strip debug tooling in store builds.
- Demo reset / demo OTP are gated by `allowDemoAuth` in `src/config/launch.ts`.

## Reporting

- Product privacy contact placeholder: `privacy@aanganbazaar.in` (replace before launch).
- Company must align CERT-In incident process with counsel if applicable.
