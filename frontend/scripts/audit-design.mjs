#!/usr/bin/env node
/**
 * Design compliance audit — scans frontend/src/ for violations of DESIGN.md.
 * Exit 1 if violations found, 0 if clean.
 *
 * Allowlist: inline style={{}} blocks, test files (__tests__/, *.test.*, *.spec.*)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.join(__dirname, '../src');

/** Legacy HUD / military hex values that must not appear in className strings */
const LEGACY_HEX = [
  '#c9983a', '#0d0f15', '#0d0d0f', '#0d0d0d', '#080a0a', '#08080a', '#080a08',
  '#080a0d', '#080d0d', '#080d0a', '#0a0a08', '#0a0908', '#0a080d', '#08080d',
  '#0f1a0f', '#0a0f15', '#0a0a0f', '#05070a', '#050508', '#0e1220', '#1a1c23',
  '#00ff41', '#ffbf00', '#ff0040', '#ff8800', '#00e5ff', '#b84444', '#f0e6cc',
  '#ddd5c0', '#6a788c', '#e8b84b', '#4a9e7a', '#38435a', '#3a4555', '#9aabb8',
  '#223041', '#4b92db', '#aa66ff', '#0088ff', '#48afff', '#ff4d6d', '#a855f7',
  '#94a3b8', '#004080', '#800000', '#111', '#fff', '#888', '#555',
];

const RULES = [
  {
    id: 'legacy-hex',
    label: 'Legacy hex in className',
    test: (s) => {
      const lower = s.toLowerCase();
      return LEGACY_HEX.some((hex) => lower.includes(hex));
    },
    hint: (s) => LEGACY_HEX.find((hex) => s.toLowerCase().includes(hex)),
  },
  {
    id: 'font-bold',
    label: 'font-bold',
    test: (s) => /\bfont-bold\b/.test(s),
  },
  {
    id: 'font-semibold',
    label: 'font-semibold',
    test: (s) => /\bfont-semibold\b/.test(s),
  },
  {
    id: 'font-black',
    label: 'font-black',
    test: (s) => /\bfont-black\b/.test(s),
  },
  {
    id: 'shadow-class',
    label: 'shadow-* / drop-shadow-* / bare drop-shadow utility',
    test: (s) =>
      /(?<![\w-])(?:hover:|group-hover:)?(?:drop-)?shadow(?:-(?:\[[^\]]+\]|(?:sm|md|lg|xl|2xl|inner|none)))?(?!\w)/.test(s) &&
      !/shadow-intensity/.test(s),
  },
  {
    id: 'scanlines',
    label: 'scanlines class',
    test: (s) => /\bscanlines\b/.test(s),
  },
  {
    id: 'hud-noise',
    label: 'hud-noise class',
    test: (s) => /\bhud-noise\b/.test(s),
  },
  {
    id: 'onboarding-glitch',
    label: 'onboarding-glitch class',
    test: (s) => /\bonboarding-glitch\b/.test(s),
  },
  {
    id: 'bg-black',
    label: 'bg-black / *-black in class',
    test: (s) => /\b(?:bg|from|to|via)-black(?:\/\d+)?\b/.test(s),
  },
  {
    id: 'text-white',
    label: 'text-white in class',
    test: (s) => /\btext-white(?:\/\d+)?\b/.test(s),
  },
  {
    id: 'hud-tokens',
    label: 'text-hud-* / border-hud-* / bg-hud-*',
    test: (s) => /\b(?:text|bg|border(?:-[lrtb])?|ring|fill|stroke|from|to|via)-hud-[\w-]+/.test(s),
  },
  {
    id: 'barlow-font',
    label: 'Barlow font reference',
    test: (s) => /barlow/i.test(s),
  },
  {
    id: 'crimson-font',
    label: 'Crimson font reference in class',
    test: (s) => /crimson/i.test(s) && /font|class/i.test(s),
  },
];

