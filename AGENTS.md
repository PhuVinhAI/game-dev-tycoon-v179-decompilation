# Quy tắc làm việc trong repo

- Luôn viết tiếng Việt có dấu trong câu trả lời, tài liệu, checklist, comment mới và hướng dẫn sử dụng.
- Không viết tiếng Việt không dấu để né lỗi terminal hoặc lỗi patch. Nếu công cụ hiển thị mojibake, vẫn phải ghi nội dung UTF-8 có dấu vào file.
- Tất cả file text mới phải dùng UTF-8.
- Khi cần sửa tài liệu tiếng Việt, kiểm tra lại bằng `Select-String` hoặc `node` đọc UTF-8 để chắc chắn nội dung lưu đúng dấu.
- Dự án đang phát triển trực tiếp trên core hiện tại. Test mới đặt trong `tests/` và bám hành vi core/runtime mong muốn.
- Game runtime và mod runtime vẫn dùng legacy global script theo thứ tự `build/parts.json`/HTML hiện tại. Code runtime hiện tại là kiểu ES5-style/ES5-ish: `var`, `function`, IIFE và namespace/global rõ ràng; không phải ESM/ES6 module.
- Khi sửa hoặc thêm code chạy trong game (`src/`, `game/js/`, `game/mods/`, `dev-mods/`), không dùng ESM, `import`, `export`, `<script type="module">`, dynamic import hoặc hệ module song song nếu chưa có quyết định riêng.
- Tránh tự ý dùng syntax ES6+ trong game/mod runtime như `let`, `const`, `class`, arrow function, template literal, destructuring, spread/rest, optional chaining hoặc nullish coalescing. Nếu cần dùng API mới, phải xác nhận runtime có polyfill hoặc adapter phù hợp và không làm lệch load order.
- Có thể dùng ES6+/ESM `.mjs` cho tooling Node như build/test/dev scripts, vì phần đó không chạy trong runtime game hay mod.
- Khi thêm logic runtime mới, ưu tiên tách file nhỏ, namespace/global hiện có, adapter rõ ràng và test parity; không đổi bản chất gameplay, save/load, UI logic, mod API hoặc workflow người chơi nếu không được yêu cầu rõ.
