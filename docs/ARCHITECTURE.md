# Architecture — Game Dev Tycoon v1.7.9 (fork)

> Living document. Expand each section as modules are split from the monolith.

## Runtime stack

| Layer | Technology |
|-------|------------|
| Shell | NW.js (`nw.exe`) |
| Entry HTML | `defaultBrowser.html` |
| Game logic | `compressed/codeNw.js` ← **build output of gdt-core** |
| Mod loader | `js/GDT.js`, `js/modSupport.js` (unchanged) |
| Rendering | EaselJS (Canvas 2D) |
| UI | jQuery 1.7 + jQuery UI 1.8 |
| Audio | SoundJS / PreloadJS |
| Storage | `DataStore` + localStorage + optional Steam Cloud |

## Load order (HTML)

```
libs (jquery, easeljs, gsap, ...)
→ i18n/languages.js
→ compressed/codeNw.js    ← monolith / future bundle
→ js/GDT.js
→ js/modSupport.js
```

## Game state machine

```
GameStarting → Idle → CreateGame → GameDefinition
  → PickWorkItems → ExecuteWorkItems → ReleaseGame
```

Managed by `GameManager.state` (`State` enum).

## Core loop

1. `GameManager` tick / draw loop
2. `General.proceedOneWeek(company)` — weekly simulation
3. `VisualsManager` — canvas staff, office, points
4. `UI` — dialogs, notifications, sidebar

**Future hook (Phase 7):** `FeatureRegistry.invokeAll('onWeekEnd', company)` at end of `proceedOneWeek`.

## Save format

- **Version:** `GameManager.VERSION = 8`
- **Migration:** `SavegameMigrator.migrate()` on load if version mismatch
- **Serializers:** `TopicsSerializer`, `EngineSerializer`, `FeatureSerializer`, …

See `SAVE_FORMAT.md` (Phase 4).

## Asset loading

| System | Role |
|--------|------|
| `ResourceKeys` | Path constants for office levels, player preview |
| `GameDev.ResourceManager` | `ensureResources(urls[], callback)` via html5Preloader |
| `AnimationSpriteSheets` | Sprite sheet definitions (`animations/`) |
| `Sound.init()` | Hardcoded audio manifest (`audio/ogg/`) |

New feature assets → `assets/images/features/` + `AssetRegistry` (Phase 6).

## Module map

See auto-generated [`MODULE_INDEX.md`](./MODULE_INDEX.md).

## Internal debug flags

| Flag | Likely meaning (trace in progress) |
|------|----------------------------------|
| `ghg6` | Debug / dev mode (keyboard cheats, extra logging) |
| `ghg7` | Trial / lite version gate |
| `GameFlags.IS_STEAM` | Steam distribution |

See `INTERNAL_FLAGS.md` (populate during Phase 1).

## Decompile status

| Phase | Status |
|-------|--------|
| 0 — Setup & build | **Done** |
| 1 — Inventory | **Done** |
| 2 — Boot / platform | **Done** (`01`–`16`) |
| 3 — Models & gameplay | **In progress** (remainder → Booth, Company, Topics…) |
| 3 — Gameplay | Pending |
| 4 — Persistence | Pending |
| 5 — UI | Pending |
| 6 — Visuals | Pending |
| 7 — FeatureRegistry | Pending |
