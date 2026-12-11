# Cursor prompt: bring the Aangan app in line with the new website

Paste everything below the line into Cursor (Agent mode) at the root of the Aangan app repo (Expo, Expo Router, TypeScript). Work in the phases at the end and stop after each one.

---

## Who you are and how to work

You are a senior React Native designer-engineer working on **Aangan**, a marketplace in India where buyers order from people who make things at home (home makers). The website has just been redesigned, and the app must now match it: same colours, same fonts, same calm, elegant style, same wording rules.

Rules:
- **Read the repo first.** Find the theme file (likely `src/lib/theme.ts` or a shared `tokens.ts`), the shared UI components (likely `src/components/ui.tsx`), the logo component (`Logo.tsx`), the font loading in the root `_layout.tsx`, the i18n strings, and every screen. Before changing anything, write me a short list of the files you will touch.
- **Change the design system, not each screen by hand.** Screens must use theme tokens and shared components; replace any hard-coded colour, font name or radius you find with a token.
- Keep all existing behaviour, navigation, data and tests working. This is a visual and wording update, not a rewrite.
- English and Hindi must both work on every screen. Hindi must read naturally; mark any line you are unsure of with `// TODO native review`.
- After each phase: run the type check and lint, summarise what changed, list anything I must do by hand, and **wait for me to say "next"**.
- Create or update `.cursor/rules/aangan-design.mdc` with the tokens and rules below so they stay in context.

## The design direction

**Quiet, editorial elegance.** A warm courtyard at dusk: deep emerald, ivory paper, a touch of antique saffron. Large serif headlines, plenty of space, thin hairlines instead of boxes and heavy cards, few colours used with intent. It should feel like a well-made invitation, not a government app and not a flashy delivery app. It replaces the old "Peacock" look (teal `#0B5C54` and coral `#FF7A50`); none of the old teal or coral should remain.

### Colour tokens (replace the old palette completely)

| Token | Value | Use |
| --- | --- | --- |
| `emerald` | `#0F4D3B` | Main brand colour: headers, hero bands, primary surfaces, selected tab, links on ivory |
| `emeraldDeep` | `#0A3A2C` | Pressed states on emerald, deeper bands |
| `emeraldNight` | `#072A20` | Status bar area on emerald screens, very dark accents |
| `ivory` | `#FBF6EC` | Main screen background for reading and forms; text on emerald |
| `ivory2` | `#F3EBDB` | Input fill, quiet panels on ivory |
| `panel` | `#FFFCF5` | Cards and sheets on ivory |
| `line` | `#E2D7C1` | Hairlines and dividers on ivory |
| `lineOnEmerald` | `rgba(251,246,236,0.18)` | Hairlines on emerald |
| `fieldLine` | `#8F8573` | Input borders (meets 3:1 contrast) |
| `saffron` | `#D9963A` | Primary buttons, the logo dot, small marks. Never large areas |
| `saffronPressed` | `#C38734` | Pressed primary button |
| `onSaffron` | `#2B1600` | Text and icons on saffron buttons |
| `saffronSoft` | `#E8C089` | Highlighted words and small labels on emerald |
| `saffronInk` | `#825A23` | Small labels and numbers on ivory |
| `ink` | `#14261F` | Main text on ivory |
| `inkMuted` | `#56655D` | Secondary text on ivory |
| `mistOnEmerald` | `#BFD3C6` | Secondary text on emerald |
| `danger` | `#B42318` | Errors only |

Colour balance on any screen: mostly emerald and ivory, saffron for about one element in ten (the main button, one highlighted word, the logo dot). Saffron is kept rare and muted on purpose so emerald, saffron and white never read like the national flag.

Every text and background pair must reach at least 4.5:1 contrast (3:1 for text 24 px and above). The pairs above were checked; if you introduce a new pair, check it.

### Typography

