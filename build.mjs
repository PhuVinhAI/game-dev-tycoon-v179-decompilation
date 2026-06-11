/**
 * Build pipeline — outputs ../compressed/codeNw.js
 *
 * Phase 0: passthrough bundle from monolith source.
 * Later phases: entry via src/99-bootstrap.js with split modules.
 */
import * as esbuild from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const outFile = join(root, 'compressed', 'codeNw.js');
const monolithSource = join(__dirname, 'src', '_monolith', 'codeNw.source.js');
const bootstrapEntry = join(__dirname, 'src', '99-bootstrap.js');

const args = new Set(process.argv.slice(2));
const isDev = args.has('--dev') || (!args.has('--prod') && process.env.NODE_ENV !== 'production');
const isProd = args.has('--prod');

const banner = `/*
 * GDT Core build — Game Dev Tycoon v1.7.9 fork
 * Built: ${new Date().toISOString()}
 * Mode: ${isProd ? 'production' : 'development'}
 */\n`;

async function buildFromBootstrap() {
  mkdirSync(dirname(outFile), { recursive: true });

  const result = await esbuild.build({
    entryPoints: [bootstrapEntry],
    bundle: true,
    outfile: outFile,
    format: 'iife',
    platform: 'browser',
    target: ['chrome58'],
    minify: isProd,
    sourcemap: isDev ? 'external' : false,
    banner: { js: banner },
    logLevel: 'info',
  });

  return result;
}

/** Phase 0 fallback: copy monolith verbatim (byte-identical to source). */
function passthroughCopy() {
  mkdirSync(dirname(outFile), { recursive: true });
  const source = readFileSync(monolithSource, 'utf8');
  writeFileSync(outFile, source, 'utf8');
  console.log(`[passthrough] ${monolithSource}`);
  console.log(`         → ${outFile} (${source.length} bytes)`);
}

async function main() {
  const useBootstrap = /USE_SPLIT_MODULES\s*=\s*true/.test(
    readFileSync(bootstrapEntry, 'utf8')
  );

  if (useBootstrap) {
    await buildFromBootstrap();
    console.log(`[esbuild] ${isProd ? 'minified' : 'dev + sourcemap'} → ${outFile}`);
  } else {
    passthroughCopy();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
