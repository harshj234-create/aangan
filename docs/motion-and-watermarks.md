# Motion and watermarks inventory (Phase 1)

**Rule:** KEEP all of the following. Later phases may recolour only. Do not remove, simplify, or replace timings/easing. `before` = current app. `after` = keep (recolour only).

There is no `src/lib/motion.ts` yet (Phase 2). The only Reanimated usage is the launch intro.

---

## 1. Give and take launch animation — KEEP

| | |
|---|---|
| Files | `src/components/Intro.tsx`, overlay in `src/app/_layout.tsx`, replay in `src/components/AccountScreen.tsx` (`actions.replayIntro` in `src/data/store.tsx`) |
| Shared logo | Last frame is a courtyard path + saffron centre dot drawn in `Intro.tsx`, not the `Logo` / `LogoMark` component. Phase 3 should end on the shared logo without changing the beat. |

**Owner settings (already in code, KEEP):**

- Full animation on **every** open (`full` starts `true` in `_layout.tsx`).
- Tap anywhere to skip (`Pressable` `onPress={onDone}`).
- Reduce motion (`useReducedMotion`): still logo (walls + dot + wordmark), ~700 ms then dismiss.
- Account: “Play the welcome animation again” / `replayIntro`.

**Sequence (full, ~3 s):** walls fade in 300 ms → people 300 ms (delay 200) → parcel in 200 ms (delay 500) then arc 550 ms (bezier 0.4,0,0.2,1) → coin same (delay 800/900) → hops 175+175 ms (delays 1450 / 1500) → leave 330 ms `Easing.in(quad)` (delay 1850) → saffron dot `Easing.back(2.2)` 350 ms (delay 2050) → halo 800 ms `Easing.out(quad)` (delay 2250) → wordmark 400 ms (delay 2200). Timeout 3000 ms.

**Colours now (already Courtyard, KEEP / recolour only if tokens shift):**

- Stage: `colors.emerald`.
- Maker figure: `colors.saffron`.
- Buyer figure: `colors.ivory`.
- Parcel: saffron; coin: ivory; final dot + halo: saffron.
- Wordmark: Sora ivory + Anek `mistOnEmerald`.

**Festival / rangoli bloom:** not present. No config flag. Do not invent one unless it appears later.

---

## 2. Watermarks — KEEP

No unified `<CourtyardWatermark variant="pattern\|single" />` yet. Two pieces:

### Pattern (repeating courtyard tile)

| | |
|---|---|
| File | `src/components/decor.tsx` → `CourtyardPattern` (`assets/courtyard-tile.png`, `resizeMode="repeat"`, `tintColor`) |
| Used | `Hero` (`src/components/ui.tsx`): ivory-tinted white default, **opacity 0.04** on emerald heroes. Photo placeholders: `Thumb` opacity **0.045** with dark `fg`. Default unused opacity **0.07**. |
| Heroes | Welcome `src/app/welcome.tsx`; buyer home `src/app/buy/index.tsx`; maker Today `src/app/sell/index.tsx`. |

**After:** KEEP pattern. Recolour to ivory on emerald (~6–9%) / emerald on ivory (~5%) in Phase 2 via the shared component. Do not switch back to SVG tiling (comment: SVG was slow on language change).

### Single large mark (cropped by screen edge)

| | |
|---|---|
| File | `src/components/Logo.tsx` → `CourtyardOrnament` (`LogoMark` size 280, right −40, bottom −60, **opacity 0.09**, ivory walls, saffron dot) |
| Used | `Hero` when `ornament` is true (default). |

**After:** KEEP. Recolour only. Hide from screen readers (`importantForAccessibility="no-hide-descendants"` / `accessibilityElementsHidden`). Today: `pointerEvents="none"` only.

---

## 3. Screen and navigator transitions — KEEP