- **Headlines and display:** Fraunces (`@expo-google-fonts/fraunces`): `Fraunces_400Regular`, `Fraunces_500Medium`, `Fraunces_400Regular_Italic`. Use 500 for headings on small phone screens so thin strokes hold up. One italic, saffron-coloured phrase per heading at most (for example "Home-made, *near you.*").
- **Body and UI:** Plus Jakarta Sans (already installed): 400, 500, 600. Buttons and labels 600. Remove 800 ExtraBold from use.
- **Hindi headlines:** Tiro Devanagari Hindi (`@expo-google-fonts/tiro-devanagari-hindi`): `TiroDevanagariHindi_400Regular`. No italics in Hindi; the highlighted phrase is shown by colour only.
- **Hindi body:** Anek Devanagari (already installed): 400, 500, 600.
- **Sora** stays only in the "aangan" wordmark inside the logo. Nowhere else.
- Type scale (phone): display 40/44, h1 32/38, h2 26/32, h3 20/26, body 17/26, small 14/20, label 12 uppercase with letter spacing 1.5 (Hindi labels: 14, no uppercase, spacing 0.5). Body never below 16. Respect the system font size setting (`allowFontScaling` on, test at the largest size).
- Extend the shared `Text` component with variants: `display`, `h1`, `h2`, `h3`, `body`, `small`, `label`, each picking the right family for the active language.

### Shape, spacing and depth

- Spacing scale on 8: 4, 8, 16, 24, 32, 48, 64. Screen side padding 22.
- Radius: 4 for buttons and inputs (slightly squared, refined), 12 for photo tiles, 20 for cards and bottom sheets. Remove pill-shaped buttons; chips and status tags may stay round.
- No drop shadows except one soft shadow on floating elements (bottom sheet, toast). Separate content with 1 px hairlines rather than bordered boxes.

### Components

- **Primary button:** saffron fill, `onSaffron` text, height 52, radius 4, Plus Jakarta Sans 600 16. Pressed: `saffronPressed` and a 0.98 scale. Disabled: 40% opacity. Full width at the bottom of forms.
- **Secondary action:** text link with a right arrow, underlined with a 1 px line; emerald on ivory, ivory on emerald.
- **Inputs:** `ivory` or `ivory2` fill, 1 px `fieldLine` border, height 52, radius 4, label above in 14/600. Focus: emerald border plus a soft emerald glow. Error: `danger` border and message below.
- **Section label:** small uppercase label with a 28 px hairline before it (for example "— HOW IT WORKS"), saffronSoft on emerald, saffronInk on ivory.
- **Numbered lists:** "01, 02, 03" in Fraunces italic (saffron), each item separated by a hairline. Use these instead of rows of identical icon cards.
- **Cards and list rows:** `panel` on ivory with radius 20 and no border, or plain rows separated by hairlines.
- **Status tags:** New = saffron fill with `onSaffron` text; Reply = outline in `fieldLine`; Paid or Done = emerald fill with ivory text.
- **Tab bar:** ivory background, top hairline, icons 1.5 px line style; the active tab in emerald with its label, inactive in `inkMuted`. No floating pill bar.
- **Headers:** large titles in Fraunces on ivory screens; on emerald hero screens, ivory text and the faint courtyard ornament (below).
- **Icons:** one thin line set (lucide-react-native or the existing set, at stroke 1.5). No emoji as icons.
- **Empty states:** a small line illustration or the courtyard mark at low opacity, one Fraunces sentence, one action.
- **Motion:** short and calm (150 to 250 ms); respect the system "reduce motion" setting.

### Logo and app identity

