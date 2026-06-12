# Tools

## Active Tools

| Tool | Use |
|---|---|
| `build.mjs` | Concatenate `build/parts.json` into `game/compressed/codeNw.js`; optionally deploy dev mods. |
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
