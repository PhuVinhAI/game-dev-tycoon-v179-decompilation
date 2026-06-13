# Development Workflow

Dự án đang phát triển trực tiếp trên core hiện tại. Mọi thay đổi mới nên đi qua source trong `src/`, có test core phù hợp, rồi build ra runtime desktop hoặc APK khi cần.

## Vòng Lặp Làm Tính Năng

1. Sửa source trong `src/`.
2. Nếu thêm file source mới, thêm path đúng thứ tự vào `build/parts.json`.
3. Nếu thêm asset, đặt vào `game/images`, `game/audio`, `game/animations`, `game/css`, hoặc thư mục payload tương ứng.
4. Nếu sửa hoặc thêm bản dịch, sửa file trong `game/i18n/languages/` rồi chạy `npm run build:i18n`.
5. Nếu đổi hành vi, thêm hoặc cập nhật test theo hợp đồng core/runtime mong muốn.
6. Chạy verify:

```powershell
npm test
node build.mjs --no-deploy
npm run validate-assets
node --check game\compressed\codeNw.js
node tools\check-free-vars.mjs
git diff --check
```

7. Khi cần chạy bằng bản game thật:

```powershell
npm run dev:game
```

`npm run dev:game` tự chuẩn bị NW.js SDK từ package `nw`, mặc định bật remote debugging ở `http://127.0.0.1:9222` và mở DevTools **gắn trong cửa sổ game** (`--auto-open-devtools-for-tabs`). Nếu cần chạy không DevTools, dùng `npm run dev:game -- --no-devtools`; nếu chỉ muốn bật cổng debug (cho `chrome://inspect`) nhưng không tự mở DevTools, dùng `npm run dev:game -- --no-open-devtools`. Trong game: **F12** để mở/đóng DevTools.

8. Khi cần smoke test bản web tĩnh không mod đọc thư mục:

```powershell
npm run web
```

9. Khi cần kiểm tra APK:

```powershell
npm run apk:debug
```

`setup:dev-runtime` chỉ cần dùng khi muốn copy runtime NW.js SDK vào `game/` dưới dạng file local ignored. Nếu chỉ muốn export payload sang thư mục game cha, chạy `npm run export:game`.

## Khi Chạy Bản Web Tĩnh

`npm run web` build payload vào `build/web/` rồi serve qua HTTP tại `http://127.0.0.1:4179/`.

Tuỳ chọn thường dùng:

```powershell
npm run web -- --port 4200
npm run web -- --no-build --port 4179
npm run build:web
```

Bản web tĩnh không dùng runtime NW.js, tắt mod đọc thư mục và ẩn các nút chỉ có ý nghĩa trong desktop như Mods/Exit. Không mở trực tiếp `index.html` bằng file path; phải chạy qua HTTP server để asset và storage hoạt động ổn định.

## Quy Tắc Source

- Build hiện tại vẫn là legacy global bundle theo `build/parts.json`.
- `build/parts.json` là nguồn duy nhất cho thứ tự load.
- `game/i18n/languages.js` là output runtime. Source bản dịch nằm trong `game/i18n/languages/*.js`.
- Không đổi tên global/API public nếu chưa kiểm tra mod/save game.
- Key save game, key localization, DataStore key và string gameplay phải giữ ổn định.
- Thêm tính năng mới vào namespace/thư mục hiện có trước khi tạo global mới.
- Test mới ưu tiên hành vi core/runtime mong muốn.

## Khi Thêm Module Mới

- Content: `src/domain/content/`
- Logic mô phỏng: `src/domain/simulation/`
- Model/save: `src/domain/models/` hoặc `src/persistence/`
- UI: `src/presentation/ui/`
- Visual/canvas: `src/presentation/visuals/`
- Platform/native/WebView: `src/platform/`

## Khi Thêm Ngôn Ngữ Mới

1. Tạo file `game/i18n/languages/<code>.js`.
2. File phải bắt đầu bằng `var Languages = Languages || {};`.
3. Gán pack chính bằng `Languages["<code>"] = { "values": [...] };`.
4. Nếu có credits, thêm các key cùng file: `<code>_moderators`, `<code>_topContributors`, `<code>_qualityAssurance`, `<code>_html`, `<code>_discussionLink`.
5. Thêm `<code>` vào `game/i18n/languages/manifest.json`.
6. Chạy `npm run build:i18n`.

Runtime vẫn load `game/i18n/languages.js` một lần như game hiện tại, nên tách file chỉ ảnh hưởng workflow phát triển.

## Khi Export Desktop

`npm run export:game` copy payload từ `game/` sang thư mục game cha, nhưng không thay runtime binary như `nw.exe`, `TechIndustryTycoon.exe`, DLL NW hoặc temp runtime.

## Khi Build APK

1. `npm run mobile:sync`
2. `cd android`
3. `.\gradlew.bat assembleDebug`

Hoặc dùng lệnh gọn:

```powershell
npm run apk:debug
```

APK debug nằm tại:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Trong APK hiện tại, WebView dùng `AndroidModBridge` để đọc mod ngoài app từ `/sdcard/Tech Industry Tycoon/mods` khi người dùng cấp quyền quản lý tệp.
