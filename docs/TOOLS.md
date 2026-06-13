# Công Cụ

## Công Cụ Đang Dùng

| Công cụ | Cách dùng |
|---|---|
| `build.mjs` | Ghép `build/parts.json` thành `game/compressed/codeNw.js`; có thể deploy dev mods. |
| `tools/build-web.mjs` | Build payload web tĩnh không mod đọc thư mục vào `build/web/`. |
| `tools/run-web.mjs` | Build và serve payload web qua HTTP, mặc định `http://127.0.0.1:4179/`. |
| `tools/build-mobile.mjs` | Build payload WebView cho Capacitor Android, kèm bridge input và mod ngoài app. |
| `tools/build-i18n.mjs` | Build `game/i18n/languages.js` từ các file ngôn ngữ tách trong `game/i18n/languages/`. |
| `tools/deploy-dev-mods.mjs` | Copy `dev-mods/*` vào `game/mods/`. |
| `tools/nw-dev-runtime.mjs` | Chuẩn bị đúng NW.js SDK theo manifest runtime. |
| `tools/setup-dev-runtime.mjs` | Copy NW.js SDK vào `game/` dưới dạng file local ignored. |
| `tools/run-dev-game.mjs` | Build và chạy desktop local bằng NW.js SDK. |
| `tools/export-game.mjs` | Export payload `game/` sang thư mục game cha khi cần. |
| `tools/validate-assets.mjs` | Kiểm tra asset high-res/game-present được tham chiếu có trong `game/`. |
| `tools/check-free-vars.mjs` | Phát hiện biến tự do đáng ngờ sau khi sửa source. |
| `tools/diff-strings.mjs` | So sánh tập literal chuỗi của file đã sửa với `HEAD` khi cleanup phải giữ nguyên chuỗi. |
| `tools/diff-numbers.mjs` | So sánh tập literal số của file đã sửa với `HEAD` khi cleanup phải giữ nguyên số. |
| `tools/diff-structure.mjs` | So sánh cấu trúc token cho cleanup không đổi hành vi. |

## Kiểm Tra

Chạy đầy đủ:

```powershell
npm run verify
git diff --check
```

Lệnh `npm run verify` chạy test, build, asset validation, syntax check bundle và free-var check.

## Web

Build và chạy bản web tĩnh:

```powershell
npm run web
```

Mặc định server chạy tại:

```text
http://127.0.0.1:4179/
```

Đổi cổng khi cần:

```powershell
npm run web -- --port 4200
```

Serve lại payload đã build, không build lại:

```powershell
npm run web -- --no-build --port 4179
```

Chỉ build payload web:

```powershell
npm run build:web
```

Kết quả web nằm trong `build/web/` và không được commit. Bản web tĩnh tắt mod đọc thư mục, bỏ script desktop-only và ẩn các nút chỉ có ý nghĩa trong runtime desktop.

## Desktop Local

Chạy desktop bằng NW.js SDK:

```powershell
npm run dev:game
```

`dev:game` tự chuẩn bị NW.js SDK từ package `nw` và mặc định mở DevTools gắn trong cửa sổ game. Dùng `npm run dev:game -- --no-devtools` khi cần smoke test sạch hơn. `npm run setup:dev-runtime` là bước tùy chọn để copy runtime SDK vào `game/` dưới dạng file local ignored.

## Android

Build/sync nhanh:

```powershell
npm run mobile:sync
npm run apk:debug
```

APK debug:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```
