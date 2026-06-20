const fs = require('fs');
const content = fs.readFileSync('frontend/src/lib/codex-catalog.ts', 'utf-8');
const aliasesMatch = content.match(/export const CODEX_ALIASES: Record<string, string> = {([\s\S]*?)};/);
const aliasesRaw = aliasesMatch[1];
const aliasRegex = /'([^']+)':\s*'([^']+)'/g;
let am;
const aliasKeys = [];
while ((am = aliasRegex.exec(aliasesRaw)) !== null) {
  aliasKeys.push(am[1]);
}

aliasKeys.forEach(a => {
  const p = `frontend/src/app${a}`;
  if (fs.existsSync(p)) {
    console.log("Removing", p);
    fs.rmSync(p, { recursive: true, force: true });
  }
});
