# Changes

## 2026-11-23 — Redesign Phase 4 (screens + wording)

### What
- Welcome: emerald hero + saffron highlight, hairline choice rows (buyer first).
- Copy: website welcome lines; maker promises; **3 months free** subscription; no fee-amount talk in terms/first-order notice.
- Token sweep across screens (teal/coral/mist/muted → emerald/saffron/ivory/inkMuted).
- Buyer/maker homes, chat, sign-in language chips, request banner restyled.

### Why
Finish visual + wording alignment before contrast/a11y polish.

## 2026-11-23 — Redesign Phase 3 (logo, splash, intro)

### What
- `Logo` / `BrandMark` / `CourtyardOrnament` (Sora wordmark + आँगन; saffron dot always).
- Intro recolour: emerald stage, saffron maker, ivory buyer, saffron finishing dot; light status bar during intro.
- Regenerated `assets/icon.png`, splash, adaptive foreground/background/mono, favicon; splash + adaptive bg `#0F4D3B`.
- Hero uses faint courtyard ornament; welcome brand row uses ivory mark on emerald.

### Why
Match website identity before the full screen wording pass.

## 2026-11-23 — Redesign Phase 2 (shared components)

### What
- Restyled Button (saffron primary + press), Field (focus glow), Card, Badge/status tags, Empty, ListRow, Chip, Notice, Stepper.
- Added `TextLink`, `SectionLabel`, `NumberedList`, `Toast`, `Sheet`.
- Tab bar: ivory + top hairline; active emerald with label (no floating pill).
- Dev Design check screen at `/design-check` (EN/HI, ivory/emerald); link from Account in `__DEV__`.

### Why
Lock shared UI to the courtyard system before screen-by-screen pass.

## 2026-11-23 — Redesign Phase 1 (tokens + fonts)

### What
- New courtyard palette (emerald / ivory / saffron) in `src/theme`; temporary teal/coral aliases for call sites.
- Fonts: Fraunces + Tiro Devanagari Hindi loaded; Plus Jakarta 500; Anek 400/600; Sora reserved for logo.
- `Txt` scale/variants updated; Screen/Card/Field/Button start using new tokens.
- `.cursor/rules/aangan-design.mdc` added.

### Why
Align the app with the redesigned website before component/screen passes.

## 2026-11-22 — India launch security foundation

### What
- Production gates: demo OTP/admin only in local demo; online uses Supabase OTP + `profiles.is_admin`.
- Schema + Edge Functions for Razorpay maker subscription, optional order pay, webhooks, account delete.
- Sign-in consent; Privacy Policy & Terms screens; export/delete account; subscribe + pay-online UI.
- `eas.json`, `.env.example`, `SECURITY.md`, `INDIA_LAUNCH_CHECKLIST.md`.

### Why
Move trust to Mumbai backend and payment partner; make the app audit-ready for DPDP/store review (counsel still required).

## 2026-11-19 — Sign-in language picker (English + Hindi)

### What
- Choose **English** or **हिंदी** on sign-in (phone step) and in Account via `LanguagePicker`.
- Welcome language toggle removed (language is set at account creation).

### Why
Reliable language choice without a flaky Welcome control.

## 2026-11-19 — Language switch feels sticky / slow

### What
- Save language in its own AsyncStorage key so a tap no longer rewrites the whole demo store.
- Fixed bug: render was resetting `langRef` back to the old language mid-tap.
- `Txt` picks Devanagari font/line-height from the glyphs (no lang subscription).
- `LangSwitch` rewritten with `TouchableOpacity` + `onPress` (Pressable/onPressIn was not receiving taps).
- Welcome: language control sits above the ScrollView (not inside Hero) so gradient/pattern/scroll cannot block it; Hero/decor force `pointerEvents="none"`.
- Inactive tabs use `freezeOnBlur`; buyer home does not rebuild shops on language change.

### Why
Language must be tappable in one press; Hindi matras must not be clipped.

## 2026-11-19 — Must fixes (review batch)

### What
1. **placeOrder / acceptQuote** — Revalidate shop (`canTakeOrders`), mode, open day/capacity, notice window; reprice from catalogue; return `null` on failure.
2. **Order status** — Role-based transitions only (`allowedStatus`); `demoNext` only for demo shops.
3. **Reviews** — `submitReview` requires membership + `canRate` + one review per person.
4. **Chat** — `sendMessage` / chat screen require `canSeeThread` (buyer or shop owner).
5. **Orders** — Detail screen requires `canSeeOrder`; missing shop shows Empty.
6. **Delivery address** — Hidden until accept (same as pickup), so declined/expired orders don’t leak the address.
7. **Ask-question** — Shop and request quote cards open `ask:<shopId>:<buyerId>` via `threadIdFor`.
8. **Crash / null guards** — Empty screens for missing shop, order/new, request, rate, settings (`Redirect` to setup).
9. **Admin** — Account shows Admin only for phone `9999999999`; `/admin` redirects others; admin store actions gated.

### Why
Close the Must list from the STEP 1 review: broken place/accept paths, status/review/chat membership holes, address privacy, ask→chat, null crashes, and open admin panel.

### Look / feel
No intentional visual redesign. Admin row is hidden for non-admin users; a few missing-entity screens now show Empty instead of blank/crash.
