---
version: 1.0.0
name: kshetranetra-design-system
description: KshetraNetra's tactical dark-canvas design system — near-black obsidian surfaces, crisp 1px hairlines, ice-blue/amber/violet/hostile telemetry accents, Inter for display and body copy, and JetBrains Mono for uppercase tracked eyebrows and tactical readouts.
sources:
  - frontend/src/app/globals.css
  - frontend/tailwind.config.ts
  - frontend/src/lib/design-tokens.ts
  - design/tokens.json
  - design/motion.json
---

# KshetraNetra Design System

> **Source of truth:** Derived directly from `frontend/src/app/globals.css`, `frontend/tailwind.config.ts`, `frontend/src/lib/design-tokens.ts`, `design/tokens.json`, and `design/motion.json`. Proposed (unapplied) visual/accessibility refinements are tracked separately in `design/CHANGES.md`.

## Overview

KshetraNetra is a turn-based geopolitical crisis wargame featuring a live tactical Leaflet theater map, DEFCON escalation ladder, branching timelines, and an intelligence codex. Its interface pairs a near-black `#0a0a0a` canvas with `#191919` hairline-bordered instrument panels (`#212327`), pill-shaped action controls (`9999px`), and high-contrast tactical telemetry accents (`#a0c3ec` friendly/breeze, `#ff7a17` warning/amber, `#c4b5fd` info/twilight, `#e85d5d` hostile).

## Colors

### Surface & Ink (`frontend/src/lib/design-tokens.ts:5-25`, `frontend/tailwind.config.ts:7-34`)

| Token | Value | CSS Variable (`globals.css`) | Source |
|---|---|---|---|
| `primary` / `ink` | `#ffffff` | `--kn-highlight`, `--kn-text`, `--kn-text-primary` | `design-tokens.ts:6,8`, `globals.css:26,29,47` |
| `onPrimary` | `#0a0a0a` | — | `design-tokens.ts:7`, `tailwind.config.ts:9` |
| `inkHover` | `#fafaf7` | — | `design-tokens.ts:9`, `tailwind.config.ts:12` |
| `body` | `#dadbdf` | `--kn-text-secondary` | `design-tokens.ts:10`, `globals.css:48` |
| `bodyMid` / `mute` | `#7d8187` | `--kn-neutral`, `--kn-muted`, `--kn-dim` | `design-tokens.ts:11-12`, `globals.css:27,31-32` |
| `hairline` | `#212327` | `--kn-border`, `--kn-panel-border` | `design-tokens.ts:13`, `globals.css:49,59` |
| `canvas` | `#0a0a0a` | `--kn-bg`, `--kn-bg-deep`, `--kn-bg-primary`, `--kn-body-bg`, `--kn-leaflet-bg` | `design-tokens.ts:14`, `globals.css:12-13,44,51,67` |
| `canvasSoft` | `#1a1c20` | `--kn-surface` | `design-tokens.ts:15`, `globals.css:14` |
| `canvasCard` | `#191919` | `--kn-surface-strong`, `--kn-card`, `--kn-bg-secondary`, `--kn-bg-panel`, `--kn-panel-bg` | `design-tokens.ts:16`, `globals.css:15-16,45-46,58` |
| `canvasMid` | `#363a3f` | — | `design-tokens.ts:17`, `tailwind.config.ts:24` |

### Tactical & Semantic Accents (`frontend/src/lib/design-tokens.ts:18-36`, `frontend/tailwind.config.ts:26-43`)

| Token | Value | Legacy `HUD` / `--kn-*` Alias | Role | Source |
|---|---|---|---|---|
| `accentBreeze` | `#a0c3ec` | `HUD.green`, `--kn-friendly` | Friendly / success / focus | `design-tokens.ts:22,30`, `globals.css:22` |
| `accentTwilight` | `#c4b5fd` | `HUD.cyan`, `--kn-info` | Info / intelligence | `design-tokens.ts:21,33`, `globals.css:23` |
| `accentSunset` | `#ff7a17` | `HUD.amber`, `--kn-amber`, `--kn-warning` | Warning / escalation | `design-tokens.ts:18,31`, `globals.css:19,24` |
| `accentSunsetSoft` | `#ffc285` | `--kn-amber-bright` | Highlighted amber | `design-tokens.ts:19`, `globals.css:20` |
| `accentDusk` | `#7c3aed` | — | Deep violet accent | `design-tokens.ts:20`, `tailwind.config.ts:29` |
| `accentMidnight` | `#0d1726` | `HUD.dimGreen` | Dim friendly surface | `design-tokens.ts:23,34`, `tailwind.config.ts:32,41` |
| `hostile` | `#e85d5d` | `HUD.red`, `--kn-hostile` | Hostile / danger / critical | `design-tokens.ts:24,32`, `globals.css:25` |
| `HUD.dimAmber` | `#4d2e0a` | `hud.dim-amber` (note: `--kn-amber-dim` in `globals.css:21` is `#ff7a17`) | Dim amber surface | `design-tokens.ts:35`, `tailwind.config.ts:42` |

### Translucent Borders & Overlays (`frontend/src/app/globals.css:62-66`, `frontend/src/lib/design-tokens.ts:58-62`)

- `tokens.border.accent` / `--kn-panel-corner`: `rgba(255, 255, 255, 0.25)`
- `tokens.border.accentStrong`: `rgba(255, 255, 255, 0.40)`
- `--kn-white-overlay`: `rgba(255, 255, 255, 0.04)`
- `--kn-white-soft`: `rgba(255, 255, 255, 0.015)`

## Typography