const CSS_RULES = [
  {
    id: 'data-theme-light',
    label: '[data-theme="light"]',
    test: (line) => /\[data-theme=["']light["']\]/i.test(line),
  },
];

function isTestFile(filePath) {
  const base = path.basename(filePath);
  return (
    base.includes('.test.') ||
    base.includes('.spec.') ||
    filePath.includes('/__tests__/') ||
    filePath.includes('\\__tests__\\')
  );
}

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(tsx|ts|css)$/.test(entry.name)) files.push(full);
  }
  return files;
}

/** Strip style={{ ... }} blocks so inline hex/colors are allowlisted */
function stripStyleBlocks(content) {
  return content.replace(/style=\{\{[\s\S]*?\}\}/g, (match) => ' '.repeat(match.length));
}

/** Extract class-like string literals from TSX/TS (className, cn, clsx args) */
function extractClassStrings(content) {
  const stripped = stripStyleBlocks(content);
  const strings = [];

  // className="..." or className='...'
  const dq = /className\s*=\s*"([^"]*)"/g;
  let m;
  while ((m = dq.exec(stripped)) !== null) strings.push({ value: m[1], index: m.index });

  const sq = /className\s*=\s*'([^']*)'/g;
  while ((m = sq.exec(stripped)) !== null) strings.push({ value: m[1], index: m.index });

  // className={`...`} — template without ${}
  const bt = /className\s*=\s*\{`([^`$]*)`\}/g;
  while ((m = bt.exec(stripped)) !== null) strings.push({ value: m[1], index: m.index });

  // className={`static ${expr}`} — capture static prefix/suffix around interpolations
  const btExpr = /className\s*=\s*\{`([^`]*)`\}/g;
  while ((m = btExpr.exec(stripped)) !== null) {
    if (m[1].includes('${')) {
      const parts = m[1].split(/\$\{[^}]+\}/);
      for (const part of parts) {
        if (part.trim()) strings.push({ value: part, index: m.index });
      }
    }
  }

  // className={cn('...', `...`, "...")}
  const cnCall = /className\s*=\s*\{cn\(([\s\S]*?)\)\}/g;
  while ((m = cnCall.exec(stripped)) !== null) {
    const inner = m[1];
    const lit = /['"`]([^'"`$]*)['"`]/g;
    let lm;
    while ((lm = lit.exec(inner)) !== null) {
      if (lm[1].trim()) strings.push({ value: lm[1], index: m.index + lm.index });
    }
  }

  return strings;
}

function lineNumber(content, index) {
  return content.slice(0, index).split('\n').length;
}

function auditFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const rel = path.relative(SRC_DIR, filePath);
  const violations = [];

  if (filePath.endsWith('.css')) {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      for (const rule of CSS_RULES) {
        if (rule.test(lines[i])) {
          violations.push({
            file: rel,
            line: i + 1,
            rule: rule.id,
            label: rule.label,
            snippet: lines[i].trim().slice(0, 120),
          });
        }
      }
    }
    return violations;
  }

  if (isTestFile(filePath)) return violations;

  const classStrings = extractClassStrings(content);
  for (const { value, index } of classStrings) {
    for (const rule of RULES) {
      if (rule.test(value)) {
        violations.push({
          file: rel,
          line: lineNumber(content, index),
          rule: rule.id,
          label: rule.label,
          snippet: value.trim().slice(0, 120),
          hint: rule.hint?.(value),
        });
      }
    }
  }

  return violations;
}

function main() {
  const files = walk(SRC_DIR);
  const all = [];

  for (const file of files) {
    all.push(...auditFile(file));
  }

  if (all.length === 0) {
    console.log('✓ Design audit passed — no violations in frontend/src/');
    process.exit(0);
  }

  const byFile = new Map();
  for (const v of all) {
    if (!byFile.has(v.file)) byFile.set(v.file, []);
    byFile.get(v.file).push(v);
  }

  console.error(`✗ Design audit failed — ${all.length} violation(s) in ${byFile.size} file(s)\n`);

  for (const [file, items] of [...byFile.entries()].sort()) {
    console.error(`  ${file}`);
    for (const v of items) {
      const extra = v.hint ? ` (${v.hint})` : '';
      console.error(`    L${v.line} [${v.rule}] ${v.label}${extra}`);
      console.error(`      ${v.snippet}`);
    }
    console.error('');
  }

  process.exit(1);
}

main();