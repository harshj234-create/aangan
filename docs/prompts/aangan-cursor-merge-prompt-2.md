# Aangan: merge the Stitch "Courtyard Editorial" guide into the existing app (Cursor)

Written 30 November 2026. Source: the owner's uploaded guide `claude_code_project_guide_claude.md` (made with Stitch's output), reconciled with the real app (Expo + Firebase, v0.2) and the project decisions.

## What was changed from the uploaded guide, and why

| Uploaded guide says | Use instead | Why |
|---|---|---|
| Vite + plain JavaScript + Tailwind web app | **Keep Expo (React Native) + Expo Router + TypeScript + Firebase.** Keep the Vite prototype only as a reference in `design/prototype/` | Your app (v0.2), Firebase backend, security plan and Play Store plan are all React Native. A Vite site isn't an Android app. |
| Admin as `admin.html` (Vite) | Admin as a small web app (Next.js) as in the build prompts. The guide's admin features (verification queue, kanban bulk desk, digest composer) are kept. | Needs secure server-side writes through Firebase functions. |
| Gurugram in the launch cluster | **Indirapuram, Vaishali, Noida, Greater Noida West only** | Gurugram is in Haryana. Goods sold by unregistered makers must stay within UP (GST). |
| Dark emerald #0A3428, ink #1B2420, muted #526059, hairline #D8CFBF, error #A83232 | Keep the live website's values: #0A3A2C, #14261F, #56655D, #E2D7C1, #B42318. **Add** the guide's new tints (emerald tint #E8F3EE, saffron subtle #FDF6EB, ivory containers #F7F1E5 / #F2EBDC / #EAE1D0, success bg #E8F5EF, error bg #FCEBEB) | One brand across website and app; the existing pairs already pass contrast checks. |
| Two serif fonts (Fraunces and Newsreader) | **Fraunces only** | One serif keeps the look consistent and the app lighter. |
| Card radius 12/16, card shadows | Cards radius 16–20; the guide's very soft card shadow is allowed on cards only | Close to both; keeps the hairline, low-shadow feel. |
| `maximum-scale=1, user-scalable=no` | **Don't block zoom or large system fonts** | Blocks people with weak eyesight. |
| "RWA community rebates" | Not decided; leave out of the UI for now | Not part of the agreed plan; costs money. |
| Penny drop and FSSAI checks "simulated" | Real checks later through a KYC provider via Cloud Functions; show as "Under review" until then | No fake verification in production. |

---

## The Cursor prompt (paste in Agent mode at the root of the Aangan app repo)

Before pasting: put the uploaded guide in `docs/prompts/stitch-guide.md`, the Stitch export (if any) in `design/prototype/`, and the earlier prompts in `docs/prompts/` (security, redesign, build prompts).

