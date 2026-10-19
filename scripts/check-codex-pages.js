// Run from the repo root: node scripts/check-codex-pages.js
const fs = require('fs');

const content = fs.readFileSync('frontend/src/lib/codex-catalog.ts', 'utf-8');
const entriesMatch = content.match(/export const CODEX_ENTRIES: CodexEntry\[\] = \[([\s\S]*?)\];/);

if (!entriesMatch) {
  console.log("Could not parse CODEX_ENTRIES");
  process.exit(1);
}

const entriesRaw = entriesMatch[1];
const pathRegex = /path:\s*'([^']+)'/g;
let match;
const paths = [];
while ((match = pathRegex.exec(entriesRaw)) !== null) {
  paths.push(match[1]);
}

console.log("Total entries in CODEX_ENTRIES:", paths.length);
const missing = [];
paths.forEach(p => {
  const p1 = `frontend/src/app${p}/page.tsx`;
  if (!fs.existsSync(p1)) {
    missing.push(p);
  }
});

console.log("Missing pages:", missing);

const aliasesMatch = content.match(/export const CODEX_ALIASES: Record<string, string> = {([\s\S]*?)};/);
if (aliasesMatch) {
  const aliasesRaw = aliasesMatch[1];
  const aliasRegex = /'([^']+)':\s*'([^']+)'/g;
  let am;
  const aliasKeys = [];
  while ((am = aliasRegex.exec(aliasesRaw)) !== null) {
    aliasKeys.push(am[1]);
  }
  
  const missingAliases = [];
  aliasKeys.forEach(a => {
    const p1 = `frontend/src/app${a}/page.tsx`;
    if (!fs.existsSync(p1)) {
      missingAliases.push(a);
    }
  });
  console.log("Aliases with missing source pages:", missingAliases);
}
