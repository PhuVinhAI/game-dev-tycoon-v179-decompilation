# Architecture

## Runtime Stack

| Thành phần | Công nghệ |
|---|---|
| Desktop shell | Installed Game Dev Tycoon NW.js runtime (`nw.exe` / `GameDevTycoon.exe`) |
| Android shell | Capacitor WebView |
| Entry HTML | `game/defaultBrowser.html` |
| Game logic | `game/compressed/codeNw.js`, built from `src/` |
| Mod loader desktop | `game/js/GDT.js`, `game/js/modSupport.js` |
| Rendering | EaselJS / Canvas 2D |
| UI | jQuery 1.7 + jQuery UI 1.8 |
| Audio | SoundJS / PreloadJS |
| Storage | `DataStore`, localStorage/WebView storage, optional Steam Cloud on desktop |

## Load Order

`defaultBrowser.html` loads libraries first, then:

```text
i18n/languages.js
compressed/codeNw.js
js/GDT.js
js/modSupport.js
```

`codeNw.js` is a legacy global script. The game runtime does not consume ESM directly.

`i18n/languages.js` is a generated runtime bundle. Its editable sources are split by language under `game/i18n/languages/`, then rebuilt by `npm run build:i18n` or any normal `npm run build`.

## Source Layout

| Path | Role |
|---|---|
| `src/boot/` | Startup flags, polyfills and splash/startup behavior. |
| `src/core/` | Game manager, state machine, sound, localization, resource helpers. |
| `src/domain/models/` | Save-backed model objects such as company, game, character and notification. |
| `src/domain/simulation/` | Weekly/gameplay simulation systems such as sales, reviews, media and achievements. |
| `src/domain/content/` | Static catalogs: topics, platforms, research, training, decisions. |
| `src/presentation/ui/` | DOM/dialog/menu/sidebar UI. |
| `src/presentation/visuals/` | Canvas/easel visual classes, overlays and sprite sheet data. |
| `src/persistence/` | Save data, converters, migrators and serializers. |
| `src/platform/` | Steam, Greenworks, Windows integration and Android/WebView guards. |
| `src/framework/` | Shared support code. |

`build/parts.json` is the single source of truth for runtime order. Moving a file on disk does not change load order unless this manifest changes.

## Development Contract

Dự án hiện phát triển trực tiếp trên core trong `src/`. Test mới mô tả hành vi core/runtime mong muốn, kèm ràng buộc tương thích save, mod API và public globals.

Khi thay đổi một bề mặt tương thích, cần có migration/default handling và test:

- object property names stored in save files
- serializer output keys
- DataStore keys
- localization strings and content IDs
- public globals used by mods
- runtime API dùng chung giữa desktop và Android WebView

## Game Payload

`game/` contains the web/runtime payload needed for development: HTML, CSS, JS libraries, images, audio, animation assets, i18n, mod API and native Steam extension files.

Ignored runtime data:

- `game/temp/`
- `game/ugc/`
- `game/mods_ws/`
- `game/steamIntegration/userdata/`
- runtime binaries in the installed game folder

Use `npm run export:game` to copy the repo payload back to the installed game folder.

## Android Payload

`tools/build-mobile.mjs` builds the WebView payload into `build/mobile-www/`, disables desktop-only paths for APK, then Capacitor sync copies it into Android assets.

Ignored Android data:

- `build/mobile-www/`
- `android/local.properties`
- `android/.gradle/`
- `android/build/`
- `android/app/build/`
- `android/app/src/main/assets/public/`

## Verification

Default verification:

```powershell
npm run verify
git diff --check
```

APK verification:

```powershell
npm run apk:debug
```

Runtime smoke testing still requires launching the desktop game or installing the APK on a device/emulator.
