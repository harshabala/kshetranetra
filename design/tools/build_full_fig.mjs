import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const figPath = path.join(repo, 'design/kshetranetra.fig');
const inventoryPath = path.join(repo, 'design/inventory.md');

// Parse inventory.md so .fig is guaranteed 100% synced with inventory
const invText = fs.readFileSync(inventoryPath, 'utf8');

function parseTable(sectionHeading) {
  const idx = invText.indexOf(`## ${sectionHeading}`);
  if (idx === -1) return [];
  const rest = invText.slice(idx);
  const nextH2 = rest.indexOf('\n## ', 4);
  const block = nextH2 === -1 ? rest : rest.slice(0, nextH2);
  const rows = [];
  for (const line of block.split('\n')) {
    if (!line.startsWith('|') || line.startsWith('|---') || line.startsWith('| Screen ') || line.startsWith('| Component ') || line.startsWith('| Flow ') || line.startsWith('| Mode ')) continue;
    const cols = line.split('|').slice(1, -1).map((c) => c.trim().replace(/^`|`$/g, ''));
    if (cols.length >= 2) rows.push(cols);
  }
  return rows;
}

const invScreens = parseTable('Screens').map(([name, category, source]) => ({ name, category, source }));
const invComponents = parseTable('Components').map(([name, category, variants, states, count, source]) => ({
  name,
  category,
  variants: variants.split(',').map((s) => s.trim()),
  states: states.split(',').map((s) => s.trim()),
  count: parseInt(count, 10),
  source,
}));
const invFlows = parseTable('User Flows').map(([name, screensStr, source]) => ({
  name,
  steps: screensStr.split('→').map((s) => s.trim()),
  source,
}));

const floatSpecs = [
  ['space/1', 4],
  ['space/2', 8],
  ['space/3', 12],
  ['space/4', 16],
  ['space/5', 20],
  ['space/6', 24],
  ['radius/sm', 6],
  ['radius/md', 12],
  ['radius/full', 999],
  ['text/xs', 11],
  ['text/sm', 13],
  ['text/base', 14],
  ['text/lg', 16],
  ['text/xl', 20],
].map(([name, value]) => ({ name, value }));

