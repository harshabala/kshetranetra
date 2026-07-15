#!/usr/bin/env node
/**
 * Next.js 15 requires themeColor to be exported from `viewport`, not `metadata`.
 * Keep this lightweight source check independent of the application runtime.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.join(__dirname, '../src/app');
const metadataExport = /export\s+const\s+metadata\b[^=]*=/g;

function walk(directory, files = []) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath, files);
    else if (/\.(?:ts|tsx)$/.test(entry.name)) files.push(fullPath);
  }
  return files;
}

function findObjectEnd(source, startIndex) {
  const objectStart = source.indexOf('{', startIndex);
  if (objectStart === -1) return -1;

  let depth = 0;
  for (let index = objectStart; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    if (source[index] === '}' && --depth === 0) return index + 1;
  }
  return -1;
}

const violations = [];
for (const filePath of walk(APP_DIR)) {
  const source = fs.readFileSync(filePath, 'utf8');
  for (const match of source.matchAll(metadataExport)) {
    const endIndex = findObjectEnd(source, match.index + match[0].length);
    const metadataObject = source.slice(match.index, endIndex);
    if (/\bthemeColor\s*:/.test(metadataObject)) {
      violations.push(path.relative(process.cwd(), filePath));
    }
  }
}

if (violations.length > 0) {
  console.error('themeColor must be exported from `viewport` in Next.js 15:');
  for (const filePath of violations) console.error(`- ${filePath}`);
  process.exit(1);
}

console.log('No themeColor declarations remain in Metadata exports.');