```
You are the lead React Native engineer on Aangan (Expo, Expo Router, TypeScript, Reanimated, react-native-svg; backend Firebase). A new design guide was produced with Google Stitch: docs/prompts/stitch-guide.md (and a Vite/Tailwind prototype in design/prototype/ if present). Your job: bring the existing app in line with that guide's look and screens WITHOUT changing the tech stack, and WITHOUT losing the existing app's transitions, launch animation and watermarks.

## Hard rules
- Do not convert the app to Vite, Tailwind or plain JavaScript. Translate the guide's Tailwind classes into the app's theme tokens and StyleSheet / shared components. The prototype is a visual reference only; don't copy its HTML or JS.
- Keep everything in docs/prompts/cursor-prompt-security.md (deny by default, server decides, contacts revealed only after acceptance, no secrets in the app).
- Launch area is Indirapuram, Vaishali, Noida and Greater Noida West. Remove Gurugram anywhere it appears.
- English and Hindi on every screen. Hindi headlines Tiro Devanagari Hindi, Hindi body Anek Devanagari, switched by the app's language setting. Never block font scaling or zoom.
- Show no maker fees or plan prices. Plans stay behind config/app.plansEnabled = false.
- After each phase: type check, lint, tests, a short summary, "What I must do by hand", then wait for "next". Commit after each phase.

## Design tokens (merge; this is the single source of truth)
Keep existing: emerald #0F4D3B, emeraldDeep #0A3A2C, emeraldNight #072A20, ivory #FBF6EC, ivory2 #F3EBDB, panel #FFFCF5, line #E2D7C1, fieldLine #8F8573, saffron #D9963A, saffronPressed #C38734, onSaffron #2B1600, saffronSoft #E8C089, saffronInk #825A23, ink #14261F, inkMuted #56655D, mistOnEmerald #BFD3C6, danger #B42318.
Add from the guide: emeraldLight #1B6550, emeraldTint #E8F3EE, emeraldSurface #F4F9F6, saffronLight #F4BA68, saffronSubtle #FDF6EB, ivoryContainerLow #F7F1E5, ivoryContainerMid #F2EBDC, ivoryContainerHigh #EAE1D0, inkSubtle #7F9188 (labels only; check contrast; never body text), successBg #E8F5EF, dangerBg #FCEBEB, white #FFFFFF.
Fonts: Fraunces (headlines), Plus Jakarta Sans (body/UI), Tiro Devanagari Hindi, Anek Devanagari, Sora (wordmark only). Don't add Newsreader.
Radius: 4 buttons and inputs, 8 badges, 12 photos, 16–20 cards and sheets, full round for status pills and chips.
Shadows: cards may use the soft shadow (offset 0/1, radius 3, opacity 0.05, colour #1B2420); floating sheets and toasts use the elevated one (offset 0/8, radius 24, opacity 0.12, colour #0F4D3B). Nothing else.
Hairlines: 1px line colour everywhere boxes would otherwise be used.
Touch targets at least 44×44 (48 preferred). Press feedback: scale 0.97–0.98 over 100ms.
Record the merged tokens in .cursor/rules/aangan-design.mdc and in the theme file; remove any old Peacock colours (#0B5C54, #08443E, #FF7A50, #1F0B03, #A33A12, #FF9470, #D9EEEA, #FFE7DD, #F5F8F7, #0E2421, #9FD8CE).

## KEEP from the old app: transitions, launch animation, watermarks (most important)
Phase 1 must inventory these and Phase 2 onwards must preserve them. Recolour them only; don't remove or simplify them.
1. "Give and take" launch animation: the maker passes a parcel, the buyer pays, both hop, they step back, and the dot lands to complete the logo. Keep the owner's settings: full animation on every open, tap to skip, a still logo when reduce motion is on, and "Play the welcome animation again" in Account. Recolour on emerald: maker figure saffron, buyer figure ivory, the final dot saffron. If the logo changes later, the last frame must end on the new logo: keep the logo in one shared component the animation uses.
2. Watermarks: the faint repeating courtyard-logo pattern in the hero bands (welcome, buyer home, maker Today) and the large single faint courtyard mark cropped by the screen edge. Keep both as one reusable <CourtyardWatermark variant="pattern|single" /> component. Colour ivory on emerald at about 6–9% opacity (emerald on ivory at about 5%). It must never reduce text contrast and must be hidden from screen readers.
3. Screen and element transitions: list every Reanimated / Animated usage, every entering/exiting/layout animation, every Expo Router screen transition option (stack animation, modal presentation, tab change), the button press scale, the bottom sheet and toast motion, the status timeline step animation, and any shimmer/skeleton loaders. Keep timings and easing; adjust only colours. New screens use the same motion presets: put them in src/lib/motion.ts (durations 150–250ms, the existing easing curves, a reduce-motion check), and reuse them instead of new ad-hoc animations.
4. Festival variant: if the "rangoli bloom" variant of the launch animation exists, keep it behind a config flag.
Write the inventory to docs/motion-and-watermarks.md with file paths, before and after.

## Screens to align with the guide (map each to the existing routes; don't duplicate)
- Mobile header: society cluster selector + English/हिंदी toggle.
- Bottom tab bar: 4 tabs per role (buyer: Home, Requests, Orders, Account; maker: Today, Requests, Orders, Customers; Shop moves under Account or a top button). Ivory bar, top hairline, active emerald.
- Maker card: verified badge, FSSAI badge for food makers, order cutoff ("Order by 6 pm for tomorrow"), distance, rating, completed orders.
- Order tracking: progressive step timeline (placed → accepted → being made → ready → delivered → completed) with the existing timeline animation.
- Everything else from docs/prompts/stitch-prompt-pack.md (B1–B4) that isn't built yet: society page, request with quotes comparison, bulk/office enquiry and proposal, maker customers and manual orders, ask for payment (UPI link to the maker's own VPA), occasions.

## Extra features taken from Stitch's full-stack prompt (build them in Expo + Firebase, not Express)
- Custom order slip in chat: the maker can send a slip (item, photo, price, eggless yes/no, ready-by date) inside the chat; the buyer taps "Review and order", which goes through the same server checks as createOrder.
- Typing indicator in chat (lightweight, through Firestore presence; no WebSocket server).
- Products get isEggless and leadTimeHours, and titles and descriptions in both English and Hindi (titleEn/titleHi, descriptionEn/descriptionHi), with the Hindi field optional.
- On the live order timeline, a gentle pulse on the current step (off when reduce motion is on).
Don't adopt from that prompt: Express/PostgreSQL/WebSocket server, JWT auth, storing tower or flat number, showing phone numbers before acceptance, mock data in production, or "run without stopping".

## Admin console (separate web app; not inside the phone app)
Build or update the admin in apps/admin (Next.js + Firebase, writes only through role-checked callable functions) with the guide's features:
- Maker verification queue with tabs Pending / Checks done / Approved; a side panel with the work selfie, FSSAI number and bank-name match. Show "Bank check: pending provider" until a real penny-drop provider is connected; never simulate a pass.
- Bulk order desk kanban (New enquiry, Proposal sent, Approved, In production, Delivered, Invoiced) with drag and drop and a split-batch maker allocation counter.
- Societies and WhatsApp digest: society table, digest preview in a WhatsApp-style frame, "Edit featured makers" modal. The admin copies or approves the message; nothing auto-posts.
- Persistent emerald sidebar, 1440px layout, same tokens and fonts.

## Phases (stop after each)
1. Inventory: tech stack check, every animation/transition/watermark (docs/motion-and-watermarks.md), route map against the guide's screens, token differences. No code changes.
2. Tokens, fonts, motion presets (src/lib/motion.ts), <CourtyardWatermark/>, shared components (buttons, inputs, maker card, tags, header, tab bar), hidden "Design check" screen showing every component and both watermarks in English and Hindi.
3. Logo component and launch animation recoloured; splash, app icon and adaptive icon in emerald with ivory mark and saffron dot. Confirm the animation still ends exactly on the logo.
4. Screens restyled to the guide, with existing transitions preserved; new screens added using the motion presets.
5. Admin console features above.
6. Checks: 360px and 412px Android, largest system font, Hindi on every screen, reduce motion (launch animation becomes a still logo; watermarks stay static), contrast results in docs/contrast.md, no Gurugram, no fees shown, no Peacock colours. End with "What I must do by hand" (new logo files if the owner adopts the Stitch logo, real KYC provider, photos, native Hindi review).

## Definition of done
Same stack as before; the app looks like the Stitch guide; the launch animation, watermarks and transitions still work exactly as before in the new colours; English and Hindi both right; type check, lint and tests pass; runs in a development build on a real Android phone.
```
