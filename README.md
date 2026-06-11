# gdt-core — Game Dev Tycoon v1.7.9 decompile workspace

Fork of the game core for gradual decompilation into maintainable modules.

## Quick start

```bash
cd gdt-core
npm install
npm run setup      # beautify + module index
npm run build      # → ../compressed/codeNw.js + deploy dev-mods
```

Each `npm run build` also copies `dev-mods/*` → `../mods/` (for decompile smoke testing).
Skip mod deploy: `node build.mjs --no-deploy`

Launch the game from parent folder: `GameDevTycoon.exe` or `nw.exe`.

### Split build (complete)

`npm run build` concatenates **~120 parts** (core, models, gameplay, UI×35, decision-notifications×9, visuals, persistence, framework) into `../compressed/codeNw.js`.

First-time setup after pulling splits:

```bash
npm run extract-remainder
npm run build
```

Fallback: `npm run build -- --passthrough` copies vanilla monolith.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run build` | Passthrough copy (Phase 0) or esbuild bundle (later) |
| `npm run build:dev` | Dev build with sourcemap (when split modules enabled) |
| `npm run build:prod` | Minified production bundle |
| `npm run beautify` | `src/_monolith/beautified.js` |
| `npm run index` | `docs/MODULE_INDEX.md` |
| `npm run validate-assets` | Check image/audio paths exist |
| `npm run split-phase7` | Re-run taxonomy splits (character, missions, etc.) |
| `npm run split-ui` | Re-split UI monolith from beautified |

## Layout

```
gdt-core/
├── src/
│   ├── _monolith/
│   │   ├── codeNw.source.js   # frozen vanilla snapshot
│   │   └── beautified.js      # generated
│   ├── core/                  # boot, platform, analytics
│   ├── models/                # Company, Game, Character, Genre…
│   ├── gameplay/              # General, Missions, Sales, Research…
│   ├── gameplay/decision-notifications/  # 9 event groups
│   ├── ui/                    # UI split into ~35 IIFE files (38-ui-01 … 38-ui-35)
│   ├── framework/             # FeatureRegistry extension point
│   ├── visuals/               # VisualsManager, animations
│   └── persistence/           # serializers, migrator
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
