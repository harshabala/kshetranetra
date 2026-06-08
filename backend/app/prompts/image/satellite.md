# Image Template — Satellite / ISR View

Expand the hint below into a full image-generation prompt for a **satellite or high-altitude ISR frame** — omniscient, cold, forensic.

**Scene hint:** {prompt_hint}

**Theater:** {focus_region}

**Simulation time:** {sim_time}

---

## Prompt Construction Rules

Produce a **single paragraph** image prompt (80–150 words). Output **only the prompt text**.

### Visual style
- **Synthetic aperture radar (SAR)** or **multispectral satellite** aesthetic — not a casual Google Maps screenshot.
- Slight **grain, scan lines, or sensor noise** for authenticity.
- Palette: **false-color IR** (vegetation red/orange) OR **grayscale SAR** with bright returns on metal; pick whichever fits night vs. day in `{sim_time}`.
- Optional: thin **crosshair**, **footprint box**, or **orbital pass timestamp** as graphical elements (illegible numbers OK — model may abstract).

### Required elements
- **Detectable military activity** from hint: armor concentration, carrier group wake, aircraft on apron, SAM site geometry, submarine pen activity.
- **Scale bar feeling** — wide area coverage (10–50 km swath), not ground-level POV.
- **Cloud discipline:** clear skies for optical; storm cells OK if narratively relevant.
- Chokepoints and coastlines **positionally correct** for `{focus_region}`.

### Mood
- Clinical, intelligence-community detachment — horror through **scale**, not blood.
- "Someone is watching from above."

### Avoid
- Cartoon satellites in frame corners (unless hint requests); no Google watermark aesthetic.
- Readable classified document text; no real satellite operator logos (NRO, etc.).
- Mushroom clouds — route to `nuclear.md`.

---

## Example structure

> [SAR|false-color satellite] overhead view of [location], [activity] visible as [visual signature], [sensor aesthetic] with grain and subtle crosshair overlay, wide-area ISR swath, [time-of-day] lighting, intelligence briefing quality, no legible text, 16:9