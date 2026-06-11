# Production migration — từ “split monolith” sang product source

## Hiện trạng vs mục tiêu

| Khía cạnh | Hiện tại (Phase 7) | Product source |
|-----------|-------------------|----------------|
| File | `01-game-flags.js`, `38-ui-11-…` | `game-flags.js`, `ui/game-definition.js` |
| Thư mục | `core/`, `gameplay/` phẳng + số | Domain rõ: `boot/`, `simulation/`, `content/` |
| Biến/hàm | `a`, `b`, `c` trong IIFE | Tên mô tả, JSDoc trên API public |
| Test | Smoke thủ công + `gdt-quickTest` | Unit (logic thuần) + build check + game smoke |
| Build | `build.mjs` hardcode ~120 paths | `build/parts.json` — single source of truth |

**Lưu ý:** Game chạy NW.js với **global scope** (`var GameManager`). Không cần ES modules/webpack để “product-grade” — Greenheart cũng ship một bundle. Mục tiêu là **đọc được, test được, mở rộng được**.

---

## Cấu trúc đích (target tree) — đã áp dụng (structure-v2)

```
src/
  bootstrap.js             # Entry esbuild tương lai (USE_SPLIT_MODULES)
  boot/                    # Chạy trước mọi thứ
    copyright.js
    game-flags.js
    polyfills.js
    splash-startup.js      # EULA + splash + NW.js window init
  core/                    # Engine vòng đời game (13 file, phẳng)
    state-machine.js
    game-manager.js
    localization.js
    logger.js
    sound.js
    …
  domain/
    models/                # company, game, character, notification…
    simulation/            # general, sales, reviews, level-calculator…
    content/               # platforms.js, topics.js, training.js
      research/            # items.js, big-projects.js, console.js
      decisions/           # core.js, milestones.js, …
  presentation/
    ui/                    # init.js, modals.js (plumbing chung)
      shell/               # main-menu, mod-mismatch-dialog, new-game-load-save,
                           # cloud-save, workshop, update-notifications, trial…
      develop/             # game-definition, features, pickers, create-engine,
                           # develop-console, release-game, generic-project
      company/             # staff, contracts, marketing, research-training,
                           # conference, maintenance, boost-ui
      feedback/            # reviews, sales-cards, game-history, status-bar,
                           # notifications, achievements/high-score panels
      widgets/             # custom-alert, flipping-counter, jquery-typewrite,
                           # context-menu
    visuals/               # visuals-manager, canvas-manager, overlays, HUD
      sprite-sheets/       # animation-sprite-sheets (+ lowres/hires data)
  persistence/             # data-store, save-game-data, migrator, converter
    serializers/           # topics, platforms, engine, engine-parts, feature,
                           # company-feature, spawned-points
  platform/                # steam.js, greenworks.js, windows-integration.js
  framework/               # feature-registry.js
  _monolith/               # Reference only — không sửa
```

`build/parts.json` — thứ tự concat (thay cho số prefix). Vị trí file trên đĩa
**không** ảnh hưởng build; đổi chỗ file chỉ cần map lại path trong `parts.json`
(xem `tools/migrate-structure-v2.mjs`) rồi so hash output để xác nhận byte-identical.

Quy ước đặt tên: tên file = global mà file định nghĩa
(`level-calculator.js` → `LevelCalculator`). Các tên sai nội dung đã sửa ở v2:
`post-mortem.js` → `shell/newsletter-signup.js`, `newsletter.js` → `shell/main-menu-banner.js`,
`main-menu-banner.js` → `shell/mod-mismatch-dialog.js`, `panels.js` → `feedback/high-score-panel.js`.

---

## 4 lớp migration (theo thứ tự)

### Layer 1 — Tên file + thư mục (1–2 ngày, rủi ro thấp)

- Đổi `17-booth.js` → `domain/models/booth.js`
- Đổi `38-ui-01-init.js` → `presentation/ui/init.js`
- Cập nhật manifest + `npm run build` + `node --check`
- **Không** đổi logic bên trong

Tool: `npm run migrate:rename` (xem `tools/migrate-rename-files.mjs`)

### Layer 2 — Test harness (2–3 ngày)

- `vitest` + `tests/setup/globals-shim.js`
- Unit test các module **logic thuần** trước:
  - `game-genre.js` — `getGenreWeighting`, `getGoldenRatio`
  - `level-calculator.js` — `getLevel`, `getLevelBonusFactor`
  - `research/items.js` — `getDevCost`, `getEngineCost`
- CI local: `npm test` + `npm run build` + syntax check

### Layer 3 — Đổi tên biến theo module (liên tục, ~1 module/tuần)

Quy tắc trong mỗi IIFE:

```javascript
// Trước
(function() {
  var a = LevelCalculator, b = [350, 900, …];
  a.getLevel = function(a) { … }
})();

// Sau
(function() {
  var LevelCalculator = LevelCalculator; // hoặc bỏ alias
  var XP_THRESHOLDS = [350, 900, …];
  LevelCalculator.getLevel = function(experience) { … }
})();
```

**Thứ tự ưu tiên** (nhỏ → lớn, nhiều test):

1. `game-genre.js`, `genre.js`, `game-state.js`
2. `level-calculator.js`, `save-game-data.js`
3. `research/items.js`
4. `general.js`, `sales.js`
5. `game-manager.js`, `ui/*` (cuối — lớn nhất)

Mỗi module: refactor → thêm test → smoke game → commit.

### Layer 4 — API & extension (song song feature)

- Wire `FeatureRegistry`
- JSDoc trên public methods
- `docs/ADDING_*.md` per domain

---

## Việc **không** làm (trừ khi có lý do rõ)

- TypeScript toàn repo — cost >> benefit với NW 1.7.9
- ESLint fix toàn bộ 17k dòng beautified một lần
- Đổi `ghg6`, `ghg7` — tên nội bộ GDT, đổi dễ gãy save/mod
- Webpack/rollup bundle — concat đang hoạt động

---

## Definition of Done — “product-ready base”

- [x] Không còn file prefix số trong `src/` (trừ `_monolith`) — Layer 1 done
- [x] `build/parts.json` là nguồn duy nhất cho thứ tự build
- [ ] `npm test` ≥ 20 unit tests (simulation + content)
- [ ] ≥ 5 module đã rename biến nội bộ (pilot + docs trong module)
- [ ] `CHECKLIST.md` + `gdt-quickTest` vẫn pass sau mỗi layer

---

## Bước tiếp theo đề xuất

1. Chạy **Layer 1** (rename file — script sẵn)
2. Chạy **Layer 2** (`npm test` xanh)
3. Pilot **Layer 3** trên `level-calculator.js`
4. Sau đó mới thêm feature mới (qua `FeatureRegistry`)
