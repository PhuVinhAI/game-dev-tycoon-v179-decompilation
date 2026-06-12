# Tools

## Active Tools

| Tool | Use |
|---|---|
| `build.mjs` | Concatenate `build/parts.json` into `game/compressed/codeNw.js`; optionally deploy dev mods. |
| `tools/build-i18n.mjs` | Build `game/i18n/languages.js` from split language files in `game/i18n/languages/`. |
| `tools/deploy-dev-mods.mjs` | Copy `dev-mods/*` into `game/mods/`. |
| `tools/export-game.mjs` | Export the in-repo `game/` payload to the installed game folder. |
| `tools/validate-assets.mjs` | Validate referenced high-res/game-present assets in `game/`. |
| `tools/check-free-vars.mjs` | Detect suspicious free variables after source edits. |
| `tools/diff-strings.mjs` | Compare string literal multiset for a touched file against `HEAD`; dùng khi cần khóa refactor trung tính. |
| `tools/diff-numbers.mjs` | Compare number literal multiset for a touched file against `HEAD`; dùng khi cần khóa refactor trung tính. |
| `tools/diff-structure.mjs` | Compare token structure for behavior-neutral edits; không bắt buộc cho thay đổi Phase 4 có chủ ý. |
| `tools/beautify.mjs` | Regenerate `src/_monolith/beautified.js` from the frozen source snapshot if needed. |

## Ghi Chú Tooling Phase 4

Từ Phase 4, các tool diff/parity là công cụ hồi quy khi cần, không phải cổng bắt buộc cho tính năng mới. Với hành vi mới, ưu tiên test mô tả hợp đồng core/runtime mong muốn rồi chạy `npm run verify`.

## Removed Historical Tools

The original one-shot split/migration scripts were removed after Layer 3 closed because re-running them on the current tree would be misleading or destructive. Git history keeps them available if archaeology is needed.
