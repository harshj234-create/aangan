# Phase 1 inventory — Courtyard Editorial merge

> **Superseded (30 Nov 2026):** society / bulk / customers / occasions routes and admin desk exist; online wiring is in `src/data/online.ts` + migration `004_online_hardening.sql`. Keep this file as historical inventory only.

Stopped after inventory. **No restyle. No Vite conversion.** Product stays Expo.

**Expo repo:** `/Users/jains/Documents/aangan-app`  
**App:** Aangan v0.2.0 (`package.json` / `app.json`), Expo SDK 58, Expo Router, TypeScript, Reanimated, react-native-svg.

Reference copies already in this repo (from Downloads / earlier prompts):

- `docs/prompts/stitch-guide.md` ← `claude_code_project_guide_claude.md`
- `docs/prompts/aangan-cursor-merge-prompt.md`
- `docs/prompts/cursor-prompt-security.md`, `cursor-prompt-app-redesign.md`, `monorepo-firebase-security.md`
- Vite prototype (visual only): `design/prototype/`
- Motion KEEP list: `docs/motion-and-watermarks.md`

`docs/prompts/stitch-prompt-pack.md` (B1–B4) was **not found** on disk.

This folder is **not a git repository** (no `.git`). Phase 1 cannot be committed until git is initialised.

---

## 1. Tech stack check

| | Product (this repo) | Stitch guide / Vite prototype | Merge prompt |
|---|---|---|---|
| Runtime | **Expo React Native** 0.88, React 19, `expo-router` ~58 | Vite 6 + vanilla JS + Tailwind | **Keep Expo** |
| Language | TypeScript | JavaScript | TypeScript |
| Backend in app | **Supabase** (`src/data/supabase.ts`, `@supabase/supabase-js`). Demo: AsyncStorage. | None (static HTML) | Prompt says Firebase; **live v0.2 is Supabase**, not Firebase |
| Admin | In-app `src/app/admin.tsx` (makers / orders / reports / feedback) | `admin.html` Vite desk | Next.js `apps/admin` — **not present** |
| Motion | Reanimated 4.7 (`Intro` only) | CSS + canvas-confetti | Keep Reanimated intro |
| Fonts loaded | Fraunces, Plus Jakarta Sans, Tiro Devanagari Hindi, Anek Devanagari, Sora | Fraunces **and Newsreader** | **Fraunces only** (already true in the app) |

**Confirmed:** the product is Expo RN, not Vite. Do not convert.

Lint: no `expo lint` script. Tests: none in the app. Typecheck: `bun`/`npx` `tsc --noEmit` via `"typecheck"`.

---

## 2. Route map vs guide screens

Guide (Stitch + merge prompt) vs existing Expo Router files under `src/app/`.

### Mobile chrome

| Guide | App today | Gap |
|---|---|---|
| Header: society cluster + EN/हिंदी toggle | Buyer hero shows `me.area` pin only. Language: sign-in + Account `LanguagePicker`, not a persistent header toggle | Add cluster selector + header language later (Phase 4) |
| Buyer tabs: Home, Requests, Orders, Account | `/buy` those four | Match |
| Maker tabs: Today, Requests, Orders, Customers; Shop under Account | `/sell`: Today, Orders, Requests, **Shop**, Account (5 tabs). No Customers | Extra Shop tab; no Customers |
| Ivory bar, top hairline, active emerald | `src/components/tabs.tsx` | Match look; KEEP motion |

### Buyer / shared

| Guide screen | Route | Status |
|---|---|---|
| Welcome | `/welcome` | Present (Hero + watermarks) |
| Sign-in / about you | `/sign-in`, `/about-you` | Present |
| Buyer home + search + makers | `/buy` | Present |
| Maker / shop card | `/shop/[id]`, `ShopCard` | Present: verified, FSSAI, km, rating. **No** “Order by 6 pm for tomorrow” cutoff line |
| Request + quotes | `/request/new`, `/request/[id]`, `/quote/[id]`, `/buy/requests` | Quotes list exists; no dedicated comparison layout |
| Orders list + tracking | `/buy/orders`, `/order/[id]`, `/order/new` | Timeline steps match placed→…→completed; **static** (see motion doc) |
| Account | `/buy/account` | Present |
| Society page | — | **Missing** |
| Bulk / office enquiry + proposal | — | **Missing** |
| Occasions | — | **Missing** |
| Chat | `/chat/[id]` | Extra vs Stitch mobile prototype |
| Rate / report / legal | `/rate/[id]`, `/report`, `/legal/*` | Extra, keep |

### Maker

| Guide | Route | Status |
|---|---|---|
| Today | `/sell` | Present + Hero watermarks |
| Requests / orders | `/sell/requests`, `/sell/orders` | Present |
| Customers + manual orders | — | **Missing** |
| Ask for payment (maker UPI VPA) | payments via Razorpay helpers | No “pay to maker’s own VPA” screen |
| Shop / product / verify / share / settings | `/sell/shop`, `/maker/*` | Present; Shop is a tab not under Account |
| Subscribe / plans | `/subscribe` | Present. Merge says `config/app.plansEnabled = false` — **that flag does not exist**; `requireMakerSubscription` in `src/config/launch.ts` is true in prod/online |

### Admin (separate web app — Phase 5)

