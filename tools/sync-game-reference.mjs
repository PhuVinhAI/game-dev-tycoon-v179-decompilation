/**
 * Copy các file tham chiếu runtime nhỏ và hữu ích từ thư mục game cha vào
 * game-reference/. Thư mục này chỉ để đọc; mod vẫn deploy từ mods-src/ sang
 * ../mods/.
 */
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'fs';
import { dirname, isAbsolute, join, relative, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const gameRoot = resolve(repoRoot, '..');
const referenceRoot = resolve(repoRoot, 'game-reference');

function isSafeChild(parent, child) {
  const rel = relative(parent, child);
  return rel && !rel.startsWith('..') && !isAbsolute(rel);
}

function copyFileFromGame(sourceRelative, destRelative = sourceRelative) {
  const src = resolve(gameRoot, sourceRelative);
  const dest = resolve(referenceRoot, destRelative);
  if (!existsSync(src) || !statSync(src).isFile()) return false;
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  console.log(`[reference:sync] file ${sourceRelative}`);
  return true;
}

function copyDirFromGame(sourceRelative, destRelative = sourceRelative) {
  const src = resolve(gameRoot, sourceRelative);
  const dest = resolve(referenceRoot, destRelative);
  if (!existsSync(src) || !statSync(src).isDirectory()) return false;
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: true });
  console.log(`[reference:sync] dir  ${sourceRelative}`);
  return true;
}

if (!isSafeChild(repoRoot, referenceRoot)) {
  console.error(`[reference:sync] refusing to write outside repo: ${referenceRoot}`);
  process.exit(1);
}

if (existsSync(referenceRoot)) {
  rmSync(referenceRoot, { recursive: true, force: true });
}
mkdirSync(referenceRoot, { recursive: true });

copyFileFromGame('defaultBrowser.html', 'root/defaultBrowser.html');
copyFileFromGame('package.json', 'root/package.json');
copyFileFromGame('readme.txt', 'root/readme.txt');
copyFileFromGame('changelog.txt', 'root/changelog.txt');
copyFileFromGame('mods/_Modding Agreement.rtf', 'mods/_Modding Agreement.rtf');

copyDirFromGame('js');
copyDirFromGame('css');
copyDirFromGame('libs');
copyDirFromGame('licenses');
copyDirFromGame('mods/gdt-modAPI');

writeFileSync(
  join(referenceRoot, 'README.md'),
  `# Tham Chiếu Runtime Game

Thư mục này là bản copy nhỏ từ game gốc để đối chiếu khi viết mod.

Tạo/cập nhật bằng:

\`\`\`powershell
npm run reference:sync
\`\`\`

Nội dung trong đây là tham chiếu upstream: loader, API, CSS, thư viện, license và
metadata cần tra cứu. Không xem thư mục này là docs hướng dẫn chi tiết; cần hiểu
logic thì đọc \`src/\`.
`,
  'utf8',
);

console.log(`[reference:sync] done -> ${referenceRoot}`);
