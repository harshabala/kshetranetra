"""Build design/kshetranetra.fig from design/tokens.json and design/motion.json.

Usage: python3 -I design/tools/build_fig.py .
Requires: openpencil CLI 0.17.0 on PATH.
"""

import json
import subprocess
import sys
import tempfile
from pathlib import Path

repo = Path(sys.argv[1]).resolve()
design_dir = repo / "design"
tokens_data = json.loads((design_dir / "tokens.json").read_text(encoding="utf-8"))
motion_data = json.loads((design_dir / "motion.json").read_text(encoding="utf-8"))
fig_path = design_dir / "kshetranetra.fig"

js_template = r"""
const TOKENS = __TOKENS_JSON__;
const MOTION = __MOTION_JSON__;

function parseColor(val) {
  if (!val || typeof val !== "string") return null;
  const s = val.trim();
  if (s === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  if (s.startsWith("#")) {
    let h = s.slice(1);
    if (h.length === 3) h = h.split("").map(c => c + c).join("");
    if (h.length === 6) {
      return {
        r: parseInt(h.slice(0, 2), 16) / 255,
        g: parseInt(h.slice(2, 4), 16) / 255,
        b: parseInt(h.slice(4, 6), 16) / 255,
        a: 1,
      };
    }
  }
  const rgbM = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/);
  if (rgbM) {
    return {
      r: Number(rgbM[1]) / 255,
      g: Number(rgbM[2]) / 255,
      b: Number(rgbM[3]) / 255,
      a: rgbM[4] !== undefined ? Number(rgbM[4]) : 1,
    };
  }
  const spaceRgb = s.match(/^(\d+)\s+(\d+)\s+(\d+)$/);
  if (spaceRgb) {
    return {
      r: Number(spaceRgb[1]) / 255,
      g: Number(spaceRgb[2]) / 255,
      b: Number(spaceRgb[3]) / 255,
      a: 1,
    };
  }
  return null;
}

function invertForLight(c, name) {
  if (!c) return { r: 1, g: 1, b: 1, a: 1 };
  const n = name.toLowerCase();
  if (c.a === 0) return c;
  // Map dark canvas tokens to crisp light paper tokens, and white ink to near-black ink
  if (n.includes("bg") || n.includes("canvas") || n.includes("panel-bg") || n.includes("leaflet") || n.includes("on-primary") || n.includes("card") || n.includes("surface")) {
    const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    if (lum < 0.2) {
      return { r: 0.96 - lum * 0.25, g: 0.96 - lum * 0.25, b: 0.95 - lum * 0.25, a: c.a };
    }
  }
  if (n.includes("text") || n.includes("ink") || n.includes("highlight") || n.includes("primary")) {
    const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    if (lum > 0.8) {
      return { r: 10 / 255, g: 10 / 255, b: 10 / 255, a: c.a };
    }
  }
  if (n.includes("border") || n.includes("hairline")) {
    return { r: 0.85, g: 0.86, b: 0.88, a: c.a };
  }
  return c;
}

await figma.loadFontAsync({ family: "Inter", style: "Regular" });
await figma.loadFontAsync({ family: "Inter", style: "Medium" });
await figma.loadFontAsync({ family: "Inter", style: "Semi Bold" });
await figma.loadFontAsync({ family: "JetBrains Mono", style: "Regular" }).catch(() => {});

const C = {
  bg: { r: 10/255, g: 10/255, b: 10/255 },
  soft: { r: 26/255, g: 28/255, b: 32/255 },
  card: { r: 25/255, g: 25/255, b: 25/255 },
  mid: { r: 54/255, g: 58/255, b: 63/255 },
  hairline: { r: 33/255, g: 35/255, b: 39/255 },
  ink: { r: 1, g: 1, b: 1 },
  body: { r: 218/255, g: 219/255, b: 223/255 },
  mute: { r: 148/255, g: 152/255, b: 158/255 }, // #94989e (WCAG AA >= 5.8:1 on #1a1c20)
  sunset: { r: 1, g: 122/255, b: 23/255 },
  sunsetSoft: { r: 1, g: 194/255, b: 133/255 },
  amberDim: { r: 77/255, g: 46/255, b: 10/255 }, // #4d2e0a
  dusk: { r: 167/255, g: 139/255, b: 250/255 }, // #a78bfa (WCAG AA >= 6.4:1 on #191919)
  twilight: { r: 196/255, g: 181/255, b: 253/255 },
  breeze: { r: 160/255, g: 195/255, b: 236/255 },
  midnight: { r: 13/255, g: 23/255, b: 38/255 },
  hostile: { r: 232/255, g: 93/255, b: 93/255 },
};

function solid(color, opacity = 1, varObj = null) {
  const paint = { type: "SOLID", color: { r: color.r, g: color.g, b: color.b }, opacity };
  if (varObj) {
    try {
      return [figma.variables.setBoundVariableForPaint(paint, "color", varObj)];
    } catch (_) {}
  }
  return [paint];
}

const colorVarByHex = {};
const fontSizeVars = {};

function hexKey(c) {
  const h = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`;
}

function getVarForColor(c) {
  if (!c) return null;
  return colorVarByHex[hexKey(c)] || null;
}

function makeFrame(name, x, y, w, h, fill = C.bg, stroke = null, radius = 0) {
  const f = figma.createFrame();
  f.name = name;
  f.x = Math.round(x);
  f.y = Math.round(y);
  f.resize(Math.round(w), Math.round(h));
  f.fills = fill ? solid(fill, fill.a !== undefined ? fill.a : 1, getVarForColor(fill)) : [];
  if (stroke) {
    f.strokes = solid(stroke, stroke.a !== undefined ? stroke.a : 1, getVarForColor(stroke));
    f.strokeWeight = 1;
  }
  if (radius) f.cornerRadius = radius;
  return f;
}

function makeRect(name, x, y, w, h, fill = C.card, stroke = null, radius = 0) {
  const r = figma.createRectangle();
  r.name = name;
  r.x = Math.round(x);
  r.y = Math.round(y);
  r.resize(Math.round(w), Math.round(h));
  r.fills = fill ? solid(fill, fill.a !== undefined ? fill.a : 1, getVarForColor(fill)) : [];
  if (stroke) {
    r.strokes = solid(stroke, stroke.a !== undefined ? stroke.a : 1, getVarForColor(stroke));
    r.strokeWeight = 1;
  }
  if (radius) r.cornerRadius = radius;
  return r;
}

function makeText(name, content, x, y, size = 14, color = C.ink, style = "Regular", maxW = null) {
  const sz = Math.max(12, Math.round(size));
  const t = figma.createText();
  t.name = name;
  t.fontName = { family: "Inter", style };
  t.fontSize = sz;
  if (fontSizeVars[sz]) {
    try { t.setBoundVariable("fontSize", fontSizeVars[sz]); } catch (_) {}
  }
  t.characters = String(content);
  t.fills = solid(color, color.a !== undefined ? color.a : 1, getVarForColor(color));
  t.x = Math.round(x);
  t.y = Math.round(y);
  if (maxW) {
    t.textAutoResize = "HEIGHT";
    t.resize(Math.round(maxW), t.height);
  }
  return t;
}

function addHeader(parent, eyebrow, title, subtitle, w) {
  parent.appendChild(makeText("Header Eyebrow", eyebrow.toUpperCase(), 48, 40, 12, C.sunset, "Medium"));
  parent.appendChild(makeText("Header Title", title, 48, 62, 32, C.ink, "Semi Bold"));
  parent.appendChild(makeText("Header Subtitle", subtitle, 48, 104, 14, C.body, "Regular", w - 96));
  parent.appendChild(makeRect("Header Divider", 48, 140, w - 96, 1, C.hairline));
}

// ============================================================================
// 1. TOKENS PAGE (with dark & light variable modes, swatches, type scale)
// ============================================================================
const tokensPage = figma.currentPage;
tokensPage.name = "Tokens";
// Clear initial imported node
for (const child of [...tokensPage.children]) child.remove();

const colorCol = figma.variables.createVariableCollection("KshetraNetra Colors");
const darkModeId = colorCol.modes[0].modeId;
colorCol.renameMode(darkModeId, "dark");
const lightModeId = colorCol.addMode("light");

const dimCol = figma.variables.createVariableCollection("KshetraNetra Dimensions");
const dimModeId = dimCol.modes[0].modeId;
dimCol.renameMode(dimModeId, "default");

const colorVars = {};
const colorEntries = [];
const dimEntries = [];

for (const [name, tok] of Object.entries(TOKENS.tokens)) {
  if (tok.$type === "color") {
    const parsed = parseColor(tok.$value);
    if (parsed) {
      const varName = name.replace(/^--/, "css/").replace(/\./g, "/");
      const v = figma.variables.createVariable(varName, colorCol, "COLOR");
      v.setValueForMode(darkModeId, parsed);
      v.setValueForMode(lightModeId, invertForLight(parsed, name));
      colorVars[name] = v;
      if (!colorVarByHex[hexKey(parsed)]) colorVarByHex[hexKey(parsed)] = v;
      colorEntries.push({ name, tok, parsed, variable: v });
    }
  } else if (tok.$type === "dimension") {
    const numM = String(tok.$value).match(/^([\d.]+)px$/);
    if (numM) {
      const v = figma.variables.createVariable(name.replace(/\./g, "/"), dimCol, "FLOAT");
      v.setValueForMode(dimModeId, Number(numM[1]));
      dimEntries.push({ name, tok, px: Number(numM[1]) });
    }
  }
}

for (const sz of [12, 13, 14, 16, 18, 20, 28, 32, 48, 56, 64]) {
  const fv = figma.variables.createVariable(`fontSize/${sz}`, dimCol, "FLOAT");
  fv.setValueForMode(dimModeId, sz);
  fontSizeVars[sz] = fv;
}

const tokensBoard = makeFrame("Tokens Board", 0, 0, 1440, 2200, C.bg);
tokensPage.appendChild(tokensBoard);
addHeader(
  tokensBoard,
  "KshetraNetra Design System — Tokens",
  "Color Variables (Dark / Light), Type Scale & Spacing",
  `Extracted from globals.css, tailwind.config.ts, and design-tokens.ts (${colorEntries.length} color variables with dark & light modes, ${dimEntries.length} dimension tokens).`,
  1440
);

// Color Swatches Grid
tokensBoard.appendChild(makeText("Section Swatches Title", "COLOR VARIABLES (DARK / LIGHT MODES)", 48, 164, 12, C.breeze, "Medium"));
const swatchCols = 4;
const swatchW = 318;
const swatchH = 68;
const uniqueHexTokens = colorEntries.filter((e, idx, arr) =>
  !e.name.endsWith("-rgb") && idx < 40
);
uniqueHexTokens.forEach((entry, i) => {
  const col = i % swatchCols;
  const row = Math.floor(i / swatchCols);
  const sx = 48 + col * (swatchW + 24);
  const sy = 192 + row * (swatchH + 14);
  const card = makeFrame(`Swatch ${entry.name}`, sx, sy, swatchW, swatchH, C.card, C.hairline, 8);
  const chip = makeRect(`Chip ${entry.name}`, 10, 10, 48, 48, entry.parsed, C.hairline, 6);
  try {
    const paint = chip.fills[0];
    const boundPaint = figma.variables.setBoundVariableForPaint(paint, "color", entry.variable);
    chip.fills = [boundPaint];
  } catch (_) {}
  card.appendChild(chip);
  card.appendChild(makeText(`Name ${entry.name}`, entry.name, 70, 12, 12, C.ink, "Medium", swatchW - 80));
  card.appendChild(makeText(`Value ${entry.name}`, entry.tok.$value, 70, 28, 12, C.body, "Regular", swatchW - 80));
  card.appendChild(makeText(`Source ${entry.name}`, entry.tok.source, 70, 46, 12, C.body, "Regular", swatchW - 80));
  tokensBoard.appendChild(card);
});

const swatchRows = Math.ceil(uniqueHexTokens.length / swatchCols);
let yCursor = 192 + swatchRows * (swatchH + 14) + 32;

// Type Scale Section
tokensBoard.appendChild(makeText("Section Type Title", "TYPOGRAPHY SCALE (tailwind.config.ts)", 48, yCursor, 12, C.breeze, "Medium"));
yCursor += 28;
const typeScale = [
  { name: "display-xl", size: 96, lh: "96px", sample: "Start a war." },
  { name: "display-lg", size: 72, lh: "72px", sample: "KshetraNetra" },
  { name: "display-md", size: 48, lh: "48px", sample: "Strategic Theater" },
  { name: "display-sm", size: 32, lh: "36px", sample: "Scenario Library" },
  { name: "display-xs", size: 20, lh: "28px", sample: "Errant Missile Crisis" },
  { name: "body-lg", size: 18, lh: "28px", sample: "Command a nation through a live crisis." },
  { name: "body-md", size: 16, lh: "24px", sample: "Turn-based geopolitical wargame with tactical map." },
  { name: "body-sm", size: 14, lh: "20px", sample: "Decisions branch into alternate timelines." },
  { name: "caption-mono", size: 14, lh: "20px", sample: "STRATEGIC ASSETS — DEFCON 3" },
  { name: "caption-mono-sm", size: 12, lh: "16px", sample: "TURN-BASED GEOPOLITICAL WARGAME" },
];
for (const ts of typeScale) {
  const rowH = Math.max(36, ts.size + 14);
  const row = makeFrame(`Type ${ts.name}`, 48, yCursor, 1344, rowH, C.card, C.hairline, 8);
  row.appendChild(makeText(`Type Meta ${ts.name}`, `${ts.name} · ${ts.size}px / ${ts.lh}`, 16, 12, 12, C.body, "Medium"));
  row.appendChild(makeText(`Type Sample ${ts.name}`, ts.sample, 280, 6, Math.min(ts.size, 64), C.ink, "Regular", 1040));
  tokensBoard.appendChild(row);
  yCursor += rowH + 10;
}

// Spacing & Radius Section
yCursor += 20;
tokensBoard.appendChild(makeText("Section Spacing Title", "SPACING & BORDER RADIUS", 48, yCursor, 12, C.breeze, "Medium"));
yCursor += 28;
const spacings = [
  ["xxs", 2], ["xs", 4], ["sm", 8], ["md", 12], ["lg", 16], ["xl", 24], ["2xl", 32], ["3xl", 48], ["4xl", 64]
];
const spCard = makeFrame("Spacing Scale Card", 48, yCursor, 1344, 120, C.card, C.hairline, 8);
spacings.forEach(([label, px], idx) => {
  const bx = 24 + idx * 144;
  spCard.appendChild(makeText(`Spacing Label ${label}`, `${label} (${px}px)`, bx, 18, 12, C.body, "Medium"));
  spCard.appendChild(makeRect(`Spacing Bar ${label}`, bx, 48, Math.max(px, 2), 24, C.sunset, null, 2));
});
tokensBoard.appendChild(spCard);
yCursor += 160;
tokensBoard.resize(1440, yCursor);

// ============================================================================
// 2. MOTION PAGE (all 27 keyframes: 0%, 50%, 100%, reduced-motion poses)
// ============================================================================
const motionPage = figma.createPage();
motionPage.name = "Motion";
const motionNames = Object.keys(MOTION.keyframes);
const motionCardH = 172;
const motionBoardH = 260 + motionNames.length * (motionCardH + 14);
const motionBoard = makeFrame("Motion Board", 0, 0, 1440, motionBoardH, C.bg);
motionPage.appendChild(motionBoard);
addHeader(
  motionBoard,
  "KshetraNetra Design System — Motion",
  `All ${motionNames.length} Keyframes: 0%, 50%, 100% & Reduced-Motion Poses`,
  "Every @keyframes in frontend/src/ with real opacity, transform, filter, stroke, and colour poses plus prefers-reduced-motion fallback.",
  1440
);

const rmBanner = makeFrame("Reduced Motion Policy Card", 48, 160, 1344, 68, C.soft, C.hairline, 8);
rmBanner.appendChild(makeText("Reduced Motion Title", "PREFERS-REDUCED-MOTION: REDUCE · MOTION TOKENS: 150ms / 220ms / cubic-bezier(0.16, 1, 0.3, 1)", 16, 12, 12, C.sunset, "Medium"));
rmBanner.appendChild(makeText("Reduced Motion Body", "Proposed A4: standardize duration.fast (150ms) & duration.base (220ms), cap pulse scale at 1.08x, remove text-shadow glow loops; reduced-motion snaps to opacity: 1.", 16, 34, 13, C.body, "Regular", 1300));
motionBoard.appendChild(rmBanner);

function motionTiming(name) {
  const n = name.toLowerCase();
  if (n.includes("pulse") || n.includes("glow") || n.includes("vignette")) return { dur: "2000ms infinite", ease: "ease-in-out" };
  if (n.includes("spin") || n.includes("dash") || n.includes("marquee")) return { dur: "1200ms–12s linear infinite", ease: "linear" };
  if (n.includes("rain") || n.includes("snow") || n.includes("sand") || n.includes("fall") || n.includes("confetti")) return { dur: "1500ms–4000ms linear infinite", ease: "linear" };
  return { dur: "200ms–350ms", ease: "cubic-bezier(0.16, 1, 0.3, 1)" };
}

function parseStepProps(cssStr) {
  const out = {
    opacity: null,
    tx: 0,
    ty: 0,
    scale: 1,
    rotate: 0,
    brightness: 1,
    strokeOpacity: null,
    strokeWidth: null,
    dashOffset: null,
    glowRadius: 0,
    vignette: null,
    raw: (cssStr || "").trim(),
  };
  if (!cssStr) return out;

  const opM = cssStr.match(/(?:^|;|\s)opacity\s*:\s*([\d.]+)/);
  if (opM) out.opacity = parseFloat(opM[1]);

  const soM = cssStr.match(/stroke-opacity\s*:\s*([\d.]+)/);
  if (soM) out.strokeOpacity = parseFloat(soM[1]);

  const swM = cssStr.match(/stroke-width\s*:\s*([\d.]+)/);
  if (swM) out.strokeWidth = parseFloat(swM[1]);

  const doM = cssStr.match(/stroke-dashoffset\s*:\s*([-\d.]+)/);
  if (doM) out.dashOffset = parseFloat(doM[1]);

  const vigM = cssStr.match(/--nuclear-vignette\s*:\s*([\d.]+)/);
  if (vigM) out.vignette = parseFloat(vigM[1]);

  const brM = cssStr.match(/brightness\(\s*([\d.]+)\s*\)/);
  if (brM) out.brightness = parseFloat(brM[1]);

  const scM = cssStr.match(/scale\(\s*([\d.]+)\s*\)/);
  if (scM) out.scale = parseFloat(scM[1]);

  const rotM = cssStr.match(/rotate\(\s*([-\d.]+)deg\s*\)/);
  if (rotM) out.rotate = parseFloat(rotM[1]);

  const trM = cssStr.match(/translate\(\s*([^,)]+)\s*,\s*([^)]+)\s*\)/);
  if (trM) {
    out.tx = parseTranslateVal(trM[1], 80);
    out.ty = parseTranslateVal(trM[2], 32);
  }
  const txM = cssStr.match(/translateX\(\s*([^)]+)\s*\)/);
  if (txM) out.tx = parseTranslateVal(txM[1], 56);
  const tyM = cssStr.match(/translateY\(\s*([^)]+)\s*\)/);
  if (tyM) out.ty = parseTranslateVal(tyM[1], 24);

  const tsM = cssStr.match(/text-shadow\s*:\s*0\s+0\s+([\d.]+)px/);
  if (tsM) out.glowRadius = parseFloat(tsM[1]);

  return out;
}

function parseTranslateVal(val, pctRef) {
  const s = val.trim();
  if (s === "0") return 0;
  if (s.endsWith("vh")) return (parseFloat(s) / 100) * 24;
  if (s.endsWith("%")) return (parseFloat(s) / 100) * pctRef;
  if (s.endsWith("px")) return Math.max(-22, Math.min(22, parseFloat(s) * 0.45));
  return parseFloat(s) || 0;
}

function expandKeyframeTimeline(steps) {
  const pts = [];
  for (const [k, v] of Object.entries(steps || {})) {
    const parts = k.split(",").map(s => s.trim());
    for (const p of parts) {
      let pct = 0;
      if (p === "from") pct = 0;
      else if (p === "to") pct = 100;
      else pct = parseFloat(p.replace("%", ""));
      if (!Number.isNaN(pct)) pts.push({ pct, css: v });
    }
  }
  pts.sort((a, b) => a.pct - b.pct);
  const hasExplicit50 = pts.some(p => p.pct === 50);

  function sampleAt(targetPct) {
    if (pts.length === 0) return parseStepProps("");
    const exact = pts.find(p => p.pct === targetPct);
    if (exact) return parseStepProps(exact.css);
    let prev = pts[0];
    let next = pts[pts.length - 1];
    if (targetPct < prev.pct) {
      // Implicit 0% resting state
      prev = { pct: 0, css: "" };
      next = pts[0];
    } else if (targetPct > next.pct) {
      prev = pts[pts.length - 1];
      next = { pct: 100, css: "" };
    } else {
      for (let i = 0; i < pts.length - 1; i++) {
        if (pts[i].pct <= targetPct && pts[i + 1].pct >= targetPct) {
          prev = pts[i];
          next = pts[i + 1];
          break;
        }
      }
    }
    const a = parseStepProps(prev.css);
    const b = parseStepProps(next.css);
    const span = next.pct - prev.pct || 1;
    const t = Math.max(0, Math.min(1, (targetPct - prev.pct) / span));
    const lerp = (x, y) => x + (y - x) * t;
    return {
      opacity: lerp(a.opacity !== null ? a.opacity : 1, b.opacity !== null ? b.opacity : 1),
      tx: lerp(a.tx, b.tx),
      ty: lerp(a.ty, b.ty),
      scale: lerp(a.scale, b.scale),
      rotate: lerp(a.rotate, b.rotate),
      brightness: lerp(a.brightness, b.brightness),
      strokeOpacity: (a.strokeOpacity !== null || b.strokeOpacity !== null)
        ? lerp(a.strokeOpacity !== null ? a.strokeOpacity : 1, b.strokeOpacity !== null ? b.strokeOpacity : 1)
        : null,
      strokeWidth: (a.strokeWidth !== null || b.strokeWidth !== null)
        ? lerp(a.strokeWidth !== null ? a.strokeWidth : 2, b.strokeWidth !== null ? b.strokeWidth : 2)
        : null,
      dashOffset: (a.dashOffset !== null || b.dashOffset !== null)
        ? lerp(a.dashOffset !== null ? a.dashOffset : 0, b.dashOffset !== null ? b.dashOffset : 0)
        : null,
      glowRadius: lerp(a.glowRadius, b.glowRadius),
      vignette: (a.vignette !== null || b.vignette !== null)
        ? lerp(a.vignette !== null ? a.vignette : 0, b.vignette !== null ? b.vignette : 0)
        : null,
      raw: `interpolated (${Math.round(targetPct)}%)`,
    };
  }

  const p0 = sampleAt(0);
  const p50 = sampleAt(50);
  const p100 = sampleAt(100);
  const pReduced = {
    opacity: 1,
    tx: 0,
    ty: 0,
    scale: 1,
    rotate: 0,
    brightness: 1,
    strokeOpacity: p0.strokeOpacity !== null ? 1 : null,
    strokeWidth: p0.strokeWidth !== null ? 2 : null,
    dashOffset: p0.dashOffset !== null ? 0 : null,
    glowRadius: 0,
    vignette: p0.vignette !== null ? 0 : null,
    raw: "animation: none; opacity: 1; transform: none",
  };
  return { p0, p50, p100, pReduced, hasExplicit50 };
}

function brightenColor(c, factor) {
  if (!factor || factor === 1) return c;
  return {
    r: Math.min(1, c.r * factor),
    g: Math.min(1, c.g * factor),
    b: Math.min(1, c.b * factor),
  };
}

function summarizePose(kfName, pose, isReduced) {
  if (isReduced) return "animation: none; op: 1; static";
  const parts = [];
  if (pose.opacity !== null) parts.push(`op: ${pose.opacity.toFixed(2)}`);
  if (pose.tx !== 0 || pose.ty !== 0) parts.push(`t(${Math.round(pose.tx)},${Math.round(pose.ty)})`);
  if (pose.scale !== 1) parts.push(`scale(${pose.scale.toFixed(2)})`);
  if (pose.rotate !== 0) parts.push(`rot(${Math.round(pose.rotate)}°)`);
  if (pose.brightness !== 1) parts.push(`bright(${pose.brightness.toFixed(2)})`);
  if (pose.dashOffset !== null) parts.push(`dash: ${Math.round(pose.dashOffset)}`);
  if (pose.strokeWidth !== null) parts.push(`sw: ${pose.strokeWidth.toFixed(1)}`);
  if (pose.strokeOpacity !== null) parts.push(`so: ${pose.strokeOpacity.toFixed(2)}`);
  if (pose.glowRadius > 0) parts.push(`glow: ${Math.round(pose.glowRadius)}px`);
  if (pose.vignette !== null) parts.push(`vig: ${pose.vignette.toFixed(2)}`);
  if (parts.length === 0) return "op: 1; transform: none";
  return parts.join(" | ").slice(0, 34);
}

function motionElementColor(kfName) {
  const map = {
    dash: C.sunset,                                    // EscalationLadder active rung (#ff7a17)
    fall: C.ink,                                       // BattlefieldView rain/snow SVG (#ffffff)
    "geo-pulse": { r: 0, g: 1, b: 65 / 255 },          // GeoSearch radar pin (#00ff41)
    knFadeIn: C.body,                                  // Surface/content fade-in (#dadbdf)
    knForceMovementDash: C.breeze,                     // TacticalMap force movement line (#a0c3ec)
    knPulse: C.breeze,                                 // Subtle pulse indicator (#a0c3ec)
    knReveal: C.body,                                  // Content reveal (#dadbdf)
    loadingDotPulse: C.breeze,                         // LoadingFallback/PageSkeleton dot (accent-breeze #a0c3ec)
    marquee: C.hostile,                                // IntelligenceTicker alert strip (#e85d5d)
    notificationPanelSlideIn: C.breeze,                // Notification panel (#a0c3ec)
    paletteEnter: C.body,                              // CommandPalette dialog (#dadbdf)
    paletteOverlay: C.mute,                            // CommandPalette backdrop (#7d8187)
    rain: { r: 59 / 255, g: 130 / 255, b: 246 / 255 }, // WeatherImpact RainOverlay (rgba(59,130,246))
    sand: { r: 217 / 255, g: 119 / 255, b: 6 / 255 },  // WeatherImpact SandstormOverlay (#d97706)
    snow: C.ink,                                       // WeatherImpact SnowOverlay (white)
    spin: { r: 0, g: 229 / 255, b: 1 },                // SituationRoom3D holographic ring (#00e5ff)
    timelineDotPulse: C.breeze,                        // EventTimeline dot (#a0c3ec)
    timelineNodeEnter: C.body,                         // EventTimeline node (#dadbdf)
    toastEnter: C.breeze,                              // ToastCenter info card (#a0c3ec)
    wargameAarStagger: C.body,                         // AfterActionReport stagger block (#dadbdf)
    wargameConfettiFall: C.twilight,                   // OutcomeCelebration confetti (#c4b5fd)
    wargameDiagramHighlightPulse: C.sunset,            // TheaterDiagram highlight (#ff7a17)
    wargameEscalationRungPulse: C.sunset,              // EscalationMeter active rung (#ff7a17)
    wargameHighlightCritical: C.hostile,               // TacticalMap critical highlight (#e85d5d)
    wargameHighlightPulse: C.sunset,                   // TacticalMap highlight pulse (#ff7a17)
    wargameNuclearVignette: C.hostile,                 // Nuclear vignette (#e85d5d)
    wargameOutcomeGlow: C.sunset,                      // AfterActionReport outcome glow (#ff7a17)
  };
  return map[kfName] || C.breeze;
}

function renderPoseSample(stage, kfName, pose, baseColor, isReduced) {
  const stageW = 204;
  const stageH = 66;
  const cx = stageW / 2;
  const cy = stageH / 2;

  // Origin reference guide (subtle crosshair + center box outline)
  const guideH = makeRect(`Guide H ${kfName}`, 12, cy, stageW - 24, 1, C.hairline, null, 0);
  guideH.opacity = 0.55;
  stage.appendChild(guideH);
  const guideV = makeRect(`Guide V ${kfName}`, cx, 8, 1, stageH - 16, C.hairline, null, 0);
  guideV.opacity = 0.55;
  stage.appendChild(guideV);

  const op = pose.opacity !== null ? pose.opacity : 1;
  const fillCol = brightenColor(baseColor, pose.brightness);

  // Dash-offset animations: render a track of moving dash segments
  if (pose.dashOffset !== null) {
    const segW = 14;
    const gap = 10;
    const period = segW + gap;
    const shift = -(pose.dashOffset % period);
    for (let sx = -24; sx < stageW + 24; sx += period) {
      const seg = makeRect(`Dash Seg ${kfName}`, sx + shift, cy - 3, segW, 6, fillCol, null, 3);
      seg.opacity = op;
      stage.appendChild(seg);
    }
    return;
  }

  // Vignette animation: render a dark card with a crimson/hostile border & radial-like glow
  if (pose.vignette !== null) {
    const vigAmt = pose.vignette;
    const frame = makeFrame(`Vignette Box ${kfName}`, 24, 10, stageW - 48, stageH - 20, C.card, C.hostile, 6);
    frame.strokeWeight = 1 + vigAmt * 4;
    frame.strokes = solid(C.hostile, Math.max(0.12, vigAmt));
    if (vigAmt > 0) {
      frame.effects = [{
        type: "DROP_SHADOW",
        color: { r: C.hostile.r, g: C.hostile.g, b: C.hostile.b, a: Math.min(0.85, vigAmt * 0.75) },
        offset: { x: 0, y: 0 },
        radius: Math.round(vigAmt * 14),
        visible: true,
        blendMode: "NORMAL",
      }];
    }
    stage.appendChild(frame);
    return;
  }

  // Pulse / ring / dot animations
  const isCircle = kfName.toLowerCase().includes("dot") || kfName.toLowerCase().includes("pulse");
  const baseW = isCircle ? 22 : (pose.rotate !== 0 ? 44 : 52);
  const baseH = isCircle ? 22 : (pose.rotate !== 0 ? 16 : 24);
  const effectiveScale = kfName === "wargameHighlightPulse" ? Math.min(pose.scale, 1.08) : pose.scale;
  const w = Math.max(6, Math.round(baseW * effectiveScale));
  const h = Math.max(6, Math.round(baseH * effectiveScale));

  const targetCx = cx + pose.tx;
  const targetCy = cy + pose.ty;

  if (pose.rotate !== 0) {
    // Rotate around the element's bounding-box centre (OpenPencil rotates around top-left (x, y)
    // using Figma's CCW screen-space matrix [[cos, sin, x], [-sin, cos, y]]).
    const rad = (pose.rotate * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    const rx = targetCx - (w / 2) * cosA - (h / 2) * sinA;
    const ry = targetCy + (w / 2) * sinA - (h / 2) * cosA;

    // Asymmetric pill with leading orange tip so rotation angle is unmistakable
    const grp = makeFrame(`Rot Group ${kfName}`, rx, ry, w, h, fillCol, C.hairline, 4);
    grp.opacity = op;
    const tip = makeRect(`Rot Tip ${kfName}`, w - 10, 3, 7, h - 6, C.sunset, null, 2);
    grp.appendChild(tip);
    grp.rotation = pose.rotate;
    stage.appendChild(grp);
    return;
  }

  const x = targetCx - w / 2;
  const y = targetCy - h / 2;

  const radius = isCircle ? 9999 : 5;
  const strokeCol = pose.strokeWidth !== null ? C.hostile : (pose.strokeOpacity !== null ? C.breeze : C.ink);
  const el = makeRect(`Sample ${kfName}`, x, y, w, h, fillCol, null, radius);
  el.opacity = op;
  if (pose.strokeWidth !== null) {
    el.strokes = solid(strokeCol, 1);
    el.strokeWeight = pose.strokeWidth;
  } else if (pose.strokeOpacity !== null) {
    el.strokes = solid(strokeCol, pose.strokeOpacity);
    el.strokeWeight = 2;
  }
  if (pose.glowRadius > 0 && kfName !== "wargameOutcomeGlow") {
    el.effects = [{
      type: "DROP_SHADOW",
      color: { r: C.sunset.r, g: C.sunset.g, b: C.sunset.b, a: 0.9 },
      offset: { x: 0, y: 0 },
      radius: Math.round(pose.glowRadius),
      visible: true,
      blendMode: "NORMAL",
    }];
  }
  stage.appendChild(el);
}

motionNames.forEach((kfName, idx) => {
  const entry = MOTION.keyframes[kfName][0];
  const tl = expandKeyframeTimeline(entry.steps);
  const timing = motionTiming(kfName);

  const ry = 248 + idx * (motionCardH + 14);
  const row = makeFrame(`Keyframe ${kfName}`, 48, ry, 1344, motionCardH, C.card, C.hairline, 8);
  row.appendChild(makeText(`KF Name ${kfName}`, kfName, 20, 16, 16, C.ink, "Semi Bold", 360));
  row.appendChild(makeText(`KF Source ${kfName}`, entry.source, 20, 44, 12, C.body, "Regular", 360));
  row.appendChild(makeText(`KF Timing ${kfName}`, `Duration: ${timing.dur}  |  Easing: ${timing.ease}`, 20, 74, 12, C.breeze, "Regular", 360));
  row.appendChild(makeText(`KF Reduced ${kfName}`, "Reduced motion: animation: none !important (snaps to resting state)", 20, 108, 12, C.sunsetSoft, "Regular", 360));

  const elColor = motionElementColor(kfName);
  const poses = [
    { label: "0%", pose: tl.p0, x: 396, accent: C.body, sampleCol: elColor, isReduced: false },
    { label: tl.hasExplicit50 ? "50%" : "50% (interpolated)", pose: tl.p50, x: 632, accent: C.breeze, sampleCol: elColor, isReduced: false },
    { label: "100%", pose: tl.p100, x: 868, accent: C.sunset, sampleCol: elColor, isReduced: false },
    { label: "reduced-motion", pose: tl.pReduced, x: 1104, accent: C.sunsetSoft, sampleCol: elColor, isReduced: true },
  ];

  for (const p of poses) {
    const box = makeFrame(`Pose ${kfName} ${p.label}`, p.x, 16, 224, 140, C.soft, C.hairline, 6);
    box.appendChild(makeText(`Pose Label ${kfName} ${p.label}`, p.label, 10, 8, 12, p.accent, "Medium", 204));
    const stage = makeFrame(`Pose Stage ${kfName} ${p.label}`, 10, 28, 204, 66, C.bg, C.hairline, 4);
    stage.clipsContent = true;
    renderPoseSample(stage, kfName, p.pose, p.sampleCol, p.isReduced);
    box.appendChild(stage);
    box.appendChild(makeText(`Pose Values ${kfName} ${p.label}`, summarizePose(kfName, p.pose, p.isReduced), 10, 102, 12, C.body, "Regular", 204));
    row.appendChild(box);
  }
  motionBoard.appendChild(row);
});

// ============================================================================
// 3. STATES PAGE (6 components x 8 states)
// ============================================================================
const statesPage = figma.createPage();
statesPage.name = "States";
const statesList = ["default", "hover", "active", "focus", "disabled", "loading", "empty", "error"];
const compRows = [
  { name: "Primary Button (.kn-btn-primary)", kind: "btn-primary" },
  { name: "Outline Button (.kn-btn-outline)", kind: "btn-outline" },
  { name: "Input Field (.kn-input)", kind: "input" },
  { name: "Scenario Card (.kn-card)", kind: "card" },
  { name: "Command Prompt (CommandPrompt)", kind: "prompt" },
  { name: "Escalation Badge (Badge)", kind: "badge" },
];
const statesW = 1960;
const statesH = 240 + compRows.length * 140;
const statesBoard = makeFrame("States Board", 0, 0, statesW, statesH, C.bg);
statesPage.appendChild(statesBoard);
addHeader(
  statesBoard,
  "KshetraNetra Design System — Component States",
  "Core Components Across All 8 States",
  "Default, hover, active, focus, disabled, loading, empty, and error states for KshetraNetra primitives.",
  statesW
);

statesList.forEach((st, ci) => {
  statesBoard.appendChild(makeText(`State Col ${st}`, st.toUpperCase(), 280 + ci * 204, 168, 12, C.breeze, "Medium"));
});

compRows.forEach((comp, ri) => {
  const ry = 200 + ri * 140;
  statesBoard.appendChild(makeText(`Comp Row Label ${comp.kind}`, comp.name, 48, ry + 42, 13, C.ink, "Medium", 210));
  statesList.forEach((st, ci) => {
    const cx = 280 + ci * 204;
    const cell = makeFrame(`Cell ${comp.kind} ${st}`, cx, ry, 188, 116, C.card, C.hairline, 8);
    const isErr = st === "error";
    const isFocus = st === "focus";
    const isDis = st === "disabled";
    const isLoad = st === "loading";
    const isEmpty = st === "empty";
    const isActive = st === "active";
    const borderCol = isErr ? C.hostile : (isFocus || isLoad || isActive ? C.breeze : (st === "hover" ? C.body : (isEmpty ? C.mid : C.hairline)));

    function addFocusRing(x, y, w, h, rad) {
      const ring = makeFrame(`Focus Ring ${comp.kind}`, x - 4, y - 4, w + 8, h + 8, null, C.breeze, rad + 3);
      ring.strokeWeight = 2;
      cell.appendChild(ring);
    }

    function addSpinner(parent, sx, sy, col) {
      const sp = makeFrame(`Spinner ${comp.kind} ${st}`, sx, sy, 14, 14, null, col, 9999);
      sp.strokeWeight = 2;
      sp.dashPattern = [18, 10];
      parent.appendChild(sp);
    }

    if (comp.kind === "btn-primary" || comp.kind === "btn-outline") {
      const isPrim = comp.kind === "btn-primary";
      const bg = isPrim
        ? (isErr ? C.hostile : (isDis || isEmpty ? C.soft : (isLoad || st === "hover" ? C.body : (isActive ? { r: 200/255, g: 204/255, b: 210/255 } : C.ink))))
        : (isDis || isEmpty ? C.card : (isActive || isLoad ? C.soft : C.bg));
      const fg = isPrim
        ? (isDis || isEmpty ? C.mute : C.bg)
        : (isErr ? C.hostile : (isDis || isEmpty ? C.mute : C.ink));
      const bx = isActive ? 20 : 18;
      const by = isActive ? 37 : 36;
      const bw = isActive ? 148 : 152;
      const bh = isActive ? 42 : 44;
      if (isFocus) addFocusRing(bx, by, bw, bh, 8);
      const btnStroke = isPrim ? (isEmpty ? C.mid : (isDis ? C.hairline : null)) : borderCol;
      const btn = makeFrame(`Btn ${comp.kind} ${st}`, bx, by, bw, bh, bg, btnStroke, 8);
      if (isEmpty) btn.dashPattern = [4, 4];
      const label = isLoad ? "Executing..." : (isEmpty ? "No action" : (isErr ? "Retry action" : "Execute turn"));
      if (isLoad) {
        addSpinner(btn, 18, Math.round((bh - 14) / 2), isPrim ? C.bg : C.breeze);
        btn.appendChild(makeText(`Btn Text ${comp.kind} ${st}`, label, 40, Math.round((bh - 18) / 2), 13, fg, "Medium"));
      } else {
        btn.appendChild(makeText(`Btn Text ${comp.kind} ${st}`, label, 28, Math.round((bh - 18) / 2), 13, fg, "Medium"));
      }
      cell.appendChild(btn);
    } else if (comp.kind === "input" || comp.kind === "prompt") {
      if (isFocus) addFocusRing(12, 34, 164, 46, 8);
      const inpBg = isActive ? C.card : (isDis ? C.card : C.soft);
      const inp = makeFrame(`Inp ${comp.kind} ${st}`, 12, 34, 164, 46, inpBg, borderCol, 8);
      if (isEmpty) inp.dashPattern = [4, 4];
      const txt = isEmpty ? (comp.kind === "prompt" ? "Ask advisor" : "Enter callsign")
        : isLoad ? "Validating..."
        : isErr ? "Invalid theater ID"
        : "Errant Missile";
      const txtCol = (isEmpty || isDis) ? C.mute : (isErr ? C.hostile : C.ink);
      inp.appendChild(makeText(`Inp Text ${comp.kind} ${st}`, txt, 12, 14, 12, txtCol, "Regular"));
      if (isLoad) addSpinner(inp, 138, 16, C.breeze);
      cell.appendChild(inp);
    } else if (comp.kind === "card") {
      if (isFocus) addFocusRing(12, 16, 164, 84, 8);
      const subBg = (st === "hover" || isActive || isLoad) ? C.soft : C.bg;
      const sub = makeFrame(`Card ${st}`, 12, 16, 164, 84, subBg, borderCol, 8);
      if (isEmpty) sub.dashPattern = [4, 4];
      if (isLoad) {
        sub.appendChild(makeRect(`Card Skel 1 ${st}`, 12, 16, 112, 12, C.mid, null, 4));
        sub.appendChild(makeRect(`Card Skel 2 ${st}`, 12, 38, 84, 10, C.hairline, null, 4));
        sub.appendChild(makeText(`Card Meta ${st}`, "Loading theater...", 12, 58, 12, C.mute, "Regular"));
      } else {
        const title = isEmpty ? "No scenarios" : (isErr ? "Load failed" : "Errant Missile");
        const tCol = isErr ? C.hostile : ((isEmpty || isDis) ? C.mute : C.ink);
        sub.appendChild(makeText(`Card Title ${st}`, title, 12, 14, 12, tCol, "Medium"));
        sub.appendChild(makeText(`Card Meta ${st}`, `State: ${st}`, 12, 38, 12, isDis || isEmpty ? C.mute : C.body, "Regular"));
      }
      cell.appendChild(sub);
    } else {
      if (isFocus) addFocusRing(24, 36, 140, 44, 9999);
      const bCol = isErr ? C.hostile : (isLoad ? C.breeze : (isActive ? C.sunset : ((isDis || isEmpty) ? C.mute : C.twilight)));
      const badge = makeFrame(`Badge ${st}`, 24, 36, 140, 44, isDis || isEmpty ? C.card : C.soft, bCol, 9999);
      if (isEmpty) badge.dashPattern = [4, 4];
      const bTxt = isEmpty ? "DEFCON · --" : `DEFCON · ${st.toUpperCase()}`;
      if (isLoad) {
        addSpinner(badge, 12, 15, C.breeze);
        badge.appendChild(makeText(`Badge Text ${st}`, "DEFCON · ...", 32, 14, 12, bCol, "Medium"));
      } else {
        badge.appendChild(makeText(`Badge Text ${st}`, bTxt, 14, 14, 12, bCol, "Medium"));
      }
      cell.appendChild(badge);
    }
    statesBoard.appendChild(cell);
  });
});

// ============================================================================
// 4. SCREENS PAGE (Home, Play, Scenarios, War Room)
// ============================================================================
const screensPage = figma.createPage();
screensPage.name = "Screens";
const screensBoard = makeFrame("Screens Board", 0, 0, 3100, 2100, C.bg);
screensPage.appendChild(screensBoard);
addHeader(
  screensBoard,
  "KshetraNetra Design System — Key Screens",
  "Primary Product Surfaces (1440x900 Desktop)",
  "Home (/), Play Wargame Hub (/play), Scenario Library (/scenarios), and War Room (/war-room).",
  3100
);

// Screen 1: Home (/)
const scrHome = makeFrame("Screen Home (/)", 48, 180, 1440, 900, C.bg, C.hairline, 12);
scrHome.appendChild(makeFrame("Home Topbar", 0, 0, 1440, 36, C.bg, C.hairline));
scrHome.appendChild(makeText("Home Eyebrow Top", "Turn-based geopolitical wargame", 616, 10, 12, C.mute, "Medium"));
scrHome.appendChild(makeText("Home Eyebrow", "KshetraNetra", 672, 96, 12, C.sunset, "Medium"));
scrHome.appendChild(makeText("Home Hero Title", "Start a war", 554, 124, 56, C.ink, "Regular"));
scrHome.appendChild(makeText("Home Hero Subtitle", "Command a nation through a live crisis — map highlights, escalation, domain panels, and decisions that branch into alternate timelines.", 360, 200, 18, C.body, "Regular", 720));
const cta1 = makeFrame("Home CTA Primary", 520, 276, 148, 44, C.ink, null, 8);
cta1.appendChild(makeText("Home CTA Primary Label", "Start war ->", 34, 13, 14, C.bg, "Medium"));
const cta2 = makeFrame("Home CTA MyWars", 684, 276, 116, 44, C.bg, C.hairline, 8);
cta2.appendChild(makeText("Home CTA MyWars Label", "My wars", 28, 13, 14, C.ink, "Regular"));
const cta3 = makeFrame("Home CTA Codex", 816, 276, 124, 44, C.bg, C.hairline, 8);
cta3.appendChild(makeText("Home CTA Codex Label", "Open codex", 22, 13, 14, C.ink, "Regular"));
scrHome.appendChild(cta1); scrHome.appendChild(cta2); scrHome.appendChild(cta3);

const featPanel = makeFrame("Home Featured Scenarios", 180, 360, 1080, 290, C.card, C.hairline, 8);
featPanel.appendChild(makeText("Featured Eyebrow", "Featured scenarios", 476, 24, 12, C.breeze, "Medium"));
["Errant Missile", "Taiwan Strait", "Baltic Flashpoint", "Hormuz Closure"].forEach((sc, i) => {
  const scCard = makeFrame(`Home Preset ${sc}`, 32 + i * 258, 76, 242, 176, C.soft, i === 0 ? C.breeze : C.hairline, 8);
  scCard.appendChild(makeText(`Preset Title ${sc}`, sc, 16, 20, 16, C.ink, "Medium"));
  scCard.appendChild(makeText(`Preset Desc ${sc}`, "Live crisis simulation with escalation gates.", 16, 52, 13, C.body, "Regular", 210));
  featPanel.appendChild(scCard);
});
scrHome.appendChild(featPanel);
[
  ["Play", "Turn-based crisis loop with live Leaflet theater map and DEFCON escalation gates."],
  ["My Wars", "Replayable branch history, saved timelines, and side-by-side outcome comparison."],
  ["Codex", "100+ doctrine, force posture, and geopolitical reference entries."]
].forEach(([colT, colBody], i) => {
  const colC = makeFrame(`Home Pillar ${colT}`, 180 + i * 368, 680, 344, 150, C.card, C.hairline, 8);
  colC.appendChild(makeText(`Pillar Title ${colT}`, colT, 20, 24, 18, C.ink, "Medium"));
  colC.appendChild(makeText(`Pillar Body ${colT}`, colBody, 20, 58, 13, C.body, "Regular", 300));
  scrHome.appendChild(colC);
});
screensBoard.appendChild(scrHome);

// Screen 2: Play Wargame Hub (/play)
const scrPlay = makeFrame("Screen Play (/play)", 1548, 180, 1440, 900, C.bg, C.hairline, 12);
const playTop = makeFrame("Play HUD Header", 0, 0, 1440, 64, C.card, C.hairline);
playTop.appendChild(makeText("Play Session Title", "ERRANT MISSILE · TURN 03 / 10", 24, 22, 14, C.ink, "Medium"));
playTop.appendChild(makeText("Play Defcon", "DEFCON 3 · ESCALATION 42%", 1160, 22, 12, C.sunset, "Medium"));
scrPlay.appendChild(playTop);
const mapArea = makeFrame("Play Tactical Map", 24, 88, 860, 780, C.soft, C.hairline, 8);
mapArea.appendChild(makeText("Map Watermark", "TACTICAL THEATER MAP (LEAFLET)", 28, 24, 12, C.breeze, "Medium"));
mapArea.appendChild(makeRect("Map Highlight Zone", 220, 220, 260, 180, C.midnight, C.breeze, 8));
mapArea.appendChild(makeText("Map Zone Label", "ACTIVE SECTOR · AIRSPACE ALERT", 240, 298, 12, C.breeze, "Medium"));
scrPlay.appendChild(mapArea);
const briefPanel = makeFrame("Play Briefing Panel", 908, 88, 508, 780, C.card, C.hairline, 8);
briefPanel.appendChild(makeText("Briefing Kicker", "INTELLIGENCE BRIEFING", 24, 24, 12, C.sunset, "Medium"));
briefPanel.appendChild(makeText("Briefing Headline", "Unidentified ballistic track detected over disputed corridor", 24, 52, 20, C.ink, "Medium", 460));
briefPanel.appendChild(makeText("Briefing Body", "Early warning radar confirms launch signature. Diplomatic hotline remains open for 4 minutes before automated intercept.", 24, 118, 14, C.body, "Regular", 460));
["Establish emergency hotline", "Scramble interceptors", "Issue public deterrent warning"].forEach((opt, i) => {
  const ch = makeFrame(`Play Choice ${i + 1}`, 24, 240 + i * 76, 460, 60, C.soft, i === 0 ? C.breeze : C.hairline, 8);
  ch.appendChild(makeText(`Choice Text ${i + 1}`, opt, 16, 20, 14, C.ink, "Regular"));
  briefPanel.appendChild(ch);
});
scrPlay.appendChild(briefPanel);
screensBoard.appendChild(scrPlay);

// Screen 3: Scenario Library (/scenarios)
const scrScen = makeFrame("Screen Scenario Library (/scenarios)", 48, 1140, 1440, 900, C.bg, C.hairline, 12);
scrScen.appendChild(makeText("Scenarios Title", "Scenario library", 48, 40, 28, C.ink, "Semi Bold"));
scrScen.appendChild(makeText("Scenarios Sub", "Persisted runs and branch history", 48, 78, 12, C.mute, "Medium"));
const cmpBtn = makeFrame("Scenarios Compare Btn", 1220, 48, 172, 44, C.bg, C.twilight, 8);
cmpBtn.appendChild(makeText("Compare Btn Label", "Compare selected", 26, 14, 12, C.twilight, "Medium"));
scrScen.appendChild(cmpBtn);
for (let i = 0; i < 6; i++) {
  const col = i % 3;
  const row = Math.floor(i / 3);
  const card = makeFrame(`Scenario Item ${i + 1}`, 48 + col * 456, 140 + row * 340, 432, 312, C.card, C.hairline, 8);
  card.appendChild(makeText(`Scenario Name ${i + 1}`, `Theater Run #${i + 101}`, 24, 24, 18, C.ink, "Medium"));
  card.appendChild(makeText(`Scenario Meta ${i + 1}`, "Turn 06 · Branched timeline · Completed", 24, 56, 13, C.body, "Regular"));
  const act = makeFrame(`Scenario Action ${i + 1}`, 24, 244, 120, 44, C.ink, null, 8);
  act.appendChild(makeText(`Scenario Action Label ${i + 1}`, "Open run", 28, 14, 13, C.bg, "Medium"));
  card.appendChild(act);
  scrScen.appendChild(card);
}
screensBoard.appendChild(screensBoard ? scrScen : scrScen);

// Screen 4: War Room (/war-room)
const scrWar = makeFrame("Screen War Room (/war-room)", 1548, 1140, 1440, 900, C.bg, C.hairline, 12);
const warBanner = makeFrame("War Room Notice Banner", 0, 0, 1440, 72, C.soft, C.hairline);
warBanner.appendChild(makeText("War Room Kicker", "Advanced / legacy simulation", 620, 14, 12, C.sunset, "Medium"));
warBanner.appendChild(makeText("War Room Notice", "New commanders should start at Play — the turn-based wargame is the primary product.", 440, 36, 13, C.body, "Regular"));
scrWar.appendChild(warBanner);
const warPrompt = makeFrame("War Room Prompt Card", 120, 120, 1200, 220, C.card, C.hairline, 8);
warPrompt.appendChild(makeText("War Room Prompt Title", "Live simulation workspace", 28, 24, 14, C.breeze, "Medium"));
const warInput = makeFrame("War Room Prompt Input", 28, 64, 1144, 80, C.soft, C.hairline, 8);
warInput.appendChild(makeText("War Room Placeholder", "Describe a geopolitical flashpoint", 16, 16, 14, C.mute, "Regular"));
warPrompt.appendChild(warInput);
const warGo = makeFrame("War Room Launch Btn", 28, 160, 180, 44, C.ink, null, 8);
warGo.appendChild(makeText("War Room Launch Label", "Launch simulation", 28, 14, 13, C.bg, "Medium"));
warPrompt.appendChild(warGo);
scrWar.appendChild(warPrompt);
const warFeed = makeFrame("War Room Telemetry Feed", 120, 372, 1200, 460, C.card, C.hairline, 8);
warFeed.appendChild(makeText("War Room Feed Title", "Simulation stream & telemetry", 28, 24, 12, C.body, "Medium"));
scrWar.appendChild(warFeed);
screensBoard.appendChild(scrWar);

return {
  pages: figma.root.children.map(p => ({ name: p.name, children: p.children.length })),
  colorVars: colorEntries.length,
  dimTokens: dimEntries.length,
  keyframes: motionNames.length,
};
"""

js_code = (
    js_template
    .replace("__TOKENS_JSON__", json.dumps(tokens_data))
    .replace("__MOTION_JSON__", json.dumps(motion_data))
)

with tempfile.TemporaryDirectory() as tmp:
    tmp_path = Path(tmp)
    init_html = tmp_path / "init.html"
    init_html.write_text("<div>init</div>", encoding="utf-8")
    subprocess.run(
        ["openpencil", "import", "--no-icon-names", str(init_html), "-o", str(fig_path), "--pageName", "Tokens"],
        check=True,
    )
    res = subprocess.run(
        ["openpencil", "eval", str(fig_path), "-w", "--stdin"],
        input=js_code,
        text=True,
        check=True,
    )
    print(res.stdout)
