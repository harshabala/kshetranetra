# KshetraNetra design system (machine-readable)

Generated from code. Do not edit `tokens.json` or `motion.json` by hand: change the source, then re-extract.

- `tokens.json`: every CSS custom property in `frontend/src/app/globals.css`, plus KshetraNetra's Tailwind theme colours, typography scale, spacing, radii, and TypeScript design tokens from `frontend/tailwind.config.ts` and `frontend/src/lib/design-tokens.ts` in W3C design-token format. Each token has `$type`, `$value`, and `source: "file:line"`.
- `motion.json`: the duration and easing tokens, every `@keyframes` in `frontend/src/` (with steps and source), and every `prefers-reduced-motion` block.
- `tools/extract_css_tokens.py`: CSS-variable and motion extractor.
- `tools/extend_tokens.py`: merges Tailwind theme and TypeScript design tokens into `tokens.json` with `file:line` provenance.
- `kshetranetra.fig`: OpenPencil design document with four pages — **Tokens**, **Motion**, **States**, and **Screens**.
- `screenshots/`: PNG exports of every page in `design/kshetranetra.fig`.

Regenerate tokens and motion:

    python3 -I design/tools/extract_css_tokens.py . frontend/src/app/globals.css frontend/src
    python3 -I design/tools/extend_tokens.py .
