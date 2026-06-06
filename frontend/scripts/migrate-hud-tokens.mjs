#!/usr/bin/env node
/**
 * One-shot migration: replace raw HUD hex values in frontend/src/app with token classes.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.join(__dirname, '../src/app');

const HEX_MAP = {
  '#00ff41': 'hud-green',
  '#ffbf00': 'hud-amber',
  '#ff0040': 'hud-red',
  '#00e5ff': 'hud-cyan',
  '#0a0a0a': 'hud-bg',
};

const PREFIXES = ['text', 'bg', 'border', 'border-l', 'border-r', 'border-t', 'border-b', 'ring', 'fill', 'stroke', 'from', 'to', 'via', 'outline', 'decoration', 'divide'];

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.name.endsWith('.tsx')) files.push(full);
  }
  return files;
}

function replaceTailwindArbitrary(content) {
  let out = content;
  for (const [hex, token] of Object.entries(HEX_MAP)) {
    const lower = hex.toLowerCase();
    const upper = hex.toUpperCase();
    for (const h of [lower, upper]) {
      // class utilities with optional opacity: text-[#00ff41]/30
      const utilityRe = new RegExp(
        `((?:${PREFIXES.join('|')})|hover:(?:${PREFIXES.join('|')})|group-hover:(?:${PREFIXES.join('|')})|focus:(?:${PREFIXES.join('|')}))-\\[${h.replace('#', '\\#')}\\](?:/(\\d+))?`,
        'gi',
      );
      out = out.replace(utilityRe, (_, prefix, opacity) =>
        opacity ? `${prefix}-${token}/${opacity}` : `${prefix}-${token}`,
      );

      // standalone arbitrary without known prefix: border-[#00ff41]/30 in compound
      const bareRe = new RegExp(`\\[${h.replace('#', '\\#')}\\](?:/(\\d+))?`, 'gi');
      out = out.replace(bareRe, (match, opacity, offset, whole) => {
        const before = whole.slice(Math.max(0, offset - 30), offset);
        if (/hover:|group-hover:|focus:|md:|lg:|xl:|sm:/.test(before) && !/(text|bg|border|ring)-/.test(before.slice(-12))) {
          return match;
        }
        return opacity ? `${token}/${opacity}` : token;
      });
    }
  }
  return out;
}

function replaceJsHex(content) {
  let out = content;
  let usesHud = /\bHUD\./.test(content);

  for (const [hex, key] of Object.entries(HEX_MAP)) {
    const prop = { '#00ff41': 'green', '#ffbf00': 'amber', '#ff0040': 'red', '#00e5ff': 'cyan', '#0a0a0a': 'bg' }[hex];
    const patterns = [
      new RegExp(`'${hex}'`, 'gi'),
      new RegExp(`"${hex}"`, 'gi'),
    ];
    for (const re of patterns) {
      if (re.test(out)) {
        out = out.replace(re, `HUD.${prop}`);
        usesHud = true;
      }
    }
  }

  if (usesHud && !content.includes("from '@/lib/design-tokens'") && !content.includes('from "@/lib/design-tokens"')) {
    const useClient = out.startsWith("'use client'") || out.startsWith('"use client"');
    const insertAt = useClient ? out.indexOf('\n') + 1 : 0;
    out = out.slice(0, insertAt) + "\nimport { HUD } from '@/lib/design-tokens';\n" + out.slice(insertAt);
  }

  return out;
}

const files = walk(APP_DIR);
let changed = 0;

for (const file of files) {
  const original = fs.readFileSync(file, 'utf8');
  let next = replaceTailwindArbitrary(original);
  next = replaceJsHex(next);
  if (next !== original) {
    fs.writeFileSync(file, next);
    changed++;
  }
}

console.log(`Migrated ${changed} files in ${APP_DIR}`);