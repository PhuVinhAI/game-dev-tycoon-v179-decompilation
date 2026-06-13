# Project Checklist

Checklist mặc định cho mọi thay đổi đang phát triển trực tiếp trên core hiện tại.

## Verify Mặc Định

- [ ] `npm run verify` chạy xanh.
- [ ] `git diff --check` không báo whitespace lỗi.
- [ ] Nếu có sửa asset: `npm run validate-assets` vẫn xanh.
- [ ] Nếu có thêm file source: `build/parts.json` đã có file mới đúng thứ tự load.
- [ ] Nếu có sửa bản dịch: `npm run build:i18n` đã sinh lại `game/i18n/languages.js`.
- [ ] Nếu có đổi hành vi: thêm hoặc cập nhật test trong `tests/` theo hợp đồng core/runtime mong muốn.
- [ ] Với thay đổi runtime NW/local-only: không đổi bản chất gameplay, save/load, UI logic hoặc workflow người chơi nếu không có quyết định riêng.
- [ ] Nội dung tiếng Việt mới trong docs/checklist/comment/hướng dẫn phải viết có dấu.

## Kiểm Tra Nhanh Runtime Desktop

Chỉ cần làm khi muốn kiểm tra trong game thật hoặc trước mốc phát hành nội bộ:

1. `npm run dev:game`

`dev:game` tự chuẩn bị NW.js SDK từ package `nw`, mặc định bật remote debugging qua `http://127.0.0.1:9222` và mở DevTools gắn trong cửa sổ game. Nếu muốn smoke test không DevTools, chạy `npm run dev:game -- --no-devtools`. Chỉ chạy `npm run setup:dev-runtime` khi cần copy runtime SDK vào `game/` dưới dạng file local ignored.

Nếu cần export payload sang thư mục game cha để kiểm tra riêng:

1. `npm run build`
2. `npm run export:game`
3. Chạy runtime ở thư mục game cha.

Checklist runtime:

- [ ] Splash screen hiện.
- [ ] Main menu mở được.
- [ ] New game vào được garage level 1.
- [ ] Tạo game nhỏ và cho thời gian chạy vài tuần.
- [ ] Save/load slot hoạt động.
- [ ] Không có error overlay ngay lúc boot.

## Kiểm Tra Nhanh APK

1. `npm run apk:debug`
2. Cài `android/app/build/outputs/apk/debug/app-debug.apk` lên thiết bị/emulator.
3. Mở app ở landscape.

Checklist APK:

- [ ] Splash screen hiện.
- [ ] Chạm để vào game hoặc continue.
- [ ] New game vào được garage level 1.
- [ ] Tạo game nhỏ và cho thời gian chạy vài tuần.
- [ ] Save/load hoạt động trong WebView.
- [ ] Main menu không hiện luồng chỉ dành cho desktop khi chạy APK.
- [ ] Không có lỗi do `require`, `nw.gui`, `fs`, `path`, `process` hoặc WinRT.

## Khi Sửa Source

- [ ] Sửa trong `src/`, không sửa trực tiếp `game/compressed/codeNw.js`.
- [ ] Build lại bundle bằng `node build.mjs --no-deploy` hoặc script npm phù hợp.
- [ ] Giữ global/API public, key save, key localization và DataStore key ổn định nếu chưa có migration.
- [ ] Với ngôn ngữ mới: thêm file `game/i18n/languages/<code>.js` và thêm `<code>` vào `game/i18n/languages/manifest.json`.
- [ ] Với Android: chạy `npm run mobile:sync` trước khi build APK.

## Pending Có Chủ Ý

- Runtime NW.js/browser/canvas/audio thật chưa được tự động hóa đầy đủ.
- APK dùng `AndroidModBridge` để đọc mod ngoài app từ `/sdcard/Tech Industry Tycoon/mods`; khi test mod cần kiểm tra quyền quản lý tệp.
- Runtime binary và temp runtime không track trong repo.
