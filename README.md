# gdt-core — Game Dev Tycoon v1.7.9 decompile workspace

Fork of the game core for gradual decompilation into maintainable modules.

## Quick start

```bash
cd gdt-core
npm install
npm run setup      # beautify + module index
npm run build      # → game/compressed/codeNw.js + deploy dev-mods
```

Each `npm run build` also copies `dev-mods/*` → `game/mods/` (for decompile smoke testing).
Skip mod deploy: `node build.mjs --no-deploy`

To update the installed game folder after a build:

```bash
npm run export:game
```

Launch the game from the parent folder with the installed runtime: `GameDevTycoon.exe` or `nw.exe`.

### Split build (complete)

`npm run build` reads **`build/parts.json`** (126 semantic paths) and concatenates into `game/compressed/codeNw.js`.

First-time setup after pulling splits:

```bash
npm run extract-remainder
npm run build
```

Fallback: `npm run build -- --passthrough` copies vanilla monolith.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run build` | Build `src/` into `game/compressed/codeNw.js` and deploy dev mods |
| `npm run build:dev` | Dev build with sourcemap (when split modules enabled) |
| `npm run build:prod` | Minified production bundle |
| `npm run export:game` | Copy `game/` payload back to the installed game folder |
| `npm run beautify` | `src/_monolith/beautified.js` |
| `npm run index` | `docs/MODULE_INDEX.md` |
| `npm run validate-assets` | Check image/audio paths exist |
| `npm run split-phase7` | Re-run taxonomy splits (character, missions, etc.) |
| `npm run split-ui` | Re-split UI monolith from beautified |

## Layout

```
gdt-core/
├── game/                    # in-repo web/game payload for development
│   ├── compressed/codeNw.js  # build output
│   ├── defaultBrowser.html
│   ├── images/, audio/, animations/, css/, libs/, js/, i18n/
│   ├── mods/                # base mod API + deployed dev mods
│   └── steamIntegration/    # native Steam extension files; userdata ignored
├── src/
│   ├── _monolith/
│   │   ├── codeNw.source.js   # frozen vanilla snapshot
│   │   └── beautified.js      # generated
│   ├── bootstrap.js           # reserved future esbuild entry (USE_SPLIT_MODULES)
│   ├── boot/                  # copyright, game-flags, polyfills, splash-startup
│   ├── core/                  # game-manager, state-machine, sound, i18n, logger…
│   ├── platform/              # steam, greenworks, windows
│   ├── framework/             # feature-registry (mod extension point)
│   ├── domain/
│   │   ├── models/            # company, game, character, notification…
│   │   ├── simulation/        # general, sales, media, level-calculator…
│   │   └── content/           # platforms, topics, research/, decisions/
│   ├── presentation/
│   │   ├── ui/                # init, modals +
│   │   │   ├── shell/         # main-menu, new-game-load-save, cloud-save…
│   │   │   ├── develop/       # game-definition, features, pickers, release…
│   │   │   ├── company/       # staff, contracts, marketing, conference…
│   │   │   ├── feedback/      # reviews, status-bar, notifications, panels…
│   │   │   └── widgets/       # custom-alert, flipping-counter, context-menu…
│   │   └── visuals/           # visuals-manager, canvas-manager, overlays +
│   │       └── sprite-sheets/ # animation sprite-sheet data (lowres/hires)
│   └── persistence/           # data-store, save-game-data, migrator, converter +
│       └── serializers/       # topics, platforms, engine, feature…
├── build/parts.json           # concat order (single source of truth)
├── docs/
├── tools/
├── build.mjs
└── CHECKLIST.md               # manual smoke test
```

## Workflow

1. Split one module from `beautified.js` → `src/core/xxx.js`
2. `npm run build`
3. `npm run export:game` if you need to launch the installed runtime.
4. Run `CHECKLIST.md`
5. Commit (optional)

When split modules are wired, set `USE_SPLIT_MODULES = true` in `src/bootstrap.js`.

File placement rule: file name = global it defines (`game-manager.js` → `GameManager`);
folder = layer it belongs to. Moving a file never changes the build — order lives in
`build/parts.json` only (verify with the output hash when doing pure moves: it must stay byte-identical).
