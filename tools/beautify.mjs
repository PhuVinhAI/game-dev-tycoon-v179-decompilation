import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import jsBeautify from 'js-beautify';
const beautify = jsBeautify.js;

const __dirname = dirname(fileURLToPath(import.meta.url));
const coreRoot = join(__dirname, '..');
const source = join(coreRoot, 'src', '_monolith', 'codeNw.source.js');
const outDir = join(coreRoot, 'src', '_monolith');
const outFile = join(outDir, 'beautified.js');

const raw = readFileSync(source, 'utf8');
const formatted = beautify(raw, {
  indent_size: 2,
  indent_char: ' ',
  max_preserve_newlines: 2,
  preserve_newlines: true,
  keep_array_indentation: false,
  break_chained_methods: false,
  brace_style: 'collapse,preserve-inline',
  space_before_conditional: true,
  unescape_strings: false,
  jslint_happy: false,
  end_with_newline: true,
  wrap_line_length: 0,
});

mkdirSync(outDir, { recursive: true });
writeFileSync(outFile, formatted, 'utf8');

const lineCount = formatted.split('\n').length;
console.log(`Beautified: ${source}`);
console.log(`       → ${outFile}`);
console.log(`Lines: ${lineCount} (was ~${raw.split('\n').length} minified lines)`);
