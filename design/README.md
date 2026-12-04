# KshetraNetra design system (machine-readable)

Generated from code. Do not edit `tokens.json` or `motion.json` by hand: change the source, then re-extract.

- `tokens.json`: every CSS custom property in `frontend/src/app/globals.css`, plus KshetraNetra's Tailwind theme colours, typography scale, spacing, radii, and TypeScript design tokens from `frontend/tailwind.config.ts` and `frontend/src/lib/design-tokens.ts` in W3C design-token format. Each token has `$type`, `$value`, and `source: "file:line"`.
- `motion.json`: the duration and easing tokens, every `@keyframes` in `frontend/src/` (with steps and source), and every `prefers-reduced-motion` block.
- `inventory.md`: complete code-derived inventory of all screens, components, variants/states, user flows, and modes/breakpoints with `file:line` citations.
- `component-map.json`: node IDs and source file mappings for every component set, variant, screen frame, and flow in `kshetranetra.fig`.
- `fig.json`: machine-readable manifest of pages, modes, counts, lint status, and regenerate commands.
- `tools/extract_css_tokens.py`: CSS-variable and motion extractor.
- `tools/extend_tokens.py`: merges Tailwind theme and TypeScript design tokens into `tokens.json` with `file:line` provenance.
- `tools/build_full_fig.mjs`: builds the 6-page `kshetranetra.fig` (`Components`, `States`, `Screens`, `Flows` on top of `Tokens` and `Motion`) from `inventory.md`.
- `kshetranetra.fig`: OpenPencil design document with six pages — **Tokens**, **Motion**, **Components**, **States**, **Screens**, and **Flows** (9,602 nodes, 0 strict lint errors).
- `screenshots/`: PNG exports (`-s 0.5`) of every page in `design/kshetranetra.fig`.

## Coverage Table

| Surface | Inventory Count | `.fig` Count | Coverage | Notes |
|---|---|---|---|---|
| Screens (App Router routes, Wargame phases, Modals) | 149 | 149 | 100% | Dark canvas only (`ThemeProvider.tsx:7`) |
| Components (`COMPONENT_SET`) | 44 | 44 | 100% | Bound to `KshetraNetra Colors` & `KshetraNetra Dimensions` |
| Variants & States (`COMPONENT` / `INSTANCE`) | 129 | 129 | 100% | Rendered as live instances on `States` |
| User Flows | 12 | 12 | 100% | Connected left-to-right with `createConnector()` on `Flows` |

## Regenerate

```sh
# 1. Tokens & motion
python3 -I design/tools/extract_css_tokens.py . frontend/src/app/globals.css frontend/src
python3 -I design/tools/extend_tokens.py .

# 2. Full 6-page .fig build (Tokens, Motion, Components, States, Screens, Flows)
node design/tools/build_full_fig.mjs

# 3. Strict lint check (0 errors)
openpencil lint design/kshetranetra.fig --preset strict

# 4. Export all 6 page PNGs
for p in Tokens Motion Components States Screens Flows; do
  openpencil export design/kshetranetra.fig -f png --page "$p" -s 0.5 -o "design/screenshots/$(echo "$p" | tr '[:upper:]' '[:lower:]').png"
done
```