### Font Families (`frontend/src/app/globals.css:10-11`, `frontend/tailwind.config.ts:61-65`)

- **Sans / Display (`--font-sans`):** `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (`globals.css:10`).
- **Monospace (`--font-mono`):** `"JetBrains Mono", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace` (`globals.css:11`; `tailwind.config.ts:63` and `design-tokens.ts:65` include `Geist Mono` as fallback).

### Type Scale (`frontend/tailwind.config.ts:66-86`)

| Token | Size | Line Height | Letter Spacing | Source |
|---|---|---|---|---|
| `display-xl` | `96px` | `96px` | `-0.025em` | `tailwind.config.ts:67,80` |
| `display-lg` | `72px` | `72px` | `-0.025em` | `tailwind.config.ts:68,81` |
| `display-md` | `48px` | `48px` | `-0.025em` | `tailwind.config.ts:69,82` |
| `display-sm` | `32px` | `36px` | `-0.019em` | `tailwind.config.ts:70,83` |
| `display-xs` | `20px` | `28px` | `0` | `tailwind.config.ts:71` |
| `body-lg` | `18px` | `28px` | `0` | `tailwind.config.ts:72` |
| `body-md` | `16px` | `24px` | `0` | `tailwind.config.ts:73` |
| `body-sm` | `14px` | `20px` | `0` | `tailwind.config.ts:74` |
| `caption-mono` | `14px` | `20px` | `0.1em` | `tailwind.config.ts:75,84` |
| `caption-mono-sm` | `12px` | `16px` | `0.1em` | `tailwind.config.ts:76,85` |
| `button-md` | `14px` | `20px` | `0` | `tailwind.config.ts:77` |

## Layout, Spacing & Radii

- **Spacing (`tailwind.config.ts:91-101`):** `xxs: 2px`, `xs: 4px`, `sm: 8px`, `md: 12px`, `lg: 16px`, `xl: 24px`, `2xl: 32px`, `3xl: 48px`, `4xl: 64px`.
- **Container (`tailwind.config.ts:102-104`):** `maxWidth.content: "1200px"`.
- **Radii (`tailwind.config.ts:87-90`, `design-tokens.ts:68-71`):** `sm: "8px"` (cards, inputs), `pill: "9999px"` (buttons, badges).

## Component Primitives (`frontend/src/app/globals.css:106-276`, `frontend/src/lib/design-tokens.ts:75-115`)

- **Cards & Panels:** `.kn-card` / `.hud-panel` (`globals.css:106-112`) and `knClasses.card` (`design-tokens.ts:77`) — `#191919` fill, `1px solid #212327` border, `8px` radius. `.hud-shell` (`globals.css:189-193`), `.hud-reticle` (`globals.css:244-247`), `.hud-popup` (`globals.css:257-262`).
- **Typography & Dividers:** `.kn-eyebrow` / `.hud-kicker` / `.kn-section-header` (`globals.css:114-123`) and `knClasses.eyebrow` (`design-tokens.ts:78`) — `12px` mono uppercase, `0.1em` tracking. `.kn-divider` / `.divider-hairline` (`globals.css:125-128`).
- **Buttons:** `.kn-btn-primary` (`globals.css:130-147`) and `knClasses.btnPrimary` (`design-tokens.ts:83-84`) — `#ffffff` fill, `#0a0a0a` text, `9999px` pill, `4px 12px` padding. `.kn-btn-outline` (`globals.css:149-166`) and `knClasses.btnOutline` / `knClasses.btnOutlineSm` (`design-tokens.ts:85-88`) — transparent/`#0a0a0a` fill, `1px solid rgba(255, 255, 255, 0.25)` border.
- **Inputs:** `.kn-input` / `.hud-auth-input` (`globals.css:168-187`) and `knClasses.input` (`design-tokens.ts:89-90`) — `#1a1c20` fill, `#212327` border, `8px` radius, `12px 16px` padding.
- **Accessibility:** `.skip-link` (`globals.css:197-217`), `.hud-text-readable` (`globals.css:219-222`), `.wargame-decision-sticky` (`globals.css:224-233`), `.hud-focus-ring:focus-visible` (`globals.css:235-238`).
- **Legacy Aliases:** `hudClasses` (`design-tokens.ts:94-115`, `@deprecated` in favor of `knClasses`).

## Motion & Reduced Motion (`design/motion.json`, `frontend/src/app/globals.css:268-920`)

- **Keyframes (`design/motion.json:3-246`):** 27 `@keyframes` blocks across `globals.css` and components (`knForceMovementDash`, `knPulse`, `knReveal`, `knFadeIn`, `wargameHighlightPulse`, `wargameHighlightCritical`, `wargameDiagramHighlightPulse`, `wargameEscalationRungPulse`, `wargameOutcomeGlow`, `wargameConfettiFall`, `wargameAarStagger`, `wargameNuclearVignette`, `toastEnter`, `paletteEnter`, `paletteOverlay`, `timelineDotPulse`, `timelineNodeEnter`, `notificationPanelSlideIn`, `loadingDotPulse`, `dash`, `fall`, `geo-pulse`, `marquee`, `rain`, `sand`, `snow`, `spin`).
- **Motion tokens (`design/motion.json:247`):** Currently `{}` (durations/easings are defined inline on individual rules).
- **Reduced motion (`design/motion.json:248-252`):** Handled in `frontend/src/app/globals.css:834-920` (disables animations/transitions and resets `opacity: 1`, `transform: none`, `filter: none`, `clip-path: none`), `frontend/src/components/ui/blur-fade.tsx:51`, and `frontend/src/components/ui/fluid-orb.tsx:163`.
