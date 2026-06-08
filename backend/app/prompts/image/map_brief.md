# Image Template — Map Brief (Diagrammatic Theater)

Expand the hint below into a full image-generation prompt for a **diagrammatic military map** used in mission briefings and situation displays.

**Scene hint:** {prompt_hint}

**Theater:** {focus_region}

**Escalation level:** {escalation_level}/10

**Active domains:** {active_domains}

---

## Prompt Construction Rules

Produce a **single paragraph** image prompt (80–150 words) suitable for DALL·E, Imagen, Flux, or SDXL. Output **only the prompt text** — no JSON, no labels.

### Visual style
- **Diagrammatic / schematic map** — not photorealistic satellite imagery.
- Top-down or slight isometric; clean **military C2 aesthetic** (think JOC briefing slide meets high-end game UI).
- Dark navy or charcoal background; **glowing vector overlays** for borders, unit symbols, and threat rings.
- Subtle grid or lat/long tick marks for authenticity; no readable classified markings or real unit call signs.

### Required elements (derive from hint)
- Theater geography simplified but **recognizable** (coastlines, borders, key cities as dots).
- **Unit symbols** (NATO APP-6 inspired): armor triangles, aircraft wings, naval icons — placed at flashpoints from the hint.
- **Range rings** or **air-defense umbrellas** when air/missile domain active.
- **Color coding:** friendly = cyan/teal, hostile = amber/red, contested = white pulse.
- **Intensity:** higher escalation → more icons, hotter colors, more overlapping threat rings.

### Mood
- Tense, operational, imminent — "something is about to happen."
- No gore, no corpses, no mushroom clouds (use `nuclear.md` for that).
- No national flags as dominant elements; no text labels the model might garble — use iconography instead.

### Avoid
- Photorealistic human faces, news anchors, watermarks, logos, UI chrome from real products.
- Misspelled place names rendered as text — imply geography through shape instead.

---

## Example structure (adapt, do not copy verbatim)

> Diagrammatic top-down military map of [theater], dark tactical display, glowing [color] border between [actors], NATO-style unit icons showing [movement], concentric [weapon] range rings around [location], [domain] overlay with [effect], escalation tension, clean vector lines, cinematic game briefing art, no text, 16:9