---
name: "SabhaSpace — Design System"
description: "A trustworthy, warm-editorial design system for India's Community Hall Booking and Management System, uniting deep navy authority, teal clarity, warm white surfaces, and subtle gold accents."
---

## Overview

SabhaSpace is a commercial community hall discovery, booking, and governance platform connecting families and event organizers with verified hall owners, authorised managers, and platform administrators across India. The visual language blends **Corporate / Modern** reliability with **Editorial Hospitality** warmth: crisp structured grids, generous breathing room, and tactile rounded cards anchored by high-contrast typography.

Every surface is designed to inspire immediate trust during high-stakes event planning—weddings, receptions, naming ceremonies, corporate conferences, and community gatherings—while keeping administrative verification queues, permission controls, and booking calendars clear and scannable.

## Colors

The palette pairs **Deep Navy** (`#0F2744`) for primary brand authority and navigation anchors with **Teal** (`#00696D`) for interactive discovery, availability highlights, and primary booking actions. **Warm White** (`#FAF8F5`) and **Ivory Stone** (`#F5F2EC`) form the canvas so photography of Indian community halls and mandapams feels natural and inviting. **Subtle Gold** (`#C59B27` decorative / `#775A00` accessible text) marks verified trust badges, ratings, and curated highlights without overwhelming the interface.

- **Primary (Deep Navy):** Anchors headers, primary buttons, and key brand moments.
- **Secondary (Teal):** Guides discovery controls, active filters, and availability states.
- **Gold Accent:** Reserved for verification badges, star ratings, and subtle decorative accents.
- **Semantic Statuses:** Strict state-only colors for booking and hall verification (`Approved`, `Pending`, `Additional Information Required`, `Rejected`).

```yaml
colors:
  primary: "#0F2744"
  on-primary: "#FFFFFF"
  primary-container: "#EBF1FF"
  on-primary-container: "#021C39"
  secondary: "#00696D"
  on-secondary: "#FFFFFF"
  secondary-container: "#BDFCFF"
  on-secondary-container: "#002021"
  tertiary: "#775A00"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#FFEFD2"
  on-tertiary-container: "#251A00"
  gold-accent: "#C59B27"
  gold-tint: "#FFEFD2"
  background: "#FAF8F5"
  on-background: "#1B1C1E"
  surface: "#FAF8F5"
  surface-dim: "#E3DFD5"
  surface-bright: "#FFFFFF"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F5F2EC"
  surface-container: "#EFECE4"
  surface-container-high: "#E9E5DC"
  surface-container-highest: "#E3DFD5"
  on-surface: "#1B1C1E"
  surface-variant: "#E0E2EA"
  on-surface-variant: "#44474D"
  outline: "#74777E"
  outline-variant: "#D5D2C8"
  inverse-surface: "#0F2744"
  inverse-on-surface: "#F2F0F3"
  success: "#006D30"
  on-success: "#FFFFFF"
  success-container: "#C5FFCA"
  on-success-container: "#00210A"
  warning: "#9B4500"
  on-warning: "#FFFFFF"
  warning-container: "#FFDBCA"
  on-warning-container: "#331200"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
  shadow: "#0F2744"
  scrim: "#021C39"
```

## Typography

SabhaSpace uses a high-contrast editorial pairing from Google Fonts: **Playfair** for expressive, welcoming display and section headlines, **Instrument Sans** for crisp, legible UI controls, cards, and body copy, and **Spline Sans Mono** for tabular booking references, verification IDs, and pricing figures.

- **Display & Headlines:** `Playfair` sets an authoritative, celebratory tone for hero titles and hall names.
- **Body & UI Labels:** `Instrument Sans` ensures clarity across dense search filters, calendars, and management tables.
- **Monospace:** `Spline Sans Mono` keeps reference codes (`SHB-2026-4812`) and tabular metrics aligned.

```yaml
typography:
  display-lg:
    fontFamily: "Playfair"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Playfair"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Playfair"
    fontSize: 34px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Playfair"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Instrument Sans"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

SabhaSpace is a **desktop-first responsive web application** built on a **12-column max-width grid** (`max-w-[1280px]` centered) with a strict **4px / 8px spacing rhythm**. On desktop (`1280px+`), discovery grids show 3 or 4 cards per row with a sticky top navigation bar and integrated search bar. On tablet (`768px`), grids step down to 2 columns. On mobile (`390px`), grids collapse to 1 column, sidebars tuck into drawers, and page margins narrow from `32px` to `16px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 56px
  page-margin: 32px
```

## Elevation & Depth

Hierarchy relies primarily on **tonal surface layering** (`surface` `#FAF8F5` -> `surface-container-low` `#F5F2EC` -> `surface-container-lowest` `#FFFFFF`) paired with crisp `1px` `outline-variant` (`#D5D2C8`) hairlines. Interactive cards and floating search bars use soft, low-opacity navy-tinted ambient shadows (`shadow-sm`, `shadow-md`) that lift subtly on hover. Heavy drop shadows and neon glows are avoided.

## Shapes

Rounded corners soften the authoritative navy palette and give cards an approachable, hospitality-forward feel. Inputs and buttons use `8px` (`DEFAULT`), hall cards and panels use `16px` (`lg`), featured hero search bars and modals use `20px` (`xl`), and status/verification badges use `full` (`9999px`) pill geometry.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, purposeful, and restrained. Button hover states, filter chip toggles, and card border highlights respond in `150ms` so the platform feels responsive. Drawers, dropdown menus, and modal sheets enter smoothly over `250ms` with deceleration easing. Nothing loops or bounces. All animations respect `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Warm, transparent, and reassuring. Speak clearly to families planning milestone events and owners managing high-value venues. Avoid vague marketing buzzwords.
- **Capitalisation:** Sentence case for headings, form labels, and navigation items; title case for proper nouns (hall names, cities, and role names).
- **Terminology:** Always use *Community Hall* or *Venue* consistently; *Verified Hall* for approved listings; *Booking Request* for pending reservations; *Authorised Manager* for delegated hosts.
- **Action Labels:** Use specific verb-object phrases such as `Check Availability`, `Request Booking`, `List Your Hall`, and `Review Documents`.
- **Numbers & Currency:** Format Indian Rupees with the `₹` symbol and Indian numbering commas (`₹85,000 / day`, `₹1,25,000`) using `tabular-nums`. Dates follow `DD MMM YYYY` (e.g., `18 Jan 2027`).
- **Verification & Privacy:** Display verification status badges (`Verified`, `Pending`, `Additional Info Required`, `Rejected`) clearly, and never expose private owner documents or sensitive IDs publicly.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
