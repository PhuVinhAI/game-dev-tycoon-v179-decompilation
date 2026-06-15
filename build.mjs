/**
 * Pipeline build core readable ra ../compressed/codeNw.js.
 *
 * Chế độ:
 *   concat (mặc định) - nối module readable theo build/parts.json
 *   passthrough - copy nguyên codeNw.source.js
 */
import * as esbuild from 'esbuild';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const outFile = join(root, 'compressed', 'codeNw.js');
const monolithSource = join(__dirname, 'src', '_monolith', 'codeNw.source.js');
const partsFile = join(__dirname, 'build', 'parts.json');

const SPLIT_PARTS = existsSync(partsFile)
  ? JSON.parse(readFileSync(partsFile, 'utf8'))
  : [];

const args = new Set(process.argv.slice(2));
const forcePassthrough = args.has('--passthrough');
const isProd = args.has('--prod');

function concatBuildAvailable() {
  return SPLIT_PARTS.length > 0 && SPLIT_PARTS.every((p) => existsSync(join(__dirname, p)));
}

function buildConcat() {
  mkdirSync(dirname(outFile), { recursive: true });
  const chunks = SPLIT_PARTS.map((p) => readFileSync(join(__dirname, p), 'utf8'));
  const combined = chunks.join('\n');
  writeFileSync(outFile, combined, 'utf8');
  console.log('[concat]');
  SPLIT_PARTS.forEach((p) => console.log(`  + ${p}`));
  console.log(`         -> ${outFile} (${combined.length} bytes)`);
  return combined;
}

async function minifyOutput(source) {
  const result = await esbuild.transform(source, {
    minify: true,
    target: 'chrome58',
    legalComments: 'inline',
  });
  writeFileSync(outFile, result.code, 'utf8');
  console.log(`[minify] -> ${outFile} (${result.code.length} bytes)`);
}

function passthroughCopy() {
  mkdirSync(dirname(outFile), { recursive: true });
  const source = readFileSync(monolithSource, 'utf8');
  writeFileSync(outFile, source, 'utf8');
  console.log(`[passthrough] ${monolithSource}`);
  console.log(`         -> ${outFile} (${source.length} bytes)`);
}

async function main() {
  if (!forcePassthrough && concatBuildAvailable()) {
    const combined = buildConcat();
    if (isProd) {
      await minifyOutput(combined);
    }
  } else {
    if (!forcePassthrough && !concatBuildAvailable()) {
      console.warn('[warn] build/parts.json missing or incomplete - falling back to passthrough.');
    }
    passthroughCopy();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
