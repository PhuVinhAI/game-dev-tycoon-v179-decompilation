# Dev mods (gdt-core)

Mods in this folder are **not** part of the game bundle. They are copied to `../../mods/` on every `npm run build`.

## gdt-quickTest

Smoke-test helper while decompiling. Requires **gdt-modAPI** enabled in-game.

After `npm run build`:

1. Open game → Mods
2. Enable **Game Dev Tycoon Mod API** + **Quick Test (Decompile Dev)**
3. Restart once (first time only)

Skip mod enablement if you only use keyboard debug (`ghg6` in `01-game-flags.js`).
