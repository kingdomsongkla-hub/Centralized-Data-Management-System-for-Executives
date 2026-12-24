---
name: "RTN & RTP Executive Glass — Design System"
description: "Dark-slate-to-navy Glassmorphism (Frosted Glass) executive admin design system with 3-tier RBAC and Google Sheets / Firebase source indicators."
---

## Overview

The **RTN & RTP Executive Glass** design system delivers a crisp, high-contrast **Green & White Glassmorphism (Frosted Glass)** executive command portal for managing **Royal Thai Navy** and **Royal Thai Police** roleplay organizations. Designed exclusively for leadership and operational staff across three RBAC tiers (**Command**, **Operations**, **Directorate**), it floats translucent white frosted-glass panels over a clean white-to-mint mesh gradient (`#ffffff → #ecfdf5 → #d1fae5`) illuminated by soft emerald ambient orbs.

- **Style:** Glassmorphism (Frosted Glass) — `backdrop-filter: blur(16px)`, crisp translucent white `rgba(255, 255, 255, 0.78)`–`0.88` fills, subtle emerald-tinted borders `1px solid rgba(5, 150, 105, 0.18)`, and `16px`–`20px` rounded corners.
- **Audience:** Executive command officers, operational reviewers, and directorate observers across desktop, tablet, and mobile viewports.

## Colors

Deep slate-emerald typography (`#0F172A`, `#475569`) ensures effortless legibility over crisp white frosted-glass layers, paired with rich emerald green (`#059669`) primary accents. Status badges and data source indicators (Google Sheets, Firebase) use soft pastel tinted pills with high-contrast text.

```yaml
colors:
  primary: "#065F46"
  on-primary: "#FFFFFF"
  primary-hover: "#064E3B"
  primary-container: "#D1FAE5"
  on-primary-container: "#065F46"

  canvas-slate: "#0F172A"
  canvas-navy: "#065F46"
  canvas-ocean: "#047857"
  accent-cyan: "#047857"
  on-accent-cyan: "#FFFFFF"

  background: "#F0FDF4"
  on-background: "#0F172A"
  surface: "#FFFFFF"
  on-surface: "#0F172A"
  surface-container-low: "#F8FAFC"
  surface-container: "#ECFDF5"
  surface-container-high: "#D1FAE5"
  on-surface-variant: "#475569"
  outline: "#CBD5E1"
  outline-variant: "#A7F3D0"

  success: "#059669"
  on-success: "#FFFFFF"
  info: "#0284C7"
  on-info: "#FFFFFF"
  warning: "#D97706"
  on-warning: "#FFFFFF"
  error: "#DC2626"
  on-error: "#FFFFFF"

  status-pending-bg: "#FEF3C7"
  on-status-pending: "#92400E"
  status-progress-bg: "#E0F2FE"
  on-status-progress: "#0369A1"
  status-approved-bg: "#D1FAE5"
  on-status-approved: "#065F46"
  status-rejected-bg: "#FEE2E2"
  on-status-rejected: "#991B1B"
  status-cancelled-bg: "#F1F5F9"
  on-status-cancelled: "#334155"
```

## Typography

**IBM Plex Sans Thai** is paired with **Inter** for concise English labels, RBAC tier tags, and data source pills, and **JetBrains Mono** for Applicant IDs, timestamps, and scores with `tabular-nums`.

```yaml
typography:
  display-md:
    fontFamily: "IBM Plex Sans Thai"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "IBM Plex Sans Thai"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "IBM Plex Sans Thai"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "IBM Plex Sans Thai"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
  title-lg:
    fontFamily: "IBM Plex Sans Thai"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
  title-md:
    fontFamily: "IBM Plex Sans Thai"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body-lg:
    fontFamily: "IBM Plex Sans Thai"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  body-md:
    fontFamily: "IBM Plex Sans Thai"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
  body-sm:
    fontFamily: "IBM Plex Sans Thai"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
  label-lg:
    fontFamily: "IBM Plex Sans Thai"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  label-md:
    fontFamily: "IBM Plex Sans Thai"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 18px
```

## Layout & Spacing

A floating translucent glass left sidebar (`268px` wide on desktop `lg:`, inset `16px` from the viewport edge or collapsing into a frosted drawer on mobile/tablet) pairs with a floating sticky glass top bar (`64px`) and fluid `max-w-7xl` content grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Depth is achieved via **Glassmorphism**: semi-transparent frosted layers (`backdrop-filter: blur(16px)`), crisp `1px solid rgba(255, 255, 255, 0.18)` inner highlights, and soft ambient drop shadows over the deep mesh gradient background.

## Shapes

Generous, modern executive radii: `12px` (`DEFAULT`) for inputs and buttons, `16px` (`md`) for KPI cards and data tables, `20px` (`lg`) for floating sidebar, modals, and login card, and `9999px` (`full`) for RBAC, source, and status pills.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  full: 9999px
```

## Motion & Micro-interaction

Smooth, understated transitions (`120ms` for interactive state changes, `200ms` for modal and drawer entrances) with `prefers-reduced-motion` respected.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Formal executive Thai interface paired with concise English system labels (`Google Sheets`, `Firebase`, `Command`, `Operations`, `Directorate`). Restricted actions display clear lock cues when previewed under non-Command RBAC tiers.
