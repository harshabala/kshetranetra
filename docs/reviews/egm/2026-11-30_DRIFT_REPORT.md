# EGM Drift Report — KshetraNetra (2026-11-30)

Scope: Design documents (`frontend/DESIGN.md`, `design/README.md`; `DESIGN.md` and `PRODUCT.md` are absent at repo root) compared against live codebase (`frontend/src/app/globals.css`, `frontend/tailwind.config.ts`, `frontend/src/lib/design-tokens.ts`, `design/tokens.json`, `design/motion.json`).

## frontend/DESIGN.md

- **Product & brand identity:** Describes `name: xAI-design-analysis` ("Elon Musk's frontier-AI company", "Try Grok", "Grok / Voice / API", marketing site) instead of KshetraNetra (turn-based geopolitical crisis wargame with tactical Leaflet map, escalation ladder, branching timelines, and codex).
- **Font families:** Specifies `universalSans` for display/body and `GeistMono` for mono, whereas `frontend/src/app/globals.css:10-11` and `frontend/tailwind.config.ts:61-65` define `--font-sans: Inter, ui-sans-serif, system-ui, ...` and `--font-mono: "JetBrains Mono", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace` (with `Geist Mono` only as fallback in `tailwind.config.ts:63` and `design-tokens.ts:65`; `universalSans` does not exist in the codebase).
- **Letter spacing units:** Lists pixel values (`-2.4px`, `-1.8px`, `-1.2px`, `-0.6px`, `1.4px`, `1.2px`), whereas `frontend/tailwind.config.ts:79-86` defines `em` values (`-0.025em` for `display-xl`/`lg`/`md`, `-0.019em` for `display-sm`, `0.1em` for `caption-mono`/`caption-mono-sm`).
- **Missing semantic & tactical colors:** Claims "The brand doesn't surface a separate semantic palette", omitting `hostile` (`#e85d5d`, `tailwind.config.ts:34`, `design-tokens.ts:24`), `hud.*` palette (`bg`, `green`, `amber`, `red`, `cyan`, `dim-green`, `dim-amber: "#4d2e0a"` at `tailwind.config.ts:35-43`, `design-tokens.ts:28-36`), all `--kn-*` CSS custom properties (`globals.css:12-67`), `kn.*` Tailwind tokens (`tailwind.config.ts:44-59`), and `tokens.text.{danger,success,warning,critical,info}` (`design-tokens.ts:45-57`).
- **Border radius tokens:** Documents `rounded.none: 0px` and `rounded.full: 9999px`, whereas `tailwind.config.ts:87-90` and `design-tokens.ts:68-71` only define `sm: "8px"` and `pill: "9999px"`.
- **Missing container token:** Omits `maxWidth.content: "1200px"` (`tailwind.config.ts:102-104`).
- **Elevation & shadows:** Claims "The brand uses no shadows", whereas `globals.css:231` (`.wargame-decision-sticky`), `globals.css:908` (`.wargame-tutorial-highlight`), and `wargameOutcomeGlow` (`globals.css:374`) use `box-shadow` / `text-shadow`.
- **Documented components absent in code:** Specifies marketing/template components (`nav-bar`, `nav-link`, `hero-band`, `content-band`, `footer`, `card-feature-product`, `ex-pricing-tier`, `ex-pricing-tier-featured`, `ex-product-selector`, `ex-cart-drawer`, `ex-app-shell-row`, `ex-data-table-cell`, `ex-auth-form-card`, `ex-modal-card`, `ex-empty-state-card`, `ex-toast`) that do not exist in `globals.css` or `design-tokens.ts`.
- **Live components undocumented:** Omits KshetraNetra primitives in `globals.css:106-276` and `design-tokens.ts:75-115` (`.kn-card` / `.hud-panel`, `.kn-eyebrow` / `.hud-kicker` / `.kn-section-header`, `.kn-divider` / `.divider-hairline`, `.kn-btn-primary`, `.kn-btn-outline`, `.kn-input` / `.hud-auth-input`, `.hud-shell`, `.skip-link`, `.hud-text-readable`, `.hud-focus-ring`, `.hud-reticle`, `.hud-popup`, `.kn-force-movement-line`, `knClasses.*`, `hudClasses.*`).
- **Motion & reduced-motion undocumented:** Omits all 27 `@keyframes` and 3 `prefers-reduced-motion` sources recorded in `design/motion.json` and `globals.css:268-920`.

## design/README.md

- Does not list `design/CHANGES.md` (A4 design review proposals) or `design/tools/build_fig.py` (OpenPencil `.fig` generator), both of which exist in `design/`. All other documented files (`tokens.json`, `motion.json`, `tools/extract_css_tokens.py`, `tools/extend_tokens.py`, `kshetranetra.fig`, `screenshots/`) match the repository.

## DESIGN.md

- File does not exist at repository root (`frontend/DESIGN.md` serves as the design system specification).

## PRODUCT.md

- File does not exist at repository root.
