# Third-Party UI Components & Libraries

This document tracks all external UI components, libraries, and design assets integrated into KshetraNetra, including license types, source repositories, and credit obligations in accordance with `ui-component-sources`.

---

## Active Components

### 1. Rare UI (`fluid-orb`)
- **Source**: [Rare UI](https://rareui.com) (`swamimalode07/rare-ui/fluid-orb`)
- **License**: Rare UI Terms of Use
- **File**: `frontend/src/components/ui/fluid-orb.tsx`
- **Purpose**: Tactical WebGL fluid orb visualization for nuclear order release gate authority and escalation ladder telemetry.
- **Credit Requirements**: Visible credit link to `rareui.com` in shipping applications. Implemented in `frontend/src/app/help/page.tsx` (under "ACKNOWLEDGEMENTS & CREDITS") and root `README.md`.
- **Accessibility & Motion**: Fully respects `prefers-reduced-motion: reduce`. Automatically pauses rendering and renders a static single frame at `uTime = 0`. Subscribes dynamically to `window.matchMedia` change events.

### 2. Magic UI (`blur-fade`)
- **Source**: [Magic UI](https://magicui.design) (`@magicui/blur-fade`)
- **License**: MIT License
- **File**: `frontend/src/components/ui/blur-fade.tsx`
- **Purpose**: Tactical intelligence reveal animation for white-cell adjudication factors and battle rationale.
- **Credit Requirements**: MIT License (documented in repository third-party register).
- **Accessibility & Motion**: Strictly respects `prefers-reduced-motion: reduce`. Dynamically unmounts motion/blur wrappers and renders children instantly without animation or layout shift.

