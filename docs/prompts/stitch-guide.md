# CLAUDE.md — Aangan (आँगन) Architecture & Development Guide for Claude Code

**Product launch cluster (GST / unregistered makers):** Indirapuram, Vaishali, Noida, Greater Noida West only — **not Gurugram** (Haryana). Mentions of Gurugram below are leftover Stitch geography, not the shipping app.

This file provides system context, engineering rules, design tokens, architecture patterns, and command workflows for AI assistants (especially Claude Code) operating on the **Aangan (आँगन)** codebase.

---

## 1. Project Overview & Product Vision

- **Product Name**: Aangan (आँगन) — Hyperlocal verified home-maker marketplace & RWA operations desk.
- **Geography & Context**: High-density gated apartment complexes in India (NCR Core: Indirapuram, Vaishali, Noida, Gurugram).
- **Core Entities**:
  - **Makers**: Neighborhood home-cooks, bakers, regional artisans, and textile crafters operating from home kitchens/workshops.
  - **Buyers**: Residents within the society cluster seeking verified home-made goods, event bulk orders, and custom requests.
  - **RWA & Society Ambassadors**: Resident Welfare Associations co-distributing curated weekly WhatsApp digests for community rebates.
  - **Operations Lead (Admin)**: Regional desk managing KYC verification (penny drop, kitchen selfies, FSSAI), liquidity rebalancing, bulk order split-batches, and dispute arbitration.
- **Key Constraints**:
  - **Mobile-first target**: Budget Android viewports (360px – 412px width reference).
  - **Desktop Admin target**: 1440px wide operational command grid.
  - **Dual-Script Localization**: Native, equal-citizen bilingual experience in **English** and **Hindi (Devanagari)**.

---

## 2. Tech Stack & Environment

- **Build Tooling**: Vite 6+ (Multi-Page App mode)
- **Styling**: Tailwind CSS v3 (`@tailwindcss/forms`, `@tailwindcss/container-queries`, PostCSS, Autoprefixer)
- **Frontend Core**: Vanilla ES6+ Modules (Zero heavy JS framework overhead for maximum mobile performance on low-end hardware)
- **Icons**: Lucide Icons (`lucide` via ES module / SVG symbols)
- **Typography Fonts**:
  - English Headings / Editorial: `Fraunces`, `Newsreader`
  - English Body / UI: `Plus Jakarta Sans`
  - Hindi Headings / Editorial: `Tiro Devanagari Hindi`
  - Hindi Body / UI: `Anek Devanagari`
- **Animation / Canvas**: Native CSS transitions, canvas-confetti, HTML5 Drag and Drop API

---

## 3. Essential Commands

```bash
# Install dependencies
npm install

# Start local development server (binds to 0.0.0.0 for real device Wi-Fi testing)
npm run dev

# Build production bundle into /dist
npm run build

# Preview production build locally
npm run preview
```

---

## 4. Directory Structure

```text
aangan-app/
├── CLAUDE.md                    # This master project instruction guide
├── index.html                   # Mobile Buyer & Maker application entrypoint (360px target)
├── admin.html                   # Web Desktop Admin Operations Console entrypoint (1440px target)
├── vite.config.js               # Multi-page build configuration & network server config
├── tailwind.config.js           # Design system tokens, color scales & typography mapping
├── postcss.config.js            # PostCSS plugins (TailwindCSS & Autoprefixer)
├── package.json                 # Project dependencies and script declarations
├── public/
│   ├── favicon.svg              # Aangan Courtyard vector brand mark
│   └── assets/                  # Static logos, placeholder avatars, sound chimes
├── src/
│   ├── css/
│   │   └── globals.css          # Google Fonts imports, Tailwind layers, hairline utilities, tap effects
│   ├── js/
│   │   ├── i18n/
│   │   │   ├── dictionary.js    # Bilingual English/Hindi copy mappings for all screens
│   │   │   └── translator.js    # Runtime language switch & [data-i18n] DOM translator
│   │   ├── modules/
│   │   │   ├── kanban.js        # B5.4 HTML5 Drag-and-Drop split-batch bulk order pipeline
│   │   │   ├── digest-modal.js  # B5.5 WhatsApp Digest composer & featured maker editor modal
│   │   │   ├── verification.js  # B5.2 Maker KYC dossier validation & penny drop simulator
│   │   │   └── tracking.js      # B2.5 Progressive order status timeline step engine
│   │   └── app.js               # Mobile app state router & bottom tab coordinator
│   └── components/              # Reusable HTML snippets for Vite partials or template injection
│       ├── mobile-header.html   # Society cluster selector + ENG/हिंदी toggle pill
│       ├── mobile-nav.html      # Fixed 4-tab mobile bottom navigation bar
│       ├── maker-card.html      # Verified maker card with FSSAI badge & order cutoffs
│       └── admin-sidebar.html   # Persistent left navigation sidebar for desktop ops desk
```

