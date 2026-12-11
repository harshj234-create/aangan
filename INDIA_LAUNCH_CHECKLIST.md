# India launch checklist

Engineering prepares the product; **counsel and ops sign off** before calling the launch “compliant.”

## Engineering (done / in repo)

- [x] Mumbai-oriented Supabase schema + RLS baseline
- [x] Payments schema: subscriptions + payments; amounts from server
- [x] Razorpay Edge Function stubs + webhook HMAC verification
- [x] Production gates: no demo OTP / demo admin when online or release
- [x] Maker subscription screen + optional “Pay on Aangan”
- [x] Privacy Policy + Terms screens (en/hi) + sign-in consent
- [x] Export my data + delete my account (Edge Function + local wipe)
- [x] EAS production profile + `.env.example`
- [x] `SECURITY.md`

## Ops / you must complete

- [ ] Create Supabase project in **Mumbai**; run SQL files; enable phone Auth (MSG91/Twilio)
- [ ] Deploy Edge Functions; set Razorpay + service-role secrets
- [ ] Create Razorpay account, plan id, webhook to `razorpay-webhook`
- [ ] Replace `privacy@` / `support@` placeholders with real contacts
- [ ] Counsel review of Privacy Policy, Terms, subscription terms, retention
- [ ] Appoint DPDP grievance officer; publish contact
- [ ] Google Play Data Safety + Apple privacy nutrition labels (match real collection)
- [ ] Confirm FSSAI ops process for food makers
- [ ] Intermediary / user-content takedown process if hosting UGC
- [ ] CERT-In / breach playbook for the company (if applicable)
- [ ] Production EAS secrets for `EXPO_PUBLIC_SUPABASE_*` only (anon key)

## Explicitly out of engineering guarantee

- Legal certification that the company “passes all Indian regulatory testing”
- Unbreakable anti-piracy / DRM on the mobile client
- PCI DSS (Razorpay holds card data; keep it that way)
