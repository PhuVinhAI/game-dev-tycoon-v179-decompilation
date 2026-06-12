# Dev mods (gdt-core)

Mods in this folder are **not** part of the game bundle. They are copied to `game/mods/` on every `npm run build`.

## gdt-quickTest

Công cụ hỗ trợ smoke test cho Phase 4 triển khai core. Cần bật **gdt-modAPI** trong game.

After `npm run build`:

1. Open game → Mods
2. Enable **Game Dev Tycoon Mod API** + **Quick Test (Decompile Dev)**
3. Restart once (first time only)

Skip mod enablement if you only use keyboard debug (`ghg6` in `src/boot/game-flags.js`).
