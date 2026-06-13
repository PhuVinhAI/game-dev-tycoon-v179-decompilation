# Tools

## Active Tools

| Tool | Use |
|---|---|
| `build.mjs` | Concatenate `build/parts.json` into `game/compressed/codeNw.js`; optionally deploy dev mods. |
| `tools/build-web.mjs` | Build payload web tĩnh không mod đọc thư mục vào `build/web/`. |
| `tools/run-web.mjs` | Build và serve payload web qua HTTP, mặc định `http://127.0.0.1:4179/`. |
| `tools/build-mobile.mjs` | Build WebView payload for Capacitor Android. |
| `tools/build-i18n.mjs` | Build `game/i18n/languages.js` from split language files in `game/i18n/languages/`. |
| `tools/deploy-dev-mods.mjs` | Copy `dev-mods/*` into `game/mods/`. |
| `tools/nw-dev-runtime.mjs` | Chuẩn bị đúng NW.js SDK theo manifest runtime. |
| `tools/setup-dev-runtime.mjs` | Copy NW.js SDK vào `game/` dưới dạng file local ignored. |
| `tools/run-dev-game.mjs` | Build và chạy desktop local bằng NW.js SDK. |
| `tools/export-game.mjs` | Export payload `game/` sang thư mục game cha khi cần. |
| `tools/validate-assets.mjs` | Validate referenced high-res/game-present assets in `game/`. |
| `tools/check-free-vars.mjs` | Detect suspicious free variables after source edits. |
| `tools/diff-strings.mjs` | Compare string literal multiset for a touched file against `HEAD` when cleanup must preserve strings. |
| `tools/diff-numbers.mjs` | Compare number literal multiset for a touched file against `HEAD` when cleanup must preserve numbers. |
| `tools/diff-structure.mjs` | Compare token structure for behavior-neutral cleanup. |

## Verify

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

Output web nằm trong `build/web/` và không được commit. Bản web tĩnh tắt mod đọc thư mục, bỏ script desktop-only và ẩn các nút chỉ có ý nghĩa trong runtime desktop.

## Desktop Local

Chạy desktop bằng NW.js SDK:

```powershell
npm run setup:dev-runtime
npm run dev:game
```

`dev:game` mặc định mở DevTools gắn trong cửa sổ game. Dùng `npm run dev:game -- --no-devtools` khi cần smoke test sạch hơn.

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
