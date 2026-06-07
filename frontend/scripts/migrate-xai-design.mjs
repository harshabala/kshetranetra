#!/usr/bin/env node
/**
 * Bulk migration: replace legacy military-HUD hex/classes with xAI design tokens.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.join(__dirname, '../src');

/** Generate hud-* token replacements (longest match first via sort) */
function hudReplacements() {
  const pairs = [
    ['red', 'hostile'],
    ['cyan', 'accent-twilight'],
    ['green', 'accent-breeze'],
    ['amber', 'accent-sunset'],
  ];
  const prefixes = ['text', 'bg', 'border', 'border-l', 'border-t', 'border-b', 'border-r', 'ring', 'before:bg', 'hover:bg', 'hover:border', 'hover:text', 'focus:border'];
  const opacities = ['', '/90', '/70', '/60', '/50', '/40', '/30', '/20', '/15', '/10', '/5'];
  const out = [];
  for (const [hud, token] of pairs) {
    for (const prefix of prefixes) {
      for (const op of opacities) {
        out.push([`${prefix}-hud-${hud}${op}`, `${prefix}-${token}${op}`]);
      }
    }
  }
  out.push(['bg-hud-bg', 'bg-canvas']);
  return out.sort((a, b) => b[0].length - a[0].length);
}

const REPLACEMENTS = [
  // Backgrounds — legacy hex
  ['bg-[#0d0f15]', 'bg-canvas'],
  ['bg-[#080a10]', 'bg-canvas'],
  ['bg-[#05070A]', 'bg-canvas'],
  ['bg-[#05070a]', 'bg-canvas'],
  ['bg-[#050508]', 'bg-canvas'],
  ['bg-[#0e1220]', 'bg-canvas-card'],
  ['bg-[#0a0f14]', 'bg-canvas'],
  ['bg-[#111]', 'bg-canvas-card'],
  ['bg-[#0A0A0F]', 'bg-canvas'],
  ['bg-[#0a0a0f]', 'bg-canvas'],
  ['bg-[#020808]', 'bg-canvas'],
  ['bg-[#1a1c23]', 'bg-canvas-card'],
  // Text — legacy hex
  ['text-[#f0e6cc]', 'text-ink'],
  ['text-[#ddd5c0]', 'text-body'],
  ['text-[#6a788c]', 'text-body-mid'],
  ['text-[#c9983a]', 'text-accent-sunset'],
  ['text-[#e8b84b]', 'text-accent-sunset-soft'],
  ['text-[#b84444]', 'text-hostile'],
  ['text-[#4a9e7a]', 'text-accent-breeze'],
  ['text-[#38435a]', 'text-body-mid'],
  ['text-[#3a4555]', 'text-body-mid'],
  ['text-[#9aabb8]', 'text-body-mid'],
  ['text-[#00ff41]', 'text-accent-breeze'],
  ['text-[#ffbf00]', 'text-accent-sunset'],
  // Borders — legacy hex
  ['border-[rgba(55,68,100,0.40)]', 'border-hairline'],
  ['border-[rgba(201,152,58,0.18)]', 'border-hairline'],
  ['border-[rgba(201,152,58,0.20)]', 'border-hairline'],
  ['border-[rgba(201,152,58,0.08)]', 'border-hairline'],
  ['border-l-[#c9983a]', 'border-l-ink'],
  ['border-l-[3px] border-l-[#c9983a]', 'border-l-2 border-l-ink'],
  ['border-[#223041]', 'border-hairline'],
  ['border-[#00ff41]', 'border-hairline'],
  ['border-[#00ff41]/30', 'border-hairline'],
  ['border-[#ffbf00]', 'border-hairline'],
  // Font families & weights
  ['font-serif italic', 'font-sans'],
  ['font-serif', 'font-sans'],
  ['font-bold', 'font-normal'],
  ['font-semibold', 'font-normal'],
  ['font-black', 'font-normal'],
  ['font-medium', 'font-normal'],
  // Radius — cards use 8px
  ['rounded-2xl', 'rounded-sm'],
  ['rounded-3xl', 'rounded-sm'],
  ['rounded-[32px]', 'rounded-sm'],
  ['rounded-[28px]', 'rounded-sm'],
  ['rounded-[26px]', 'rounded-sm'],
  ['rounded-[22px]', 'rounded-sm'],
  ['rounded-[20px]', 'rounded-sm'],
  ['rounded-[18px]', 'rounded-sm'],
  ['rounded-[16px]', 'rounded-sm'],
  ['rounded-xl', 'rounded-sm'],
  ['rounded-lg', 'rounded-sm'],
  // Legacy HUD token classes (generated — see hudReplacements())
  // Remaining amber hex variants
  ['border-[#c9983a]/30', 'border-hairline'],
  ['border-[#c9983a]/20', 'border-hairline'],
  ['border-[#c9983a]/40', 'border-white/25'],
  ['border-[#c9983a]/50', 'border-white/25'],
  ['border-[#c9983a]/60', 'border-white/25'],
  ['border-[#c9983a]', 'border-ink'],
  ['border-2 border-[#c9983a]', 'border border-ink'],
  ['bg-[#c9983a]/10', 'bg-canvas-soft'],
  ['bg-[#c9983a]/5', 'bg-canvas-soft'],
  ['bg-[#c9983a]/70', 'bg-accent-sunset/70'],
  ['bg-[#c9983a]', 'bg-primary'],
  ['hover:bg-[#c9983a]/10', 'hover:bg-canvas-soft'],
  ['hover:bg-[#c9983a]/20', 'hover:bg-canvas-soft'],
  ['hover:bg-[#c9983a]', 'hover:bg-ink-hover'],
  ['hover:border-[#c9983a]/50', 'hover:border-white/40'],
  ['hover:border-[#c9983a]/40', 'hover:border-white/40'],
  ['hover:border-[#c9983a]', 'hover:border-ink'],
  ['focus:border-[#c9983a]/50', 'focus:border-white/40'],
  ['bg-[#6a788c]', 'bg-body-mid'],
  ['bg-[#ffbf00]/10', 'bg-canvas-soft'],
  ['border-[#ffbf00]', 'border-hairline'],
  // Semantic tailwind color → design tokens
  ['text-red-400', 'text-hostile'],
  ['text-red-500', 'text-hostile'],
  ['text-orange-400', 'text-accent-sunset'],
  ['text-orange-500', 'text-accent-sunset'],
  ['text-yellow-400', 'text-accent-sunset-soft'],
  ['text-yellow-500', 'text-accent-sunset-soft'],
  ['text-amber-400', 'text-accent-sunset-soft'],
  ['text-amber-500', 'text-accent-sunset'],
  ['text-green-400', 'text-accent-breeze'],
  ['text-green-500', 'text-accent-breeze'],
  ['text-cyan-400', 'text-accent-breeze'],
  ['text-cyan-500', 'text-accent-breeze'],
  ['text-blue-500', 'text-accent-breeze'],
  ['text-rose-500', 'text-hostile'],
  ['bg-red-900/30', 'bg-canvas-soft'],
  ['bg-red-950/20', 'bg-canvas-soft'],
  ['bg-red-950/30', 'bg-canvas-soft'],
  ['bg-orange-900/30', 'bg-canvas-soft'],
  ['bg-yellow-900/30', 'bg-canvas-soft'],
  ['bg-amber-950/20', 'bg-canvas-soft'],
  ['bg-green-950/20', 'bg-canvas-soft'],
  ['bg-green-900/30', 'bg-canvas-soft'],
  ['border-red-800', 'border-hairline'],
  ['border-green-800', 'border-hairline'],
  ['border-amber-800', 'border-hairline'],
  // Text grays → design tokens
  ['text-gray-900', 'text-body-mid'],
  ['text-gray-800', 'text-body-mid'],
  ['text-gray-700', 'text-body-mid'],
  ['text-gray-600', 'text-body-mid'],
  ['text-gray-500', 'text-body-mid'],
  ['text-gray-400', 'text-body'],
  ['text-gray-300', 'text-body'],
  ['text-gray-200', 'text-body'],
  ['text-gray-100', 'text-ink'],
  // Background grays → canvas tokens
  ['bg-gray-900', 'bg-canvas-card'],
  ['bg-gray-800', 'bg-canvas-soft'],
  ['bg-gray-700', 'bg-canvas-mid'],
  ['bg-gray-600', 'bg-canvas-mid'],
  ['bg-gray-500', 'bg-canvas-mid'],
  ['bg-gray-400', 'bg-canvas-mid'],
  ['bg-gray-300', 'bg-canvas-soft'],
  // Border grays → hairline
  ['border-gray-900', 'border-hairline'],
  ['border-gray-800', 'border-hairline'],
  ['border-gray-700', 'border-hairline'],
  ['border-gray-600', 'border-hairline'],
  ['border-gray-500', 'border-hairline'],
  ['border-gray-400', 'border-hairline'],
  ['disabled:border-gray-800', 'disabled:border-hairline'],
  // Semantic tailwind color borders
  ['border-cyan-500/50', 'border-accent-breeze/50'],
  ['border-cyan-500/40', 'border-accent-breeze/40'],
  ['border-cyan-500/30', 'border-hairline'],
  ['border-cyan-500/20', 'border-hairline'],
  ['border-cyan-500', 'border-hairline'],
  ['border-cyan-400', 'border-accent-breeze'],
  ['border-yellow-500/40', 'border-accent-sunset/40'],
  ['border-yellow-500/30', 'border-hairline'],
  ['border-yellow-500', 'border-accent-sunset'],
  ['border-red-500/50', 'border-hostile/50'],
  ['border-red-500/40', 'border-hostile/40'],
  ['border-red-500/30', 'border-hostile/30'],
  ['border-red-500/20', 'border-hostile/20'],
  ['border-red-500', 'border-hostile'],
  ['border-green-500/30', 'border-accent-breeze/30'],
  ['border-green-500', 'border-accent-breeze'],
  ['border-green-900/30', 'border-hairline'],
  ['border-green-900', 'border-hairline'],
  ['border-blue-500/30', 'border-hairline'],
  ['border-blue-500/20', 'border-hairline'],
  ['border-blue-500', 'border-hairline'],
  ['border-emerald-500/40', 'border-hairline'],
  ['border-emerald-500/10', 'border-hairline'],
  ['border-emerald-500', 'border-hairline'],
  ['border-orange-500', 'border-accent-sunset'],
  ['border-amber-500/30', 'border-accent-sunset/30'],
  ['border-amber-500', 'border-accent-sunset'],
  ['focus:border-cyan-500', 'focus:border-accent-breeze'],
  ['hover:border-red-500', 'hover:border-hostile'],
  ['hover:border-slate-600', 'hover:border-hairline'],
  // Semantic tailwind bg fills
  ['bg-red-500/40', 'bg-hostile/40'],
  ['bg-red-500', 'bg-hostile'],
  ['bg-yellow-500/40', 'bg-accent-sunset/40'],
  ['bg-yellow-500', 'bg-accent-sunset'],
  ['bg-orange-500', 'bg-accent-sunset'],
  ['bg-green-500', 'bg-accent-breeze'],
  ['bg-green-900/40', 'bg-canvas-soft'],
  ['bg-cyan-500/20', 'bg-accent-breeze/20'],
  ['bg-cyan-500', 'bg-accent-breeze'],
  ['bg-cyan-900/40', 'bg-canvas-soft'],
  ['bg-cyan-900/30', 'bg-canvas-soft'],
  ['bg-cyan-900', 'bg-canvas-soft'],
  ['bg-blue-950/80', 'bg-canvas-soft/80'],
  ['bg-blue-950/50', 'bg-canvas-soft/50'],
  ['bg-blue-950/30', 'bg-canvas-soft/30'],
  ['bg-blue-950/20', 'bg-canvas-soft/20'],
  ['bg-blue-950', 'bg-canvas-soft'],
  ['bg-blue-900', 'bg-canvas-card'],
  ['text-blue-400', 'text-accent-breeze'],
  ['text-cyan-300', 'text-accent-breeze'],
  ['text-green-800', 'text-accent-breeze'],
  ['text-red-300', 'text-hostile'],
  ['text-zinc-500', 'text-body-mid'],
  ['text-zinc-200', 'text-body'],
  ['border-zinc-800', 'border-hairline'],
  ['border-zinc-700', 'border-hairline'],
  ['border-zinc-600', 'border-hairline'],
  ['border-zinc-500', 'border-hairline'],
  ['hover:border-zinc-600', 'hover:border-hairline'],
  ['hover:border-cyan-600', 'hover:border-accent-breeze'],
  ['hover:text-slate-100', 'hover:text-ink'],
  ['text-slate-600', 'text-body-mid'],
  ['text-slate-500', 'text-body-mid'],
  ['text-slate-400', 'text-body'],
  ['text-slate-300', 'text-body'],
  ['text-white/80', 'text-ink/80'],
  ['text-white/70', 'text-ink/70'],
  ['text-white/50', 'text-body-mid'],
  ['text-white/40', 'text-body-mid'],
  ['text-white/35', 'text-body-mid'],
  ['text-white/30', 'text-body-mid'],
  ['text-white', 'text-ink'],
  // Surfaces
  ['bg-black/60', 'bg-canvas-soft/60'],
  ['bg-black/50', 'bg-canvas-soft/50'],
  ['bg-black/40', 'bg-canvas-soft/40'],
  ['bg-black/30', 'bg-canvas-soft/30'],
  ['bg-black/20', 'bg-canvas-soft/20'],
  ['bg-black', 'bg-canvas'],
  ['bg-slate-900/50', 'bg-canvas-soft'],
  ['bg-slate-900/40', 'bg-canvas-soft'],
  ['bg-slate-900/30', 'bg-canvas-soft'],
  ['bg-slate-900', 'bg-canvas-card'],
  ['bg-zinc-950', 'bg-canvas'],
  ['bg-zinc-900', 'bg-canvas-card'],
  // Card borders
  ['border-white/8', 'border-hairline'],
  ['border-white/5', 'border-hairline'],
  ['border-white/10', 'border-hairline'],
  ['border-slate-800', 'border-hairline'],
  ['border-slate-700', 'border-hairline'],
  ['divide-slate-800/50', 'divide-hairline/50'],
  ['divide-slate-800', 'divide-hairline'],
  // Tracking — caption mono for uppercase mono labels
  ['tracking-widest', 'tracking-caption-mono-sm'],
  ['tracking-[0.3em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.28em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.26em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.24em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.22em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.2em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.18em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.15em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.14em]', 'tracking-caption-mono-sm'],
  // Legacy HUD glow classes
  ['hud-glow-green', ''],
  // Scanlines
  ['scanlines ', ''],
  [' scanlines', ''],
  // Shadows (static known patterns)
  ['shadow-inner', ''],
  ['shadow-sm', ''],
  ['shadow-md', ''],
  ['shadow-lg', ''],
  ['shadow-xl', ''],
  ['shadow-2xl', ''],
  ['hover:shadow-[0_0_15px_rgba(201,152,58,0.1)]', ''],
  ['shadow-[0_0_15px_-5px_rgba(0,229,255,0.3)]', ''],
  ['shadow-[0_0_15px_-5px_rgba(0,255,65,0.3)]', ''],
  ['shadow-hud-red/5', ''],
  // Legacy HUD hex in arbitrary classes
  ['text-[#00ff41]', 'text-accent-breeze'],
  ['bg-[#00ff41]', 'bg-accent-breeze'],
  ['bg-[#00ff41]/30', 'bg-accent-breeze/30'],
  ['bg-[#00ff41]/10', 'bg-accent-breeze/10'],
  ['bg-[#00ff41]/5', 'bg-accent-breeze/5'],
  ['border-[#00ff41]', 'border-hairline'],
  ['border-[#00ff41]/33', 'border-hairline'],
  ['border-[#00ff41]/30', 'border-hairline'],
  ['border-[#00ff41]/20', 'border-hairline'],
  ['border-[#00ff41]/10', 'border-hairline'],
  ['text-[#ffbf00]', 'text-accent-sunset'],
  ['bg-[#ffbf00]', 'bg-accent-sunset'],
  ['bg-[#ffbf00]/5', 'bg-accent-sunset/5'],
  ['bg-[#ffbf00]/10', 'bg-accent-sunset/10'],
  ['border-[#ffbf00]', 'border-hairline'],
  ['text-[#00e5ff]', 'text-accent-breeze'],
  ['bg-[#00e5ff]', 'bg-accent-breeze'],
  ['bg-[#00e5ff]/10', 'bg-accent-breeze/10'],
  ['bg-[#00e5ff]/5', 'bg-accent-breeze/5'],
  ['border-[#00e5ff]', 'border-hairline'],
  ['border-[#00e5ff]/50', 'border-hairline'],
  ['border-[#00e5ff]/30', 'border-hairline'],
  ['border-[#00e5ff]/20', 'border-hairline'],
  ['text-[#ff0040]', 'text-hostile'],
  ['text-[#ff8800]', 'text-accent-sunset'],
  ['bg-[#ff0040]', 'bg-hostile'],
  ['bg-[#ff0040]/70', 'bg-hostile/70'],
  ['bg-[#ff0040]/30', 'bg-hostile/30'],
  ['bg-[#ff0040]/10', 'bg-hostile/10'],
  ['bg-[#ff0040]/5', 'bg-hostile/5'],
  ['border-[#ff0040]', 'border-hostile'],
  ['border-[#ff0040]/40', 'border-hostile/40'],
  ['border-[#ff0040]/30', 'border-hostile/30'],
  ['border-[#ff0040]/20', 'border-hostile/20'],
  ['text-[#4b92db]', 'text-accent-breeze'],
  ['bg-[#4b92db]', 'bg-accent-breeze'],
  ['bg-[#4b92db]/10', 'bg-accent-breeze/10'],
  ['border-[#4b92db]', 'border-hairline'],
  ['border-[#4b92db]/30', 'border-hairline'],
  ['border-[#4b92db]/20', 'border-hairline'],
  ['bg-[#0a0a0a]', 'bg-canvas'],
  ['bg-[#0a0f12]', 'bg-canvas'],
  ['bg-[#060610]', 'bg-canvas'],
  ['bg-[#080a0d]/80', 'bg-canvas/80'],
  ['bg-[#04060d]/95', 'bg-canvas/95'],
  ['bg-[#1a1a1a]', 'bg-canvas-card'],
  ['hover:bg-[#151515]', 'hover:bg-canvas-soft'],
  ['hover:bg-white/5', 'hover:bg-canvas-soft'],
  ['tracking-[0.5em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.4em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.35em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.25em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.20em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.16em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.12em]', 'tracking-caption-mono-sm'],
  ['tracking-[0.1em]', 'tracking-caption-mono-sm'],
  // Remaining arbitrary hex in classNames
  ['text-[#001a33]', 'text-body-mid'],
  ['bg-[#001a33]', 'bg-canvas-card'],
  ['bg-[#001a33]/40', 'bg-canvas-card/40'],
  ['bg-[#000d1a]', 'bg-canvas'],
  ['text-[#aa66ff]', 'text-accent-dusk'],
  ['bg-[#aa66ff]', 'bg-accent-dusk'],
  ['bg-[#aa66ff]/10', 'bg-accent-dusk/10'],
  ['border-[#aa66ff]', 'border-hairline'],
  ['border-[#aa66ff]/30', 'border-hairline'],
  ['text-[#0088ff]', 'text-accent-breeze'],
  ['bg-[#0088ff]', 'bg-accent-breeze'],
  ['bg-[#161616]', 'bg-canvas-card'],
  ['bg-[#050505]', 'bg-canvas'],
  ['text-[#48afff]', 'text-accent-breeze'],
  ['bg-[#48afff]', 'bg-accent-breeze'],
  ['text-[#ff4d6d]', 'text-hostile'],
  ['bg-[#ff4d6d]', 'bg-hostile'],
  ['bg-[#4ade80]', 'bg-accent-breeze'],
  ['bg-[#60a5fa]', 'bg-accent-breeze'],
  ['text-[#555]', 'text-body-mid'],
  ['text-[#888]', 'text-body-mid'],
  ['text-[#fff]', 'text-ink'],
  ['hover:text-[#fff]', 'hover:text-ink'],
  ['bg-[#fff]/30', 'bg-ink/30'],
  ['bg-[#0a0f18]', 'bg-canvas-card'],
  ['bg-[#7c3aed]/10', 'bg-accent-dusk/10'],
  ['text-[#7c3aed]', 'text-accent-dusk'],
  ['border-[#7c3aed]', 'border-hairline'],
  ['border-[#7c3aed]/30', 'border-hairline'],
  ['bg-[#b08d57]/10', 'bg-canvas-soft'],
  ['border-[#b08d57]', 'border-hairline'],
  ['text-[#b08d57]', 'text-accent-sunset-soft'],
  ['border-l-red-500', 'border-l-hostile'],
];

