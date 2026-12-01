// So sánh multiset SỐ literal của file working-copy với bản ở git HEAD.
// Dùng để verify refactor đổi tên biến không làm lệch hằng số.
// Cách dùng: node tools/diff-numbers.mjs <file...>
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import * as acorn from "acorn";

function numbersOf(source) {
  const counts = new Map();
  try {
    const tokens = acorn.tokenizer(source, { ecmaVersion: "latest" });
    for (const token of tokens) {
      if (token.type.label === "num") {
        const key = String(token.value);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
  } catch (error) {
    // File fragment (không parse được một mình) → tokenize lỏng bằng regex
    for (const match of source.matchAll(/(?<![\w$.])\d[\w.]*(?:[eE][+-]?\d+)?/g)) {
      const key = String(Number(match[0]));
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return counts;
}

let failed = false;
for (const file of process.argv.slice(2)) {
  const headSource = execSync(`git show HEAD:${file.replace(/\\/g, "/")}`, { maxBuffer: 64 * 1024 * 1024 }).toString();
  const workSource = readFileSync(file, "utf8");
  const headNums = numbersOf(headSource);
  const workNums = numbersOf(workSource);
  const allKeys = new Set([...headNums.keys(), ...workNums.keys()]);
  const diffs = [];
  for (const key of allKeys) {
    const before = headNums.get(key) || 0;
    const after = workNums.get(key) || 0;
    if (before !== after) diffs.push(`  ${key}: HEAD=${before} → now=${after}`);
  }
  if (diffs.length) {
    failed = true;
    console.error(`${file}: LỆCH SỐ LITERAL:`);
    for (const line of diffs) console.error(line);
  } else {
    let total = 0;
    for (const count of workNums.values()) total += count;
    console.log(`${file}: OK (${total} số khớp)`);
  }
}
process.exit(failed ? 1 : 0);
