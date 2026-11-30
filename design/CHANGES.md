# KshetraNetra Design Review — Proposed Changes (A4)

> Proposals only — no product code was modified. Visualized in [`design/kshetranetra.fig`](kshetranetra.fig) and [`design/screenshots/`](screenshots/).
>
> Audit frameworks: `unslop` (CC BY 4.0, @heydamir — spacing, colour, icons, copy, type, layout, details, visuals, motion), `impeccable` (Operate mode), `design-motion-principles` (Emil Kowalski + Jakub Krehel), and `fixing-accessibility`.

## Direction (`unslop`)

- **Product.** Turn-based geopolitical crisis wargame with live tactical map, escalation ladder, and branching timelines for strategists and analysts.
- **Character.** Tactical, restrained, high-contrast.
- **World.** Night-shift command room — matte obsidian instruments, hairlines, and amber/ice-blue telemetry.
- **Moments.** The Leaflet tactical theater map with active sector overlays, and the DEFCON escalation ladder.
- **Signature.** Single-pixel hairline frames with ice-blue (`#a0c3ec`) focus/selection rings and tabular monospace telemetry.

---

## Top 10 Proposed Changes (Most Important First)

### 1. Primary Button (`.kn-btn-primary`) — Distinct `loading`, `empty`, `active`, `focus`, and `disabled` states
- **Token / Component:** `.kn-btn-primary` (`ts.colors.primary`, `ts.colors.onPrimary`, `ts.colors.canvasSoft`, `ts.colors.accentBreeze`)
- **Old value:** `loading` and `empty` render identical `#ffffff` fill and `#0a0a0a` text as `default`; `active` has no press step; `focus` places `2px` `#a0c3ec` directly on `#ffffff`; `disabled` uses `opacity: 0.45` only.
- **New value:** `loading` uses `#dadbdf` fill with an inline spinner indicator; `empty` uses `#1a1c20` fill, dashed `#212327` border, and `#94989e` text; `active` uses `#dadbdf` fill with subtle press feedback; `focus` uses a `2px` `#a0c3ec` ring with a `2px` `#0a0a0a` offset gap; `disabled` uses `#1a1c20` fill, `#212327` hairline border, `#94989e` text (`5.88:1` contrast), and `not-allowed` affordance.
- **Source:** `design/tokens.json:665-674` (`ts.colors.onPrimary`, `ts.colors.primary`), `design/tokens.json:630-639` (`ts.colors.canvasMid`, `ts.colors.canvasSoft`)
- **Why:** `States` page showed `Loading`, `Empty`, and `Active` visually indistinguishable from `Default` (missing state affordances); `disabled` relied solely on opacity (`fixing-accessibility` #7); `focus` ring lacked contrast separation against `#ffffff`.

### 2. Outline Button (`.kn-btn-outline`) & Inputs (`.kn-input`, `CommandPrompt`) — Visible focus ring & distinct `loading`/`empty` states
- **Token / Component:** `.kn-btn-outline`, `.kn-input`, `CommandPrompt` (`ts.border.accent`, `ts.colors.accentBreeze`, `ts.colors.hairline`)
- **Old value:** `.kn-input:focus` sets `outline: none` with `border-color: rgba(255, 255, 255, 0.4)` only; `.kn-btn-outline` `loading` and `empty` share the `default` `#0a0a0a` fill; `active` input is identical to `default`.
- **New value:** `focus` renders a `2px` `#a0c3ec` (`ts.colors.accentBreeze`) focus ring; `active` input uses `#191919` fill + `#a0c3ec` border; `.kn-btn-outline` `loading` uses `#1a1c20` fill + `#a0c3ec` spinner indicator; `empty` uses a dashed `#212327` border + `#94989e` text.
- **Source:** `design/tokens.json:570-574` (`ts.border.accent`), `design/tokens.json:580-584` (`ts.colors.accentBreeze`), `design/tokens.json:640-644` (`ts.colors.hairline`)
- **Why:** `fixing-accessibility` #2/#7 prohibits removing focus outlines without a visible high-contrast replacement, and requires `loading`/`empty` states to be distinguishable without relying on label text alone.

### 3. `--kn-muted` / `--kn-dim` / `ts.colors.mute` — Fix WCAG AA contrast failure on dark surfaces
- **Token / Component:** `--kn-muted`, `--kn-dim`, `ts.colors.mute`, `ts.colors.bodyMid`, `tw.color.mute`
- **Old value:** `#7d8187`
- **New value:** `#94989e`
- **Source:** `design/tokens.json:315-324` (`--kn-muted`), `design/tokens.json:195-204` (`--kn-dim`), `design/tokens.json:615-619` (`ts.colors.bodyMid`), `design/tokens.json:660-664` (`ts.colors.mute`)
- **Why:** `#7d8187` on `#1a1c20` (`--kn-surface`) is `4.38:1` and on `#191919` (`--kn-card`) is `4.49:1`, failing WCAG 2.1 AA (`4.5:1`) for normal text. `#94989e` achieves `5.88:1` on `#1a1c20` and `6.04:1` on `#191919`.

### 4. `--kn-amber-dim` — Differentiate dim amber from primary amber
- **Token / Component:** `--kn-amber-dim`
- **Old value:** `#ff7a17` (exact duplicate of `--kn-amber`)
- **New value:** `#4d2e0a` (aligned with `ts.HUD.dimAmber`)
- **Source:** `design/tokens.json:45-54` (`--kn-amber-dim`), `design/tokens.json:25-34` (`--kn-amber`), `design/tokens.json:550-554` (`ts.HUD.dimAmber`)
- **Why:** `--kn-amber-dim` currently resolves to the same bright `#ff7a17` as `--kn-amber`, collapsing the muted amber tier already defined in `ts.HUD.dimAmber`.

### 5. `motion_tokens` — Define standardized duration & easing tokens
- **Token / Component:** `motion_tokens` (new `duration.fast`, `duration.base`, `duration.slow`, `ease.out`)
- **Old value:** `{}` (empty; components use ad-hoc `75ms`, `150ms`, `300ms`, `500ms`, and `transition-all`)
- **New value:** `duration.fast: 150ms`, `duration.base: 220ms`, `duration.slow: 320ms`, `ease.out: cubic-bezier(0.16, 1, 0.3, 1)` (replacing `transition-all` with explicit `transition-[colors,opacity,transform]`)
- **Source:** `design/motion.json:247` (`motion_tokens`)
- **Why:** `design-motion-principles` (Emil Kowalski) and `unslop` Motion require one easing curve and a small set of durations under `300ms` for productivity/tactical UI, avoiding layout-thrashing `transition-all`.

### 6. `wargameOutcomeGlow` & `wargameHighlightPulse` — Remove looping text-shadow glow and oversized scale pulse
- **Token / Component:** `keyframes.wargameOutcomeGlow`, `keyframes.wargameHighlightPulse`
- **Old value:** `wargameOutcomeGlow` loops `text-shadow: 0 0 18px currentColor` infinitely; `wargameHighlightPulse` loops `transform: scale(1.35)` infinitely.
- **New value:** `wargameOutcomeGlow` becomes a single `220ms` `ease-out` opacity settle (`0.7 -> 1.0`, no `text-shadow`); `wargameHighlightPulse` caps scale at `1.08` (`opacity: 0.75 -> 1.0`).
- **Source:** `design/motion.json:236-245` (`wargameOutcomeGlow`), `design/motion.json:218-226` (`wargameHighlightPulse`)
- **Why:** `unslop` Motion and Surfaces ban colored glows (`text-shadow: 0 0 18px`) and large looping scale animations (`scale(1.35)`) that cause visual fatigue during extended sessions.

### 7. `tw.letterSpacing.caption-mono` / `.kn-eyebrow` — Sentence case & restrained tracking
- **Token / Component:** `tw.letterSpacing.caption-mono`, `tw.letterSpacing.caption-mono-sm`, `.kn-eyebrow`
- **Old value:** `0.1em` letter-spacing with `text-transform: uppercase` on all section headers and eyebrows
- **New value:** `0.02em` letter-spacing with sentence case on section headers (`Featured scenarios`, `Scenario library`, `Live simulation workspace`), reserving uppercase + `0.06em` only for tactical telemetry codes (`DEFCON 3`, `TURN 03 / 10`).
- **Source:** `design/tokens.json:988-997` (`tw.letterSpacing.caption-mono`, `tw.letterSpacing.caption-mono-sm`)
- **Why:** `unslop` Type flags `UPPERCASE` tracked (`0.1em`) labels as a generic AI-template tell; sentence case improves scanability in Operate mode (`impeccable`).

### 8. `tw.borderRadius.pill` on action buttons — Use `8px` control radius (`tw.borderRadius.sm`)
- **Token / Component:** `tw.borderRadius.pill` (applied to `.kn-btn-primary`, `.kn-btn-outline`, `knClasses.btnPrimary`)
- **Old value:** `9999px` (full pill on all buttons and badges)
- **New value:** `8px` (`tw.borderRadius.sm`) for `.kn-btn-primary` and `.kn-btn-outline` (keeping `9999px` only for compact status badges)
- **Source:** `design/tokens.json:675-684` (`tw.borderRadius.pill`, `tw.borderRadius.sm`)
- **Why:** `unslop` Details specifies `8–10px` for controls and `12–16px` for cards ("Not everything is a pill"). `8px` aligns buttons with `.kn-input` and `.kn-card` nested radii.

### 9. `ts.colors.accentDusk` — Raise contrast for dark-surface foreground use
- **Token / Component:** `ts.colors.accentDusk`, `tw.color.accent.dusk`
- **Old value:** `#7c3aed`
- **New value:** `#a78bfa` (for text/icon foreground on `#191919`), or restrict `#7c3aed` to non-text decorative fills/borders
- **Source:** `design/tokens.json:585-589` (`ts.colors.accentDusk`), `design/tokens.json:690-694` (`tw.color.accent.dusk`)
- **Why:** `#7c3aed` on `#191919` (`--kn-card`) has a `3.02:1` contrast ratio, failing WCAG 2.1 AA (`4.5:1`) for text; `#a78bfa` achieves `6.45:1`.

### 10. Copy & Screen Hierarchy (`Home` & `War Room`) — Remove trailing periods, wordy placeholders, and duplicated pillar copy
- **Token / Component:** `Screen Home (/)`, `Screen War Room (/war-room)`
- **Old value:** Hero title `"Start a war."` (trailing period); 3 identical pillar descriptions (`"Turn-based wargame loop, replayable timelines, and 100+ codex articles."`); War Room placeholder `"Describe a geopolitical flashpoint or paste a custom scenario prompt..."`.
- **New value:** Hero title `"Start a war"`; distinct copy for `Play`, `My Wars`, and `Codex` pillars; concise War Room placeholder `"Describe a geopolitical flashpoint"`.
- **Source:** `design/tokens.json:972-979` (`tw.fontSize.display-xl`), `design/tokens.json:908-915` (`tw.fontSize.body-md`)
- **Why:** `unslop` Copy bans trailing periods on headlines, wordy `...` placeholders, and copy-pasted template text across sibling cards.
