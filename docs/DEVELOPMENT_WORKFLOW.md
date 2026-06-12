# Development Workflow

Trạng thái hiện tại: dự án đã sang **Phase 4**. Core đã split/refactor xong, Layer 2 parity đã đóng cho phạm vi Node-safe, và repo đã chứa payload game trong `game/`. Từ Phase 4, thay đổi mới được triển khai theo core hiện tại; test mới không cần buộc so với monolith.

## Vòng lặp làm tính năng

1. Sửa source trong `src/`.
2. Nếu thêm file source mới, thêm path đúng thứ tự vào `build/parts.json`.
3. Nếu thêm asset, đặt vào `game/images`, `game/audio`, `game/animations`, `game/css`, hoặc thư mục payload tương ứng.
4. Nếu sửa hoặc thêm bản dịch, sửa file trong `game/i18n/languages/` rồi chạy `npm run build:i18n`.
5. Nếu đổi hành vi, thêm hoặc cập nhật test theo hành vi/hợp đồng Phase 4 mong muốn thay vì mặc định so parity với monolith.
6. Chạy verify:

```powershell
npm test
node build.mjs --no-deploy
npm run validate-assets
node --check game\compressed\codeNw.js
node tools\check-free-vars.mjs
```

7. Khi cần chạy bằng bản game thật:

```powershell
npm run setup:dev-runtime
npm run dev:game
```

`setup:dev-runtime` copy runtime NW.js vào `game/` dưới dạng file local ignored. Nếu chỉ muốn export payload sang thư mục game cha, chạy `npm run export:game`.


## Quy tắc source

- Build hiện tại vẫn là legacy global bundle; không cần ESM.
- `build/parts.json` là nguồn duy nhất cho thứ tự load.
- `game/i18n/languages.js` là output runtime. Source bản dịch nằm trong `game/i18n/languages/*.js`.
- Không đổi tên global/API public nếu chưa kiểm tra mod/save game.
- Key save game, key localization, DataStore key và string gameplay phải giữ ổn định.
- Thêm tính năng mới qua namespace/layer hiện có trước khi tạo global mới.
- Test mới ưu tiên hành vi core/runtime mong muốn; chỉ dùng parity với monolith cho refactor trung tính hoặc khi cần điều tra hồi quy lịch sử.

## Khi thêm module mới

- Content: `src/domain/content/`
- Logic mô phỏng: `src/domain/simulation/`
- Model/save: `src/domain/models/` hoặc `src/persistence/`
- UI: `src/presentation/ui/`
- Visual/canvas: `src/presentation/visuals/`
- Platform/native: `src/platform/`

## Khi thêm ngôn ngữ mới

1. Tạo file `game/i18n/languages/<code>.js`.
2. File phải bắt đầu bằng `var Languages = Languages || {};`.
3. Gán pack chính bằng `Languages["<code>"] = { "values": [...] };`.
4. Nếu có credits, thêm các key cùng file: `<code>_moderators`, `<code>_topContributors`, `<code>_qualityAssurance`, `<code>_html`, `<code>_discussionLink`.
5. Thêm `<code>` vào `game/i18n/languages/manifest.json`.
6. Chạy `npm run build:i18n`.

Runtime vẫn load `game/i18n/languages.js` một lần như game gốc, nên tách file chỉ ảnh hưởng workflow phát triển.

## Khi export

`npm run export:game` copy payload từ `game/` sang thư mục game cha, nhưng không thay runtime binary như `nw.exe`, `GameDevTycoon.exe`, DLL NW, temp, ugc hoặc userdata.
