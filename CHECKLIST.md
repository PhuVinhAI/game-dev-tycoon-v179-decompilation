# Project Checklist

Trạng thái hiện tại: core Game Dev Tycoon v1.7.9 đã decompile, split/refactor xong, có test tự động cho phạm vi Node-safe và build ra legacy global bundle `game/compressed/codeNw.js`.

## Verify Mặc Định

- [ ] `npm run verify` chạy xanh.
- [ ] `git diff --check` không báo whitespace lỗi.
- [ ] Nếu có sửa asset: `npm run validate-assets` vẫn xanh.
- [ ] Nếu có thêm file source: `build/parts.json` đã có file mới đúng thứ tự load.
- [ ] Nếu có sửa bản dịch: `npm run build:i18n` đã sinh lại `game/i18n/languages.js`.
- [ ] Nội dung tiếng Việt mới trong docs/checklist/comment/hướng dẫn phải viết có dấu.

## Smoke Test Runtime Thật

Chỉ cần làm khi muốn kiểm tra trong game thật hoặc trước mốc phát hành nội bộ:

1. `npm run setup:dev-runtime`
2. `npm run dev:game`

Nếu cần đẩy payload sang thư mục game cha thay vì chạy trực tiếp từ repo:

1. `npm run build`
2. `npm run export:game`
3. Mở `GameDevTycoon.exe` hoặc `nw.exe` ở thư mục game cha.

Checklist runtime:

- [ ] Splash screen hiện.
- [ ] Main menu mở được.
- [ ] New game vào được garage level 1.
- [ ] Tạo game nhỏ và cho thời gian chạy vài tuần.
- [ ] Save/load slot hoạt động.
- [ ] Không có error overlay ngay lúc boot.

## Khi Sửa Source

- [ ] Sửa trong `src/`, không sửa trực tiếp `game/compressed/codeNw.js`.
- [ ] Giữ global/API public, key save, key localization và DataStore key ổn định nếu chưa có migration.
- [ ] Với thay đổi hành vi: thêm hoặc cập nhật test trong `tests/`.
- [ ] Với đổi tên/cleanup trung tính: dùng `tools/diff-strings.mjs`, `tools/diff-numbers.mjs` hoặc `tools/diff-structure.mjs` trước khi commit nếu cần khóa parity.
- [ ] Với ngôn ngữ mới: thêm file `game/i18n/languages/<code>.js` và thêm `<code>` vào `game/i18n/languages/manifest.json`.

## Mốc Đã Đóng

| Mốc | Trạng thái |
|---|---|
| Layer 3 refactor/IIFE cleanup | Đã đóng |
| Layer 2 automated parity Node-safe | Đã đóng, `npm test` bao phủ phạm vi tự động hiện có |
| In-repo game payload | Đã có trong `game/` |
| ESM/runtime upgrade | Không hoạt động trong kế hoạch hiện tại |

## Pending Có Chủ Ý

- Runtime NW.js/browser/canvas/audio/native Steam thật chưa được tự động hóa đầy đủ.
- Test runtime thật có thể chạy trực tiếp từ repo qua `npm run dev:game`; export thủ công vẫn dùng `npm run export:game`.
- Runtime binary, userdata, temp, UGC và workshop cache không track trong repo.
