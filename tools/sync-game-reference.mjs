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

Thư mục này được copy từ Game Dev Tycoon folder cha bằng:

\`\`\`powershell
npm run reference:sync
\`\`\`

Các phần hữu ích:

- \`root/defaultBrowser.html\` - entry runtime và thứ tự script load.
- \`js/\` - GDT bridge và mod loader gốc.
- \`mods/gdt-modAPI/\` - Mod API chính thức để tra cứu.
- \`css/\` - class UI vanilla để style modal/shop.
- \`libs/\` - thư viện có sẵn cho mod thường.
- \`licenses/\` - license của thư viện bundle.

Cố ý không copy:

- binary của game
- core bundle nén
- asset ảnh/audio/font/localization lớn

Lưu ý: các file bên trong \`game-reference/\` là bản copy tham chiếu từ game
gốc hoặc mod/API gốc, nên giữ nguyên nội dung upstream thay vì dịch/sửa.
`,
  'utf8',
);

console.log(`[reference:sync] done -> ${referenceRoot}`);
