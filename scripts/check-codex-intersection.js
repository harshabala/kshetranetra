// Run from the repo root: node scripts/check-codex-intersection.js
const fs = require('fs');

const content = fs.readFileSync('frontend/src/lib/codex-catalog.ts', 'utf-8');
const entriesMatch = content.match(/export const CODEX_ENTRIES: CodexEntry\[\] = \[([\s\S]*?)\];/);

const entriesRaw = entriesMatch[1];
const pathRegex = /path:\s*'([^']+)'/g;
let match;
const entryPaths = [];
while ((match = pathRegex.exec(entriesRaw)) !== null) {
  entryPaths.push(match[1]);
}

const aliasesMatch = content.match(/export const CODEX_ALIASES: Record<string, string> = {([\s\S]*?)};/);
const aliasesRaw = aliasesMatch[1];
const aliasRegex = /'([^']+)':\s*'([^']+)'/g;
let am;
const aliasKeys = [];
while ((am = aliasRegex.exec(aliasesRaw)) !== null) {
  aliasKeys.push(am[1]);
}

const intersection = entryPaths.filter(x => aliasKeys.includes(x));
console.log("Aliases that are also in CODEX_ENTRIES:", intersection);