| Guide | App today |
|---|---|
| Next.js `apps/admin`, emerald sidebar, 1440 | Not a Next app. Phone `src/app/admin.tsx` |
| Verification queue Pending / Checks done / Approved + selfie, FSSAI, bank-name; “Bank check: pending provider” | Simple maker list; **do not** add fake penny-drop pass |
| Bulk kanban | Missing |
| Societies + WhatsApp digest (copy, no auto-post) | Missing |

Stitch prototype tabs (Home / Explore / Request / Orders / You) are a **5-tab buyer** sketch. Merge prompt’s 4-tab buyer + 4-tab maker is the target, not the prototype’s Explore tab.

---

## 3. Token differences vs merged Courtyard tokens

**Keep (already in `src/theme/index.ts` and `.cursor/rules/aangan-design.mdc`):**  
emerald `#0F4D3B`, emeraldDeep `#0A3A2C`, emeraldNight `#072A20`, ivory `#FBF6EC`, ivory2 `#F3EBDB`, panel `#FFFCF5`, line `#E2D7C1`, fieldLine `#8F8573`, saffron `#D9963A`, saffronPressed `#C38734`, onSaffron `#2B1600`, saffronSoft `#E8C089`, saffronInk `#825A23`, ink `#14261F`, inkMuted `#56655D`, mistOnEmerald `#BFD3C6`, danger `#B42318`, white `#FFFFFF`.

**Add in Phase 2 (missing from theme):**

| Token | Hex |
|---|---|
| emeraldLight | `#1B6550` |
| emeraldTint | `#E8F3EE` |
| emeraldSurface | `#F4F9F6` |
| saffronLight | `#F4BA68` |
| saffronSubtle | `#FDF6EB` |
| ivoryContainerLow | `#F7F1E5` |
| ivoryContainerMid | `#F2EBDC` |
| ivoryContainerHigh | `#EAE1D0` |
| inkSubtle | `#7F9188` (labels only) |
| successBg | `#E8F5EF` |
| dangerBg | `#FCEBEB` |

**Close but not the merge tokens (do not treat as the new names):**  
`dangerTint` `#F5E4E1` ≠ `dangerBg` `#FCEBEB`; `successTint` `#E3E8DD` ≠ `successBg`; `cream` / photo tints extra.

**Shadows:** theme `shadow` is offset 0/6, radius 16, opacity 0.08, colour `#14261F`. Merge: cards 0/1 r3 op 0.05 `#1B2420`; elevated sheets/toasts 0/8 r24 op 0.12 `#0F4D3B`. Input focus also uses a glow (KEEP as existing motion/chrome).

**Radius:** buttons 4, photos 12, cards 20, chips pill — close to merge (badges 8, cards 16–20).

**Peacock hexes** (`#0B5C54`, `#08443E`, `#FF7A50`, `#1F0B03`, `#A33A12`, `#FF9470`, `#D9EEEA`, `#FFE7DD`, `#F5F8F7`, `#0E2421`, `#9FD8CE`): **not in `src/`**. Only mentioned in prompt docs. Theme still has **aliases** `teal` / `coral` mapped onto emerald/saffron for old `Badge`/`Notice` prop names.

**Stitch guide ink/line that we must not adopt as product tokens:** `#0A3428`, `#1B2420`, `#526059`, `#D8CFBF`, `#A83232` — merge says keep live website pairs instead.

**Newsreader:** in Stitch DESIGN.md / guide only. Do not add.

---

## 4. Gurugram

**Expo app `src/`:** no Gurugram / Gurgaon.

Launch cluster in seed: Indirapuram, Vaishali, plus **Vasundhara** (not in the four-area list). Noida / Greater Noida West appear only as copy placeholder (`storyPh`), not as seed shops.

**Reference only (do not ship as product copy):**

- `docs/prompts/stitch-guide.md` — “NCR Core: Indirapuram, Vaishali, Noida, **Gurugram**”
- `design/prototype/src/i18n.js` — `Green Courtyard · Gurugram`
- `design/prototype/src/admin.js` — same line

---

## 5. Checks run this phase

- Typecheck: `npm run typecheck` (no app code changed).
- Lint / unit tests: **no scripts** in `package.json`.
- Git commit: **skipped** — not a git repo.

---

## What I must do by hand

1. **Git:** this directory has no `.git`. Initialise or open the real remote if you want Phase 1 committed.
2. **`stitch-prompt-pack.md`:** supply B1–B4 if it lives elsewhere so society / bulk / customers / occasions can be mapped in Phase 4.
3. **Backend name:** merge prompt says Firebase; v0.2 is **Supabase (Mumbai)**. Confirm we keep Supabase.
4. **Plans:** confirm whether `/subscribe` stays hidden behind a new `plansEnabled = false` or stays as today’s `requireMakerSubscription`.
5. **Logo / splash assets:** only if you adopt a new Stitch mark (Phase 3 / 6).
6. **KYC:** no penny-drop simulation; real provider later.
7. **Hindi:** native review of copy later (Phase 6).
8. **Vasundhara** in seed: keep or fold into Indirapuram / Vaishali / Noida / Greater Noida West.

---

## Stop

Phase 2+ not started. Reply **next** to continue (tokens, `src/lib/motion.ts`, `<CourtyardWatermark />`, shared components, design-check watermarks).
