# Courtyard contrast (Phase 6)

WCAG 2.1 **AA for normal text is 4.5:1**. Large text / UI chrome can use 3:1. Ratios computed from relative luminance (sRGB). Tokens: `src/theme/index.ts`.

Formula: `(L1 + 0.05) / (L2 + 0.05)` with linearized sRGB channels.

## Pass (≥ 4.5:1) — use for body and controls

| Pair | Fg / bg | Ratio |
|---|---|---|
| Ink on ivory | `#14261F` / `#FBF6EC` | **14.69** |
| Ink on panel | `#14261F` / `#FFFCF5` | **15.45** |
| Ink on ivory2 | `#14261F` / `#F3EBDB` | **13.35** |
| Ink on emerald tint | `#14261F` / `#E8F3EE` | **13.93** |
| Ink on saffron subtle | `#14261F` / `#FDF6EB` | **14.74** |
| Ink muted on ivory | `#56655D` / `#FBF6EC` | **5.71** |
| Ink muted on panel | `#56655D` / `#FFFCF5` | **6.00** |
| Emerald on ivory | `#0F4D3B` / `#FBF6EC` | **9.09** |
| Emerald light on ivory | `#1B6550` / `#FBF6EC` | **6.45** |
| Emerald deep on ivory | `#0A3A2C` / `#FBF6EC` | **11.78** |
| Ivory on emerald | `#FBF6EC` / `#0F4D3B` | **9.09** |
| Ivory on emerald deep | `#FBF6EC` / `#0A3A2C` | **11.78** |
| Ivory on emerald night | `#FBF6EC` / `#072A20` | **14.32** |
| Mist on emerald | `#BFD3C6` / `#0F4D3B` | **6.22** |
| Mist on emerald night | `#BFD3C6` / `#072A20` | **9.81** |
| Saffron soft on emerald | `#E8C089` / `#0F4D3B` | **5.75** |
| Saffron ink on ivory | `#825A23` / `#FBF6EC` | **5.67** |
| Saffron ink on saffron subtle | `#825A23` / `#FDF6EB` | **5.69** |
| On-saffron on saffron button | `#2B1600` / `#D9963A` | **6.88** |
| On-saffron on pressed saffron | `#2B1600` / `#C38734` | **5.61** |
| Danger on ivory | `#B42318` / `#FBF6EC` | **6.10** |
| Danger on danger bg | `#B42318` / `#FCEBEB` | **5.70** |
| Emerald on success bg | `#0F4D3B` / `#E8F5EF` | **8.74** |

## Fail body 4.5:1 — do not use as body copy

| Pair | Fg / bg | Ratio | Rule |
|---|---|---|---|
| **inkSubtle on ivory** | `#7F9188` / `#FBF6EC` | **3.09** | Labels only (already in theme comment). Never body. |
| inkSubtle on panel | `#7F9188` / `#FFFCF5` | **3.25** | Same. |
| fieldLine on ivory | `#8F8573` / `#FBF6EC` | **3.38** | Input **hairline**, not text. |
| saffron on emerald | `#D9963A` / `#0F4D3B` | **3.90** | Accent / logo **dot** only. Not sentences. |
| ivory on saffron | `#FBF6EC` / `#D9963A` | **2.33** | Not used as body. Buttons use `onSaffron`. |
| saffronLight on ivory | `#F4BA68` / `#FBF6EC` | **1.62** | Decorative fill only. |

`line` `#E2D7C1` is a hairline, not a text colour.

## App usage that matches this table

- Body: ink / inkMuted on ivory or panel.
- Hero secondary: mistOnEmerald on emerald (pass).
- Primary button: onSaffron on saffron (pass).
- `inkSubtle` only on `Txt v="label"` in Design check.

Date: 30 Nov 2026. Method: WCAG 2.1 relative luminance, not a device meter.