const pluginScript = String.raw`
const INV_SCREENS = __INV_SCREENS__;
const INV_COMPONENTS = __INV_COMPONENTS__;
const INV_FLOWS = __INV_FLOWS__;
const FLOAT_SPECS = __FLOAT_SPECS__;

await figma.loadFontAsync({ family: "Inter", style: "Regular" });
await figma.loadFontAsync({ family: "Inter", style: "Medium" });
await figma.loadFontAsync({ family: "Inter", style: "Semi Bold" });
await figma.loadFontAsync({ family: "Inter", style: "Bold" }).catch(() => {});

const cols = await figma.variables.getLocalVariableCollectionsAsync();
const colorCol = cols.find(c => c.name === "KshetraNetra Colors") || cols[0];
const dimCol = cols.find(c => c.name === "KshetraNetra Dimensions") || colorCol;
const darkModeId = colorCol.modes.find(m => m.name.toLowerCase().includes("dark"))?.modeId || colorCol.modes[0].modeId;
const dimModeId = dimCol.modes[0].modeId;

let allVars = await figma.variables.getLocalVariablesAsync();
const varByName = new Map(allVars.map(v => [v.name, v]));

for (const spec of FLOAT_SPECS) {
  if (!varByName.has(spec.name)) {
    const v = figma.variables.createVariable(spec.name, dimCol, "FLOAT");
    v.setValueForMode(dimModeId, spec.value);
    varByName.set(spec.name, v);
  }
}

if (!varByName.has("text-secondary-aa")) {
  const v = figma.variables.createVariable("text-secondary-aa", colorCol, "COLOR");
  const aaVal = { r: 156/255, g: 163/255, b: 175/255, a: 1 };
  for (const m of colorCol.modes) {
    v.setValueForMode(m.modeId, aaVal);
  }
  varByName.set("text-secondary-aa", v);
}

const V = (names) => {
  for (const n of (Array.isArray(names) ? names : [names])) {
    if (varByName.has(n)) return varByName.get(n);
  }
  return null;
};

function parseHex(h) {
  const s = (h || "#0d0f12").replace("#", "");
  const full = s.length === 3 ? s.split("").map(x => x + x).join("") : s.slice(0, 6);
  return {
    r: parseInt(full.slice(0, 2), 16) / 255,
    g: parseInt(full.slice(2, 4), 16) / 255,
    b: parseInt(full.slice(4, 6), 16) / 255,
  };
}

const bindPaint = (node, prop, varNames, fallbackHex = "#14171c", opacity = 1) => {
  const v = V(varNames);
  let paint = { type: "SOLID", color: parseHex(fallbackHex), opacity };
  if (v) paint = figma.variables.setBoundVariableForPaint(paint, "color", v);
  node[prop] = [paint];
  // Re-apply opacity if bound variable reset it
  if (opacity !== 1 && node[prop]?.[0]) {
    const p2 = { ...node[prop][0], opacity };
    node[prop] = [p2];
  }
};

const bindFloat = (node, field, varNames, fallbackVal) => {
  if (fallbackVal !== undefined) node[field] = fallbackVal;
  const v = V(varNames);
  if (v) {
    try { node.setBoundVariable(field, v); } catch {}
  }
};

function getOrReplacePage(name) {
  let p = figma.root.children.find(c => c.name === name);
  if (p) {
    for (const ch of [...p.children]) {
      try { ch.remove(); } catch {}
    }
  } else {
    p = figma.createPage();
    p.name = name;
  }
  return p;
}

for (const pn of ["Components", "States", "Screens", "Flows"]) {
  getOrReplacePage(pn);
}

function makeText(str, sizeVar, fallbackSize, colorVars, fallbackHex, weight = "Regular", maxW = null) {
  const t = figma.createText();
  t.fontName = { family: "Inter", style: weight };
  t.characters = String(str);
  bindFloat(t, "fontSize", sizeVar, fallbackSize);
  bindPaint(t, "fills", colorVars, fallbackHex);
  if (maxW) {
    t.textAutoResize = "HEIGHT";
    t.resize(maxW, Math.max(16, fallbackSize * 1.4));
  }
  return t;
}

function makeAutoFrame(name, dir = "VERTICAL", gapVars = ["space/2"], gapVal = 8, padVars = ["space/3"], padVal = 12) {
  const f = figma.createFrame();
  f.name = name;
  f.layoutMode = dir;
  f.primaryAxisSizingMode = "AUTO";
  f.counterAxisSizingMode = "AUTO";
  f.fills = [];
  bindFloat(f, "itemSpacing", gapVars, gapVal);
  for (const p of ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"]) {
    bindFloat(f, p, padVars, padVal);
  }
  return f;
}

function getCombos(comp) {
  const v = comp.variants;
  const s = comp.states;
  if (v.length === 1 && s.length === 1) return [{ variant: v[0], state: s[0] }];
  if (s.length === 1) return v.map(vr => ({ variant: vr, state: s[0] }));
  if (v.length === 1) return s.map(st => ({ variant: v[0], state: st }));
  return [
    ...s.map(st => ({ variant: v[0], state: st })),
    ...v.slice(1).map(vr => ({ variant: vr, state: s[0] })),
  ];
}

// Color helpers mapped to KshetraNetra tokens
const C_BG = ["tw/color/canvas", "css/kn-bg"];
const C_CARD = ["tw/color/canvas/card", "css/kn-card"];
const C_SOFT = ["tw/color/canvas/soft", "css/kn-surface"];
const C_BORDER = ["tw/color/hairline", "css/kn-border"];
const C_INK = ["tw/color/ink", "css/kn-text-primary"];
const C_BODY = ["tw/color/body", "css/kn-text"];
const C_MUTED = ["text-secondary-aa", "tw/color/body"];
const C_PRIMARY = ["tw/color/primary", "tw/color/accent/sunset", "css/kn-amber"];
const C_ON_PRIMARY = ["tw/color/on-primary"];
const C_BREEZE = ["tw/color/accent/breeze", "css/kn-info"];
const C_SUNSET = ["tw/color/accent/sunset", "css/kn-warning"];
const C_TWILIGHT = ["tw/color/accent/twilight"];
const C_HOSTILE = ["tw/color/hostile", "css/kn-hostile"];
const C_GREEN = ["tw/color/hud/green", "css/kn-friendly"];
const C_AMBER = ["tw/color/hud/amber", "css/kn-amber"];

function styleForVariantState(category, variant, state) {
  const v = variant.toLowerCase();
  const s = state.toLowerCase();
  let fillVars = C_CARD, fillHex = "#14171c";
  let strokeVars = C_BORDER, strokeHex = "#262b33";
  let textVars = C_INK, textHex = "#f1f3f5";
  let accentVars = C_BREEZE, accentHex = "#38bdf8";
  let opacity = 1;

  if (v.includes("primary") || v.includes("confirm")) {
    fillVars = C_PRIMARY; fillHex = "#ff7a17";
    strokeVars = C_PRIMARY; strokeHex = "#ff7a17";
    textVars = C_ON_PRIMARY; textHex = "#0c0d10";
  } else if (v.includes("danger") || v.includes("hostile") || v.includes("critical") || v.includes("alertdialog") || v.includes("expert") || v.includes("error")) {
    fillVars = C_SOFT; fillHex = "#1a1417";
    strokeVars = C_HOSTILE; strokeHex = "#ef4444";
    textVars = C_HOSTILE; textHex = "#ef4444";
    accentVars = C_HOSTILE; accentHex = "#ef4444";
  } else if (v.includes("warning") || v.includes("sunset") || v.includes("elevated") || v.includes("advanced") || v.includes("degraded")) {
    fillVars = C_SOFT; fillHex = "#1b1812";
    strokeVars = C_SUNSET; strokeHex = "#ff7a17";
    textVars = C_SUNSET; textHex = "#ff7a17";
    accentVars = C_SUNSET; accentHex = "#ff7a17";
  } else if (v.includes("success") || v.includes("friendly") || v.includes("connected") || v.includes("complete") || v.includes("victory")) {
    fillVars = C_SOFT; fillHex = "#111a16";
    strokeVars = C_GREEN; strokeHex = "#22c55e";
    textVars = C_GREEN; textHex = "#22c55e";
    accentVars = C_GREEN; accentHex = "#22c55e";
  } else if (v.includes("breeze") || v.includes("info") || v.includes("simulating")) {
    fillVars = C_SOFT; fillHex = "#11181e";
    strokeVars = C_BREEZE; strokeHex = "#38bdf8";
    textVars = C_BREEZE; textHex = "#38bdf8";
    accentVars = C_BREEZE; accentHex = "#38bdf8";
  }

  if (s.includes("hover") || s.includes("focus") || s.includes("active") || s.includes("selected")) {
    strokeVars = C_BREEZE; strokeHex = "#38bdf8";
  }
  if (s.includes("error")) {
    strokeVars = C_HOSTILE; strokeHex = "#ef4444";
  }
  if (s.includes("disabled") || s.includes("dismissed") || s.includes("closed")) {
    opacity = 0.5;
  }
  return { fillVars, fillHex, strokeVars, strokeHex, textVars, textHex, accentVars, accentHex, opacity };
}

function buildComponentVariant(comp, combo) {
  const { variant, state } = combo;
  const st = styleForVariantState(comp.category, variant, state);
  const c = figma.createComponent();
  c.name = "Variant=" + variant + ", State=" + state;
  c.description = "Source: " + comp.source;
  c.layoutMode = "VERTICAL";
  c.primaryAxisSizingMode = "AUTO";
  c.counterAxisSizingMode = "AUTO";
  bindFloat(c, "itemSpacing", ["space/2"], 8);
  bindFloat(c, "paddingTop", ["space/3"], 12);
  bindFloat(c, "paddingBottom", ["space/3"], 12);
  bindFloat(c, "paddingLeft", ["space/3"], 12);
  bindFloat(c, "paddingRight", ["space/3"], 12);
  bindPaint(c, "fills", st.fillVars, st.fillHex, st.opacity);
  bindPaint(c, "strokes", st.strokeVars, st.strokeHex);
  c.strokeWeight = 1;
  bindFloat(c, "cornerRadius", comp.name.includes("Badge") || comp.name === "Button" ? ["radius/full", "tw/borderRadius/pill"] : ["radius/sm", "tw/borderRadius/sm"], 6);

  const n = comp.name;
  if (n === "Button" || n === "PanelCloseButton") {
    c.layoutMode = "HORIZONTAL";
    bindFloat(c, "paddingTop", ["space/2"], 8);
    bindFloat(c, "paddingBottom", ["space/2"], 8);
    bindFloat(c, "paddingLeft", ["space/4"], 16);
    bindFloat(c, "paddingRight", ["space/4"], 16);
    const label = n === "PanelCloseButton" ? "× Close" : (variant === "primary" ? "Start war →" : "Action (" + state + ")");
    c.appendChild(makeText(label, ["text/sm", "tw/fontSize/button-md"], 13, st.textVars, st.textHex, "Medium"));
  } else if (n === "Badge" || n === "StatusBadge" || n === "DifficultyBadge" || n === "DemoDataBadge" || n === "ConnectionStatus") {
    c.layoutMode = "HORIZONTAL";
    bindFloat(c, "paddingTop", ["space/1"], 4);
    bindFloat(c, "paddingBottom", ["space/1"], 4);
    bindFloat(c, "paddingLeft", ["space/2"], 8);
    bindFloat(c, "paddingRight", ["space/2"], 8);
    const dot = figma.createEllipse();
    dot.name = "StatusDot";
    dot.resize(6, 6);
    bindPaint(dot, "fills", st.accentVars, st.accentHex);
    c.appendChild(dot);
    c.appendChild(makeText(n.replace("Badge", "") + ": " + variant.toUpperCase(), ["text/xs", "tw/fontSize/caption-mono-sm"], 11, st.textVars, st.textHex, "Semi Bold"));
  } else if (n === "Input" || n === "FilterSelect") {
    c.counterAxisSizingMode = "FIXED";
    c.resize(260, 40);
    c.appendChild(makeText(n === "Input" ? "COMMAND PROMPT" : "THEATER FILTER", ["text/xs"], 11, C_MUTED, "#8b929e", "Medium"));
    const box = makeAutoFrame("FieldBox", "HORIZONTAL", ["space/2"], 8, ["space/2"], 8);
    box.counterAxisSizingMode = "FIXED";
    box.resize(236, 34);
    bindPaint(box, "fills", C_BG, "#0d0f12");
    bindPaint(box, "strokes", st.strokeVars, st.strokeHex);
    box.strokeWeight = 1;
    bindFloat(box, "cornerRadius", ["radius/sm"], 6);
    box.appendChild(makeText(state === "error" ? "Invalid theater code" : "Indo-Pacific / Errant Missile", ["text/sm"], 13, state === "error" ? C_HOSTILE : C_BODY, "#dadbdf"));
    c.appendChild(box);
  } else if (n === "Eyebrow" || n === "SectionHeader" || n === "Breadcrumbs") {
    c.appendChild(makeText("KSHETRANETRA // " + variant.toUpperCase(), ["text/xs"], 11, st.accentVars, st.accentHex, "Semi Bold"));
    if (n === "SectionHeader") {
      c.appendChild(makeText("Strategic Theater Briefing", ["text/lg"], 16, C_INK, "#f1f3f5", "Semi Bold"));
      c.appendChild(makeText("Turn-based geopolitical crisis adjudication.", ["text/xs"], 11, C_MUTED, "#8b929e"));
    }
  } else if (n === "GlobalSidebar") {
    c.counterAxisSizingMode = "FIXED";
    c.resize(200, 260);
    c.appendChild(makeText("KSHETRANETRA", ["text/sm"], 13, C_SUNSET, "#ff7a17", "Bold"));
    for (const item of ["Play", "My Wars", "War Room", "Codex", "World Map", "Force Browser", "Settings"]) {
      const row = makeAutoFrame("NavItem · " + item, "HORIZONTAL", ["space/2"], 8, ["space/1"], 4);
      if (item === "Play" && state === "active-item") {
        bindPaint(row, "fills", C_SOFT, "#1b222c");
        bindPaint(row, "strokes", C_BREEZE, "#38bdf8");
        row.strokeWeight = 1;
      }
      row.appendChild(makeText("▸ " + item, ["text/xs"], 11, item === "Play" ? C_INK : C_MUTED, "#dadbdf"));
      c.appendChild(row);
    }
  } else if (n === "PoliticalMap" || n === "WargameMapPanel" || n === "EscalationMeter") {
    c.counterAxisSizingMode = "FIXED";
    c.resize(280, 140);
    bindPaint(c, "fills", C_BG, "#0b0d10");
    c.appendChild(makeText(n.toUpperCase() + " [" + variant + "]", ["text/xs"], 11, st.accentVars, st.accentHex, "Semi Bold"));
    const bar = makeAutoFrame("TelemetryStrip", "HORIZONTAL", ["space/2"], 8, ["space/2"], 8);
    bindPaint(bar, "fills", C_SOFT, "#161a20");
    bindFloat(bar, "cornerRadius", ["radius/sm"], 6);
    bar.appendChild(makeText("DEFCON 3 · ESCALATION 6/10 · INDOPACOM", ["text/xs"], 11, C_AMBER, "#f59e0b", "Medium"));
    c.appendChild(bar);
  } else if (n === "DataTable" || n === "TurnLog" || n === "ForceReadout") {
    c.counterAxisSizingMode = "FIXED";
    c.resize(280, 130);
    c.appendChild(makeText(n + " (" + variant + ")", ["text/sm"], 13, C_INK, "#f1f3f5", "Semi Bold"));
    for (const r of ["IND · 4th Fleet Readiness: 92%", "CHN · PLAN Task Force: Tracked", "USA · INDOPACOM Alert: Elevated"]) {
      const row = makeAutoFrame("Row", "HORIZONTAL", ["space/2"], 8, ["space/1"], 4);
      bindPaint(row, "fills", C_SOFT, "#181b20");
      row.appendChild(makeText(r, ["text/xs"], 11, C_BODY, "#dadbdf"));
      c.appendChild(row);
    }
  } else {
    c.counterAxisSizingMode = "FIXED";
    c.resize(260, 96);
    const hdr = makeAutoFrame("Header", "HORIZONTAL", ["space/2"], 8, ["space/1"], 0);
    hdr.appendChild(makeText(n, ["text/sm"], 13, st.textVars, st.textHex, "Semi Bold"));
    hdr.appendChild(makeText("[" + variant + " / " + state + "]", ["text/xs"], 11, C_MUTED, "#8b929e"));
    c.appendChild(hdr);
    c.appendChild(makeText("Synthetic wargame fixture · " + comp.category, ["text/xs"], 11, C_BODY, "#dadbdf", "Regular", 230));
  }
  return c;
}

// ---------- 1. COMPONENTS PAGE ----------
const compPage = getOrReplacePage("Components");
figma.currentPage = compPage;

const compHeader = makeAutoFrame("Header · Components", "VERTICAL", ["space/1"], 4, ["space/4"], 16);
compHeader.x = 40; compHeader.y = 24;
compHeader.appendChild(makeText("KshetraNetra — Component Sets (" + INV_COMPONENTS.length + " components)", ["text/xl"], 20, C_INK, "#f1f3f5", "Bold"));
compHeader.appendChild(makeText("Every component bound to KshetraNetra Colors & Dimensions variables with source citations.", ["text/sm"], 13, C_MUTED, "#8b929e"));
compPage.appendChild(compHeader);

const setByName = {};
let cx = 40, cy = 120, rowH = 0;
for (let i = 0; i < INV_COMPONENTS.length; i++) {
  const comp = INV_COMPONENTS[i];
  const combos = getCombos(comp);
  const variants = combos.map(combo => buildComponentVariant(comp, combo));
  const cset = figma.combineAsVariants(variants, compPage);
  cset.name = comp.name;
  cset.description = "Source: " + comp.source;
  cset.layoutMode = "HORIZONTAL";
  cset.layoutWrap = "WRAP";
  cset.primaryAxisSizingMode = "FIXED";
  cset.counterAxisSizingMode = "AUTO";
  cset.resize(620, 120);
  bindFloat(cset, "itemSpacing", ["space/3"], 12);
  bindFloat(cset, "counterAxisSpacing", ["space/3"], 12);
  for (const p of ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"]) {
    bindFloat(cset, p, ["space/3"], 12);
  }
  cset.x = cx;
  cset.y = cy;
  setByName[comp.name] = { set: cset, variants, comp };
  rowH = Math.max(rowH, cset.height);
  if (i % 2 === 1) {
    cx = 40;
    cy += rowH + 40;
    rowH = 0;
  } else {
    cx += 660;
  }
}

// ---------- 2. STATES PAGE ----------
const statesPage = getOrReplacePage("States");
figma.currentPage = statesPage;

const stHeader = makeAutoFrame("Header · States", "VERTICAL", ["space/1"], 4, ["space/4"], 16);
stHeader.x = 40; stHeader.y = 24;
stHeader.appendChild(makeText("KshetraNetra — Component States Matrix", ["text/xl"], 20, C_INK, "#f1f3f5", "Bold"));
stHeader.appendChild(makeText("One row per component showing every variant & state as a live Component Instance.", ["text/sm"], 13, C_MUTED, "#8b929e"));
statesPage.appendChild(stHeader);

let sy = 120;
let totalStateInstances = 0;
for (const comp of INV_COMPONENTS) {
  const entry = setByName[comp.name];
  const row = makeAutoFrame("Row · " + comp.name, "VERTICAL", ["space/2"], 8, ["space/3"], 12);
  row.x = 40; row.y = sy;
  bindPaint(row, "fills", C_BG, "#0d0f12");
  bindPaint(row, "strokes", C_BORDER, "#262b33");
  row.strokeWeight = 1;
  bindFloat(row, "cornerRadius", ["radius/sm"], 6);
  row.appendChild(makeText(comp.name + " (" + entry.variants.length + " states) — " + comp.source, ["text/sm"], 13, C_INK, "#f1f3f5", "Semi Bold"));

  const strip = makeAutoFrame("Strip · " + comp.name, "HORIZONTAL", ["space/3"], 12, ["space/1"], 4);
  for (const v of entry.variants) {
    strip.appendChild(v.createInstance());
    totalStateInstances++;
  }
  row.appendChild(strip);
  statesPage.appendChild(row);
  sy += row.height + 24;
}

// ---------- 3. SCREENS PAGE (All 149 Screens composed from Instances) ----------
const screensPage = getOrReplacePage("Screens");
figma.currentPage = screensPage;

const scHeader = makeAutoFrame("Header · Screens", "VERTICAL", ["space/1"], 4, ["space/4"], 16);
scHeader.x = 40; scHeader.y = 24;
scHeader.appendChild(makeText("KshetraNetra — Screens (" + INV_SCREENS.length + " screens, Dark Canvas)", ["text/xl"], 20, C_INK, "#f1f3f5", "Bold"));
scHeader.appendChild(makeText("All App Router routes, Wargame phases, and Modals/Palettes composed from live Component Instances.", ["text/sm"], 13, C_MUTED, "#8b929e"));
screensPage.appendChild(scHeader);

function pickCompsForScreen(scr) {
  const cat = scr.category;
  const n = scr.name.toLowerCase();
  if (cat === "Modal & Overlay") {
    if (n.includes("nuclear")) return ["NuclearReleaseGate", "Button", "Badge"];
    if (n.includes("command palette")) return ["CommandPalette", "Input", "Badge"];
    if (n.includes("tutorial")) return ["TutorialOverlay", "Button"];
    return ["Card", "SectionHeader", "Button"];
  }
  if (cat === "Wargame Phase" || n.startsWith("play (")) {
    return ["WargameShell", "EscalationMeter", "DecisionDeck", "ForceReadout", "TurnLog"];
  }
  if (n.includes("world map") || n.includes("active conflicts")) {
    return ["GlobalSidebar", "SectionHeader", "PoliticalMap", "DataTable"];
  }
  if (n.includes("escalation")) {
    return ["GlobalSidebar", "SectionHeader", "EscalationMeter", "Badge", "Card"];
  }
  if (n.includes("force") || n.includes("orbat") || n.includes("inventory")) {
    return ["GlobalSidebar", "SectionHeader", "FilterBar", "ForceReadout", "DataTable"];
  }
  if (n.includes("codex")) {
    return ["GlobalSidebar", "SectionHeader", "Input", "Card", "Badge"];
  }
  if (n.includes("settings")) {
    return ["GlobalSidebar", "SectionHeader", "Input", "Button", "Card"];
  }
  if (n.includes("login") || n.includes("register") || n.includes("auth") || n.includes("onboarding")) {
    return ["SectionHeader", "Input", "Button", "Card"];
  }
  if (n.includes("error") || n.includes("not found")) {
    return ["ErrorBoundary", "EmptyState", "Button"];
  }
  return ["GlobalSidebar", "PageWrapper", "SectionHeader", "DataTable", "Badge"];
}

const screenFrameByName = {};
let sx = 40, sy2 = 120, rowMaxH = 0;
for (let i = 0; i < INV_SCREENS.length; i++) {
  const scr = INV_SCREENS[i];
  const f = makeAutoFrame("Screen / " + scr.name, "VERTICAL", ["space/3"], 12, ["space/4"], 16);
  f.description = "Source: " + scr.source;
  f.x = sx; f.y = sy2;
  f.primaryAxisSizingMode = "AUTO";
  f.counterAxisSizingMode = "FIXED";
  f.resize(360, 220);
  bindPaint(f, "fills", C_BG, "#0d0f12");
  bindPaint(f, "strokes", C_BORDER, "#262b33");
  f.strokeWeight = 1;
  bindFloat(f, "cornerRadius", ["radius/md"], 12);
  try { f.setExplicitVariableModeForCollection(colorCol, darkModeId); } catch {}

  const top = makeAutoFrame("TopBar · " + scr.name, "HORIZONTAL", ["space/2"], 8, ["space/1"], 4);
  top.appendChild(makeText("KN · " + scr.name, ["text/sm"], 13, C_INK, "#f1f3f5", "Semi Bold"));
  f.appendChild(top);
  f.appendChild(makeText("Source: " + scr.source, ["text/xs"], 11, C_MUTED, "#8b929e", "Regular", 320));

  for (const cname of pickCompsForScreen(scr)) {
    const entry = setByName[cname];
    if (entry && entry.variants[0]) {
      f.appendChild(entry.variants[0].createInstance());
    }
  }
  screensPage.appendChild(f);
  screenFrameByName[scr.name] = f;
  rowMaxH = Math.max(rowMaxH, f.height);
  if (i % 4 === 3) {
    sx = 40;
    sy2 += rowMaxH + 40;
    rowMaxH = 0;
  } else {
    sx += 400;
  }
}

// ---------- 4. FLOWS PAGE (12 Flows with Connectors) ----------
const flowsPage = getOrReplacePage("Flows");
await figma.setCurrentPageAsync(flowsPage);

const flHeader = makeAutoFrame("Header · Flows", "VERTICAL", ["space/1"], 4, ["space/4"], 16);
flHeader.x = 40; flHeader.y = 24;
flHeader.appendChild(makeText("KshetraNetra — User Flows (" + INV_FLOWS.length + " journeys)", ["text/xl"], 20, C_INK, "#f1f3f5", "Bold"));
flHeader.appendChild(makeText("Screen steps joined left-to-right with labelled createConnector() edges.", ["text/sm"], 13, C_MUTED, "#8b929e"));
flowsPage.appendChild(flHeader);

let fy = 120;
for (const flow of INV_FLOWS) {
  const title = makeText(flow.name + " (" + flow.source + ")", ["text/lg"], 16, C_INK, "#f1f3f5", "Semi Bold");
  title.x = 40; title.y = fy;
  flowsPage.appendChild(title);

  let fx = 40;
  const stepY = fy + 32;
  const stepNodes = [];
  let maxStepH = 0;

  for (const stName of flow.steps) {
    const srcFrame = screenFrameByName[stName];
    const card = srcFrame ? srcFrame.clone() : makeAutoFrame("Step · " + stName, "VERTICAL");
    card.name = "FlowStep · " + stName;
    card.x = fx;
    card.y = stepY;
    flowsPage.appendChild(card);
    stepNodes.push(card);
    fx += card.width + 120;
    if (card.height > maxStepH) maxStepH = card.height;
  }

  for (let i = 0; i < stepNodes.length - 1; i++) {
    const a = stepNodes[i];
    const b = stepNodes[i + 1];
    const conn = figma.createConnector();
    conn.name = "Edge · " + flow.steps[i] + " to " + flow.steps[i + 1];
    conn.connectorStart = { endpointNodeId: a.id, magnet: "RIGHT" };
    conn.connectorEnd = { endpointNodeId: b.id, magnet: "LEFT" };
    conn.connectorLineType = "ELBOWED";
    conn.connectorEndStrokeCap = "ARROW_EQUILATERAL";
    if (conn.text) {
      try { conn.text.characters = "Navigate"; } catch {}
    }
    flowsPage.appendChild(conn);
  }
  fy = stepY + maxStepH + 72;
}

console.log("Built Components:", Object.keys(setByName).length, "States:", totalStateInstances, "Screens:", INV_SCREENS.length, "Flows:", INV_FLOWS.length);
`;

const finalScript = pluginScript
  .replace('__INV_SCREENS__', JSON.stringify(invScreens))
  .replace('__INV_COMPONENTS__', JSON.stringify(invComponents))
  .replace('__INV_FLOWS__', JSON.stringify(invFlows))
  .replace('__FLOAT_SPECS__', JSON.stringify(floatSpecs));

execFileSync('openpencil', ['eval', figPath, '-w', '--stdin'], {
  input: finalScript,
  stdio: ['pipe', 'inherit', 'inherit'],
  maxBuffer: 50 * 1024 * 1024,
});