// HUD + base replacements merged; hud entries sorted longest-first
const ALL_REPLACEMENTS = [...REPLACEMENTS, ...hudReplacements()].sort((a, b) => b[0].length - a[0].length);

// Tailwind shadow utilities only — never match shadow-intensity (model-viewer attr)
const SHADOW_CLASS_RE = /(?<![\w-])(?:hover:|group-hover:)?(?:drop-)?shadow-(?:\[[^\]]+\]|(?:sm|md|lg|xl|2xl|inner|none))(?!\w)/g;

/** Strip shadow utilities from quoted class strings without touching shadow-intensity etc. */
function stripShadowsFromQuotedStrings(content) {
  return content.replace(/"([^"\\]*(?:\\.[^"\\]*)*)"/g, (match, inner) => {
    if (!inner.includes('shadow-') && !inner.includes('drop-shadow-')) return match;
    const cleaned = inner.replace(SHADOW_CLASS_RE, '').replace(/\s{2,}/g, ' ').trim();
    return `"${cleaned}"`;
  });
}

/** Regex passes applied after simple replacements */
const REGEX_PASSES = [
  [stripShadowsFromQuotedStrings, null],
  // rounded-full on interactive elements → rounded-pill
  [/(<(?:button|a)\b[^>]*?\b)rounded-full\b/g, '$1rounded-pill'],
  // Collapse duplicate/extra whitespace in class strings
  [/className="([^"]*)"/g, (match, classes) => {
    const cleaned = classes.replace(/\s{2,}/g, ' ').trim();
    return `className="${cleaned}"`;
  }],
  [/className=\{`([^`]*)`\}/g, (match, classes) => {
    const cleaned = classes.replace(/\s{2,}/g, ' ').trim();
    return `className={\`${cleaned}\`}`;
  }],
];

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== '__tests__') walk(full, files);
    else if (/\.(tsx|ts|css)$/.test(entry.name) && entry.name !== 'globals.css') files.push(full);
  }
  return files;
}

function migrate(content) {
  for (const [from, to] of ALL_REPLACEMENTS) {
    content = content.split(from).join(to);
  }
  for (const [pattern, replacement] of REGEX_PASSES) {
    if (replacement === null) {
      content = pattern(content);
    } else {
      content = content.replace(pattern, replacement);
    }
  }
  return content;
}

const files = walk(SRC_DIR);
let changed = 0;

for (const file of files) {
  const original = fs.readFileSync(file, 'utf8');
  const content = migrate(original);

  if (content !== original) {
    fs.writeFileSync(file, content);
    changed++;
  }
}

console.log(`Migrated ${changed} files in ${SRC_DIR}`);