| What | File | Before | After |
|---|---|---|---|
| Root stack | `src/app/_layout.tsx` | `<Stack screenOptions={{ headerShown: false, contentStyle: ivory }}>` — **no** `animation` / `presentation` override (platform default). Intro overlays the stack. | KEEP default. Do not add flashy stack animations. |
| Buyer tabs | `src/app/buy/_layout.tsx` + `src/components/tabs.tsx` | `expo-router/js-tabs` `AppTabs`; `freezeOnBlur: true`; custom ivory bar, top hairline. Press: opacity 0.75. **No** tab transition animation. | KEEP. Guide wants 4 buyer tabs: Home, Requests, Orders, Account — already matches. |
| Maker tabs | `src/app/sell/_layout.tsx` | **Five** tabs: Today, Orders, Requests, **Shop**, Account. Same tab bar. | KEEP motion. Shop-under-Account is a later screen-structure change, not a motion change. |
| No layout entering/exiting | — | No `FadeIn` / `FadeOut` / `LinearTransition` / Reanimated layout animations anywhere except Intro. | KEEP (do not add ad-hoc ones). |

---

## 4. Press scale — KEEP

Instant `transform: scale` while pressed (not a 100 ms timed animation). Reduce-motion skips scale on Button, Card, Chip, Stepper.

| Control | File | Scale |
|---|---|---|
| Primary / secondary Button | `src/components/ui.tsx` | 0.98 |
| Card (tappable) | same | 0.985 + opacity 0.95 |
| Chip | same | 0.96 |
| Stepper ± | same | 0.92 |
| Header back | same | 0.94 |
| TextLink / ListRow / Door / tab | various | opacity only |
| Shop cover buttons | `src/app/shop/[id].tsx` | 0.94 |
| Maker share | `src/app/sell/index.tsx` | 0.94 |
| Category tile | `src/app/buy/index.tsx` | 0.95 |

Guide later wants 0.97–0.98 over 100 ms via `src/lib/motion.ts`. Until then, **keep these values**.

---

## 5. Bottom sheet and toast — KEEP

| | File | Before | After |
|---|---|---|---|
| Sheet | `src/components/ui.tsx` `Sheet` | RN `Modal` `animationType="slide"`, dim `rgba(7,42,32,0.45)`, panel + `shadow` | KEEP slide + timings. Recolour overlay/tokens only. |
| Toast | `src/components/ui.tsx` `Toast` | Mount/unmount, **no** enter/exit animation; `shadow`; ~1800 ms on design-check | KEEP (no extra motion). |

---

## 6. Order status timeline — KEEP

| | |
|---|---|
| File | `src/app/order/[id].tsx` |
| Steps | `placed → accepted → making → ready → delivered → completed` |
| Motion | **None.** Static 26 px dots (emerald if reached, `line` if not) and a ✓. History timestamps via `ago`. |

**After:** KEEP this timeline. Recolour dots only. Do not add a new step animation unless Phase 4 explicitly reuses motion presets **without** changing the step list.

---

## 7. Shimmer / skeleton — none

No shimmer, skeleton, or `Animated` RN core usage in `src/`. Loading uses `ActivityIndicator` on busy buttons. **After:** KEEP (do not add loaders that compete with the intro).

---

## 8. Other decorative motion

| What | Before | After |
|---|---|---|
| Hero gradient | `Gradient` diagonal emerald → emeraldNight (`decor.tsx`) | KEEP |
| Input focus | Emerald border + glow shadow (`ui.tsx` `inputFocus`) | KEEP |
| Toggle | Instant thumb jump, no spring | KEEP |
| Prototype confetti | Vite `canvas-confetti` in `design/prototype/` only — **not in the Expo app** | Do not port |

---

## Phase 2 reminder (do not do now)

- Extract timings into `src/lib/motion.ts` (150–250 ms UI, existing intro easing, reduce-motion helper).
- Unify watermarks as `<CourtyardWatermark variant="pattern" \| "single" />`.
- Recolour only; same files and behaviours as this inventory.
