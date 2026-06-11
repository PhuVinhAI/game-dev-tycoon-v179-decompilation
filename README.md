# gdt-core — Game Dev Tycoon v1.7.9 decompile workspace

Fork of the game core for gradual decompilation into maintainable modules.

## Quick start

```bash
cd gdt-core
npm install
npm run setup      # beautify + module index
npm run build      # → ../compressed/codeNw.js
```

Launch the game from parent folder: `GameDevTycoon.exe` or `nw.exe`.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run build` | Passthrough copy (Phase 0) or esbuild bundle (later) |
| `npm run build:dev` | Dev build with sourcemap (when split modules enabled) |
| `npm run build:prod` | Minified production bundle |
| `npm run beautify` | `src/_monolith/beautified.js` |
| `npm run index` | `docs/MODULE_INDEX.md` |
| `npm run validate-assets` | Check image/audio paths exist |

## Layout

```
gdt-core/
├── src/
│   ├── _monolith/
│   │   ├── codeNw.source.js   # frozen vanilla snapshot
│   │   └── beautified.js      # generated
│   ├── core/                  # Phase 2+ splits
│   └── 99-bootstrap.js
├── docs/
├── tools/
├── build.mjs
└── CHECKLIST.md               # manual smoke test
```

## Workflow

1. Split one module from `beautified.js` → `src/core/xxx.js`
2. `npm run build`
3. Run `CHECKLIST.md`
4. Commit (optional)

When split modules are wired, set `USE_SPLIT_MODULES = true` in `99-bootstrap.js`.
