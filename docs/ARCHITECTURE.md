# Architecture

## Runtime Stack

| Layer | Technology |
|---|---|
| Shell | Installed Game Dev Tycoon NW.js runtime (`nw.exe` / `GameDevTycoon.exe`) |
| Entry HTML | `game/defaultBrowser.html`, exported to the installed game folder |
| Game logic | `game/compressed/codeNw.js`, built from `src/` |
| Mod loader | `game/js/GDT.js`, `game/js/modSupport.js` |
| Rendering | EaselJS / Canvas 2D |
| UI | jQuery 1.7 + jQuery UI 1.8 |
| Audio | SoundJS / PreloadJS |
| Storage | `DataStore`, localStorage, optional Steam Cloud |

## Load Order

`defaultBrowser.html` loads libraries first, then:

```text
i18n/languages.js
compressed/codeNw.js
js/GDT.js
js/modSupport.js
```

`codeNw.js` is still a legacy global script. The game runtime does not consume ESM directly.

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
| `src/platform/` | Steam, Greenworks and Windows integration. |
| `src/framework/` | Refactor-only support code such as `FeatureRegistry`. |
| `src/_monolith/` | Frozen/reference monolith snapshots. Do not edit for feature work. |

`build/parts.json` is the single source of truth for runtime order. Moving a file on disk does not change load order unless this manifest changes.

## Hợp Đồng Phát Triển Phase 4

Dự án hiện đã qua Phase 4: core đã tách là nền tảng chính để triển khai thêm. Monolith trong `src/_monolith/` chỉ còn là snapshot tham chiếu lịch sử, dùng khi cần điều tra hoặc khóa refactor trung tính.

Test mới cho tính năng/sửa hành vi nên bám hành vi core/runtime mong muốn, tương thích save, tương thích mod và các global public hiện tại. Không cần tạo parity test với monolith nếu thay đổi đó là hành vi Phase 4 có chủ ý.

## Game Payload

`game/` contains the web/runtime payload needed for development: HTML, CSS, JS libraries, images, audio, animation assets, i18n, mod API and native Steam extension files.

Ignored runtime data:

- `game/temp/`
- `game/ugc/`
- `game/mods_ws/`
- `game/steamIntegration/userdata/`
- runtime binaries in the installed game folder

Use `npm run export:game` to copy the repo payload back to the installed game folder.

## Save Compatibility

Current save version is controlled by `GameManager.VERSION`.

Compatibility-sensitive surfaces:

- object property names stored in save files
- serializer output keys
- DataStore keys
- localization strings and content IDs
- public globals used by mods

Changing any of these needs migration/default handling and tests.

## Verification

Default verification:

```powershell
npm run verify
```

This runs tests, build, asset validation, bundle syntax check and free-var detection.

Runtime smoke testing still requires exporting and launching the installed NW.js game.
