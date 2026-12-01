// So sánh CẤU TRÚC token của file working-copy với bản ở git HEAD:
// - tên biến cục bộ → chuẩn hoá thành "ID" (cho phép đổi tên biến)
// - tên thuộc tính sau dấu chấm, keyword, toán tử, literal → phải khớp THEO THỨ TỰ
// Phát hiện: gõ nhầm tên method/property, thiếu/thừa câu lệnh, đổi toán tử.
// Cách dùng: node tools/diff-structure.mjs <file...>
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import * as acorn from "acorn";

function tokenSignature(source) {
  const out = [];
  let prevLabel = "";
  for (const token of acorn.tokenizer(source, { ecmaVersion: "latest" })) {
    const label = token.type.label;
    if (label === "name") {
      // Sau "." hoặc "?." là property access → giữ nguyên tên; còn lại là biến → ID
      out.push(prevLabel === "." || prevLabel === "?." ? "." + token.value : "ID");
    } else if (label === "num" || label === "string") {
      out.push(label + ":" + String(token.value));
    } else if (label === "regexp") {
      out.push("regexp:" + String(token.value && token.value.value));
    } else {
      // keyword / punctuator / template...
      out.push(token.value === undefined ? label : String(token.value));
    }
    prevLabel = label;
  }
  return out;
}

let failed = false;
for (const file of process.argv.slice(2)) {
  const headSource = execSync(`git show HEAD:${file.replace(/\\/g, "/")}`, { maxBuffer: 64 * 1024 * 1024 }).toString();
  const workSource = readFileSync(file, "utf8");
  let headSig, workSig;
  try {
    headSig = tokenSignature(headSource);
    workSig = tokenSignature(workSource);
  } catch (error) {
    console.error(`${file}: KHÔNG TOKENIZE ĐƯỢC (fragment?): ${error.message}`);
    failed = true;
    continue;
  }
  let firstDiff = -1;
  const max = Math.max(headSig.length, workSig.length);
  for (let i = 0; i < max; i++) {
    if (headSig[i] !== workSig[i]) { firstDiff = i; break }
  }
  if (firstDiff === -1) {
    console.log(`${file}: OK (${workSig.length} token khớp cấu trúc)`);
  } else {
    failed = true;
    const ctx = (sig) => sig.slice(Math.max(0, firstDiff - 8), firstDiff + 8).join(" ");
    console.error(`${file}: LỆCH CẤU TRÚC tại token #${firstDiff}:`);
    console.error(`  HEAD: ... ${ctx(headSig)} ...`);
    console.error(`  now : ... ${ctx(workSig)} ...`);
  }
}
process.exit(failed ? 1 : 0);