- The courtyard mark stays the same shape: a rounded square seen from above, a doorway gap at the bottom, a dot in the middle. **Recolour it:** lines ivory on emerald backgrounds or emerald on ivory backgrounds; the dot is always saffron `#D9963A`. Wordmark "aangan" in Sora Bold with "आँगन" in Anek Devanagari below.
- A large, very faint version of the mark (ivory at about 9% opacity, thin lines) can sit behind hero areas as an ornament, cropped by the screen edge.
- Update the app icon, adaptive icon background (emerald), splash screen (emerald background, ivory mark with saffron dot) and the status bar style to match. If the launch animation ("Give and take") exists in code, recolour it: maker figure saffron, buyer figure ivory, on emerald; the dot pops in saffron at the end.

## Wording rules (match the website)

- **Lead with the buyer, welcome both sides.** The welcome screen offers two equal choices: **"I want to buy"** first and **"I make things at home"** second (Hindi: "मुझे खरीदना है" / "मैं घर पर चीज़ें बनाता/बनाती हूँ").
- Main line everywhere: **"Home-made, near you."** / **"घर का बना, आपके पास।"** Maker line: "You have the talent. We bring the orders." / "हुनर आपका। ऑर्डर हम लाएँगे।" Buyer line: "Tell us what you need. Makers near you send their price." / "बताइए आपको क्या चाहिए। पास के कारीगर अपना दाम भेजेंगे।"
- **Do not mention cost or fees to makers anywhere yet** (no "free to join", no fee amounts, no commission talk). Plans will be announced before launch. "Free for buyers" is allowed.
- Keep the promises the app must keep true: "Verified makers", "Reviews only from real orders", "Your number is shared only with a buyer whose order you accept."
- Plain, warm words. No jargon. Hindi written for people, not translated word for word.

## Photos

- Wherever the app shows a placeholder for category or product images (welcome, category list, empty catalogue), use four category images: baking, festival sweets, stitching, mehndi. I will add them to `assets/photos/` as `baking.jpg`, `sweets.jpg`, `stitching.jpg`, `mehndi.jpg` (portrait 4:5). Until they exist, show a soft tinted tile (`#EFE0C4`, `#E3E8DD`, `#F1E3CF`, `#E8DCCB`) with the courtyard mark at low opacity, never a broken image.
- Use `expo-image` with a blurhash or tinted placeholder and rounded corners of 12.

## Phases (stop after each)

1. **Tokens and fonts:** replace the palette in the theme file, add the new font packages and load them in the root layout (keep the splash screen until fonts load), add the `Text` variants, update `.cursor/rules/aangan-design.mdc`. Search the repo for every old colour (`#0B5C54`, `#08443E`, `#FF7A50`, `#1F0B03`, `#A33A12`, `#FF9470`, `#D9EEEA`, `#FFE7DD`, `#F5F8F7`, `#0E2421`, `#9FD8CE`) and every hard-coded font name, and replace them with tokens. Report anything you could not map.
2. **Shared components:** buttons, inputs, section label, numbered list, cards, rows, status tags, tab bar, headers, empty state, toast and bottom sheet in the new style. Add a hidden "Design check" screen in development builds that shows every component in English and Hindi, on ivory and on emerald.
3. **Logo, icon, splash, launch animation** in the new colours.
4. **Screens:** apply the new style and wording to every screen (welcome, sign-in, setup, the maker tabs, listing editor, catalogue, buyer screens, and any others you find). The welcome screen gets the emerald hero with "Home-made, near you.", the faint courtyard ornament and the two choices. Reading-heavy and form screens use ivory.
5. **Check and polish:** contrast check of every text and background pair in use (write the results to `docs/contrast.md`), largest system font size, small Android phone (360 px wide) and a large iPhone, Hindi on every screen, reduce-motion on, screen reader labels on icons and buttons. Fix what fails and list anything left.

## Definition of done

- No teal or coral left anywhere (code, assets, splash, icon).
- Every screen uses tokens and shared components; no hard-coded colours or font names outside the theme.
- English and Hindi both look right; no text is cut off at large font sizes.
- Type check and lint pass; the app runs in Expo and in a development build.
- A short "What I need from you" list (for example the four photos, new icon export check).
