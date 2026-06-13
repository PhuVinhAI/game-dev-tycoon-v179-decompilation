# Tools

## Active Tools

| Tool | Use |
|---|---|
| `build.mjs` | Concatenate `build/parts.json` into `game/compressed/codeNw.js`; optionally deploy dev mods. |
| `tools/build-web.mjs` | Build payload web tĩnh không Steam/mod vào `build/web/`. |
| `tools/run-web.mjs` | Build và serve payload web qua HTTP, mặc định `http://127.0.0.1:4179/`. |
| `tools/build-mobile.mjs` | Build WebView payload for Capacitor Android. |
| `tools/build-i18n.mjs` | Build `game/i18n/languages.js` from split language files in `game/i18n/languages/`. |
| `tools/deploy-dev-mods.mjs` | Copy `dev-mods/*` into `game/mods/`. |
| `tools/export-game.mjs` | Export the in-repo `game/` payload to the installed game folder. |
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

Output web nằm trong `build/web/` và không được commit. Bản web tĩnh tắt Steam/Greenworks, tắt mod đọc thư mục, bỏ script desktop-only và ẩn các nút chỉ có ý nghĩa trong runtime desktop.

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
