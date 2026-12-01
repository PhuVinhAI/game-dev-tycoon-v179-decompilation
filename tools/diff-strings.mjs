// tools/diff-strings.mjs — So sánh TẬP chuỗi ký tự (string literal) của file giữa
// git HEAD và bản đang sửa. Dùng trong Layer 3 để chắc chắn việc đổi tên biến/thêm
// comment không làm lệch bất kỳ chuỗi nào (chuỗi = key localize / key DataStore).
//
// Cách dùng:  node tools/diff-strings.mjs <file1> [file2 ...]
//   In "OK" nếu multiset chuỗi giống hệt; ngược lại liệt kê chuỗi thêm/mất.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Cách dùng: node tools/diff-strings.mjs <file...>');
  process.exit(1);
}

// Lấy mọi string literal trong source (kể cả file fragment: fallback regex thô khi parse lỗi)
const extractStrings = (src) => {
  const bag = new Map();
  const add = (s) => bag.set(s, (bag.get(s) || 0) + 1);
  try {
    const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowReturnOutsideFunction: true });
    walk.fullAncestor(ast, (node, _state, ancestors) => {
      const parent = ancestors.at(-2);
      if (node.type === 'Literal' && typeof node.value === 'string' && parent?.source !== node) {
        add(node.value);
      }
    });
  } catch {
    // fragment không parse được — so khớp thô bằng regex chuỗi JS
    const re = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g;
    for (const m of src.match(re) || []) add(m);
  }
  return bag;
};

let allOk = true;
for (const file of files) {
  let headSrc;
  try {
    headSrc = execFileSync('git', ['show', `HEAD:${file.replaceAll('\\', '/')}`], {
      encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
    });
  } catch {
    console.log(`${file}: (mới — không có trong HEAD, bỏ qua)`);
    continue;
  }
  const current = readFileSync(file, 'utf8');
  const before = extractStrings(headSrc);
  const after = extractStrings(current);
  const problems = [];
  for (const [s, n] of before) {
    const m = after.get(s) || 0;
    if (m < n) problems.push(`  MẤT (${n}→${m}): ${JSON.stringify(s.slice(0, 90))}`);
  }
  for (const [s, m] of after) {
    const n = before.get(s) || 0;
    if (m > n) problems.push(`  THÊM (${n}→${m}): ${JSON.stringify(s.slice(0, 90))}`);
  }
  if (problems.length) {
    allOk = false;
    console.log(`${file}: LỆCH CHUỖI`);
    problems.forEach((p) => console.log(p));
  } else {
    console.log(`${file}: OK (${[...after.values()].reduce((a, b) => a + b, 0)} chuỗi khớp)`);
  }
}
process.exit(allOk ? 0 : 1);