---

## 5. Design System Tokens (Courtyard Editorial)

When generating or editing HTML/CSS, **strictly respect these design tokens**:

### Brand Color Palette
- **Primary (Forest Emerald)**:
  - Base: `#0F4D3B`
  - Dark: `#0A3428`
  - Light: `#1B6550`
  - Container / Tint: `#E8F3EE`
  - Surface: `#F4F9F6`
- **Accent (Antique Warm Saffron / Ochre)**:
  - Base: `#D9963A`
  - Dark: `#B57827`
  - Light: `#F4BA68`
  - Subtle Bg: `#FDF6EB`
- **Surface (Warm Ivory Canvas)**:
  - Canvas Base: `#FBF6EC`
  - Dim: `#EFE7D8`
  - Bright / White: `#FFFFFF`
  - Container Low: `#F7F1E5`
  - Container Mid: `#F2EBDC`
  - Container High: `#EAE1D0`
- **Ink & Typography Contrast**:
  - Ink High Contrast: `#1B2420`
  - Ink Muted: `#526059`
  - Ink Subtle: `#7F9188`
  - Hairline Border: `#D8CFBF`
- **Semantic Status**:
  - Success: `#1B6550` (Bg: `#E8F5EF`)
  - Warning: `#D9963A` (Bg: `#FDF6EB`)
  - Error: `#A83232` (Bg: `#FCEBEB`)

### Geometry & Elevation
- **Border Radius**:
  - Button / Badge: `rounded` (`4px`) or `rounded-md` (`8px`)
  - Card / Panel: `rounded-xl` (`12px`) or `rounded-2xl` (`16px`)
  - Status Tag / Pill: `rounded-pill` (`9999px`)
- **Hairlines**:
  - Use `border border-[#D8CFBF]` or `.border-subtle` rather than harsh gray borders.
- **Shadows**:
  - Card: `0 1px 3px rgba(27, 36, 32, 0.05), 0 1px 2px rgba(27, 36, 32, 0.04)`
  - Elevated Popover / Toast: `0 8px 24px -4px rgba(15, 77, 59, 0.12)`

---

## 6. Bilingual & Dual-Script Implementation Rules

Claude Code must enforce the following rules whenever handling UI text:

1. **Dual-Script Typography Switching**:
   - English default applies `'Plus Jakarta Sans'` for body text and `'Fraunces'` / `'Newsreader'` for serif headings.
   - When the container or `<html>` has `lang="hi"` or `.lang-hi`:
     - Headings must automatically render in `'Tiro Devanagari Hindi', Georgia, serif`.
     - Body copy, buttons, and badges must render in `'Anek Devanagari', sans-serif`.
2. **Translation Keys (`data-i18n`)**:
   - Avoid hardcoding untranslated strings in UI components. Use `data-i18n="key_name"` attributes to allow runtime toggling via `src/js/i18n/translator.js`.
3. **Number & Currency Formatting**:
   - Indian Rupee symbol (`₹`) is used everywhere (e.g. `₹450`, `₹1,200`).
   - For Hindi interfaces, Indian digit grouping (e.g., `1,00,000` for 1 Lakh) must be honored.

---

## 7. Interactive Feature Specs

### A. Mobile Viewports (index.html)
- Standard viewport meta: `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">`
- Max container constraint: `max-w-md mx-auto` to preserve mobile layout consistency when viewed on wider desktop screens.
- Tactile feedback: apply `.tap-effect` (`active:scale-95 transition-transform duration-100`) on touch targets.

### B. Admin Operations Console (admin.html)
- 1440px desktop grid layout with persistent emerald sidebar (`w-64 bg-[#0F4D3B] text-white`).
- B5.2 Maker Verification Queue: Filter tabs for *Pending (4)*, *Penny Drop Completed*, and *Approved*.
- B5.4 Bulk Order Desk Kanban: HTML5 Drag & Drop columns (*New Enquiry*, *Proposal Sent*, *Approved*, *In Production*, *Delivered*) with split-batch maker allocation counter.
- B5.5 Societies & WhatsApp Digest: Society table with click-to-preview WhatsApp simulator, member count synchronizer, and interactive 'Edit Featured Makers' modal.

---

## 8. Code Style & Conventions for Claude Code

- **Semantic HTML**: Prioritize `<header>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<nav>`, and `<dialog>` tags.
- **Accessible Touch Targets**: All interactive buttons, chips, and links on mobile must meet the minimum 44px × 44px touch area (using padding if visual element is smaller).
- **Reduced Motion**: Always respect `prefers-reduced-motion: reduce` by setting animation durations to near-zero.
- **Pure CSS / Tailwind Utilities**: Do not import heavy UI libraries (Bootstrap, Material UI, Shadcn-React). Rely on the configured Tailwind utility classes.
