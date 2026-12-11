# Phase 6 device pass (local)

30 Nov 2026. No Android SDK / `adb`. No iOS simulator. No EAS (would need Apple/Google login). Verification used **Expo web** (`npx expo start --web --port 8081`) and **admin** (`http://localhost:3100`) in Cursor’s browser with CDP `Emulation.setDeviceMetricsOverride` at **360×800** and **412×800** (`mobile: true`, `deviceScaleFactor: 2`).

Screenshots: `docs/phase6-shots/`.

## What ran

| Check | Result |
| --- | --- |
| Expo web 8081 `/design-check` 360 | Header cluster + EN/HI pill wrap; notice wraps; watermarks clip as designed. `design-check-360.png` |
| Expo web `/design-check` 412 + Hindi | Title, cluster **इंदिरापुरम**, reduce-motion notice in Hindi. No horizontal page overflow. |
| Expo web `/welcome` 360 Hindi | Headline wraps; CTAs wrap. `welcome-360-hi.png` |
| Admin `/login` 360 | EN/HI toggle; card does not overflow. `admin-login-360.png` |
| Admin `/verification`, `/bulk`, `/societies` 360/412 | Desk **stacks** below 960px (was a 256px+main squeeze). Bulk kanban **horizontal scroll**. Tables `min-width` + nowrap + `overflow-x-auto`. `admin-societies-412.png` |
| Reduce motion | Code: `useReduceMotion` in `src/lib/motion.ts`; Intro still-logo path; watermarks static; timeline pulse off. Design-check notice documents this. CDP `prefers-reduced-motion: reduce` set on Design check. Native Dynamic Type / Reduce Motion still need a phone. |
| Largest font | **No** `allowFontScaling={false}` in `src/`. `Txt` / Logo / welcome / sign-in / LanguagePicker set `allowFontScaling`. Admin viewport has no `maximumScale`. Web cannot fully emulate iOS/Android Dynamic Type. |
| Brand assets | `node scripts/generate-brand-assets.mjs` rebuilt courtyard mark PNGs in `assets/` (icon, splash, adaptive, favicon). No EAS. |
| Typecheck | `npx tsc --noEmit` (Expo) and `npx tsc --noEmit -p apps/admin` — both clean. |
| `plansEnabled` | Still `false` in `src/config/launch.ts`. |
| Supabase 003 | **Not applied.** No `.env` (only `.env.example`). |

## Fixes from this pass

- App header wraps at 360 (`flexWrap`, cluster `minWidth: 140`, lang pill `minWidth: 72`).
- Admin desk stacks under 960px; lang toggle contrast on emerald; tables scroll instead of crushing cells.
- Design-check type specimens/badges bilingual.
- Admin EN/HI via `apps/admin/lib/copy.ts` (not native-speaker quality).
- Stitch-guide one-line note: product launch is UP cluster, not Gurugram.

## Hindi remaining (not native-speaker quality)

- Admin strings are engineer Hindi; maker/shop **names** and digest `{cluster}` stay English proper nouns.
- WhatsApp digest template is a literal translation — owner should rewrite.
- Demo admin **display name** “Aangan desk” is not translated (identity string).
- Sheet overlay a11y: `Close / बंद करें`.
- Prototype `design/` copy is not the shipping app.
- Stitch-guide still contains Gurugram in later geography sections (flagged at top only).

## Owner leftovers (cannot do locally)

1. **Supabase Mumbai keys** — copy `.env.example` → `.env`:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - Admin: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Edge only (never in the app): `SUPABASE_SERVICE_ROLE_KEY`
2. **SQL** — in Mumbai SQL editor, after 001/002, run `supabase/migrations/003_admin_desk.sql` (adds `shops.bank_name` / `upi_vpa`, `bulk_enquiries`, `societies`, `digest_messages`, `admin_audit`, RLS via `public.is_admin()`, storage read on `verification`). Do **not** invent a service-role key.
3. **KYC vendor** — bank penny-drop and FSSAI stay “pending provider”. Do not fake a pass.
4. **Owner photos** — verification selfies/workspace; not promised here.
5. **Native Hindi** — review `src/i18n` + `apps/admin/lib/copy.ts` with a speaker.
6. **EAS / dev client** — splash/icons in `assets/` are courtyard; store builds need Apple/Google login.
7. **Maker plans** — leave `plansEnabled` off until Razorpay plan + webhook secrets exist.
8. **Phone pass** — Reduce Motion + largest accessibility font on a real device (web pass is not a substitute).
