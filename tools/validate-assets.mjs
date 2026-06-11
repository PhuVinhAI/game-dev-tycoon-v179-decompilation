import { existsSync, readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const gameRoot = resolve(__dirname, '..', '..');

const paths = new Set();
const source = readFileSync(
  join(__dirname, '..', 'src', '_monolith', 'codeNw.source.js'),
  'utf8'
);

const re = /["'](\.\/(?:images|audio|animations|fonts|css)[^"']+)["']/g;
let m;
while ((m = re.exec(source)) !== null) {
  paths.add(m[1].replace(/\\/g, '/'));
}

const missing = [];
const found = [];

for (const p of [...paths].sort()) {
  const full = join(gameRoot, p.replace(/^\.\//, ''));
  if (existsSync(full)) {
    found.push(p);
  } else {
    missing.push(p);
  }
}

console.log(`Asset paths referenced in monolith: ${paths.size}`);
console.log(`Found on disk: ${found.length}`);
console.log(`Missing: ${missing.length}`);

if (missing.length > 0 && missing.length <= 30) {
  console.log('\nMissing paths:');
  missing.forEach((p) => console.log(`  - ${p}`));
} else if (missing.length > 30) {
  console.log('\nFirst 20 missing:');
  missing.slice(0, 20).forEach((p) => console.log(`  - ${p}`));
}

process.exit(missing.length > 0 ? 1 : 0);
