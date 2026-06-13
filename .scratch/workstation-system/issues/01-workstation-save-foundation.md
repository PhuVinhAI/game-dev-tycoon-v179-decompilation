# Issue 01: Nền Workstation trong Company và save migration

Status: ready-for-human
Type: AFK
User stories covered: 2, 46, 47, 48, 53, 54

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Tạo lát cắt nền cho Workstation trong core: ván mới có Workstation slot `0` cho player, save/load giữ được Workstation theo slot trong Company, và save cũ được migrate để player cùng mọi staff hiện có có Workstation hợp lệ mà không bị trừ tiền.

Lát cắt này chưa cần UI mua bán đầy đủ. Mục tiêu là đặt format dữ liệu, helper/service tối thiểu và migration đủ chắc để các issue sau có thể dựa vào.

## Acceptance criteria

- [x] Ván mới luôn có Workstation slot `0` cho player.
- [x] Workstation được lưu theo slot trong Company, không lưu như tài sản của Character.
- [x] Save/load round-trip giữ nguyên Workstation, part đang gắn, trạng thái vacant/occupied theo slot và dữ liệu cần thiết cho issue sau.
- [x] Save cũ không có Workstation được migrate lên version save mới và tạo Workstation mặc định cho player cùng staff hiện có.
- [x] Migration không trừ tiền, không đổi salary/stat/staff slot hiện có và không làm mất dữ liệu staff.
- [x] Load phòng thủ khi thiếu field Workstation hoặc thiếu part id bằng cách rơi về preset/part mặc định hợp lệ.
- [x] Runtime code giữ kiểu legacy global script hiện có, không dùng ESM hoặc syntax runtime hiện đại.
- [x] Có test hành vi cho ván mới, save/load mới, migration save cũ và dữ liệu thiếu field.
- [x] Nếu thêm file runtime mới, load order và runtime source map được cập nhật theo quy trình repo.

## Implementation notes

Đã thêm nền Workstation theo slot trong `Company`, bump save format lên version `9` và thêm migration `8 → 9`. Lát cắt này chỉ tạo catalog/preset mặc định tối thiểu để làm nền persistence; UI mua bán, nâng cấp, resale, maintenance và effect gameplay nằm ở các issue sau.

Verification:

- `npm run docs:runtime-map:check` pass.
- `npm run lint` không chạy được vì `package.json` chưa có script `lint`.
- `npm run typecheck` không chạy được vì `package.json` chưa có script `typecheck`.
- `npm test` pass toàn bộ `24` file test, `127` test.

Files created:

- `src/domain/workstation/workstation-service.js` - service legacy global quản lý preset/part mặc định, normalize Workstation theo slot, serialize và migrate Company Workstation.
- `tests/unit/workstation-save-foundation.test.js` - test hành vi cho ván mới, round-trip save/load, migration save v8 cũ và load phòng thủ khi thiếu field/part.

Files modified:

- `src/core/game-manager.js` - bump `GameManager.VERSION` từ `8` lên `9`.
- `src/domain/models/company.js` - khởi tạo, load và save `company.workstations` theo slot.
- `src/persistence/savegame-migrator.js` - thêm bước migration `8 → 9` để tạo Workstation mặc định không trừ tiền.
- `build/parts.json` - thêm `workstation-service.js` trước `company.js` trong load order runtime.
- `docs/RUNTIME_SOURCE_MAP.md` - sinh lại runtime source map sau khi thêm file runtime mới.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ `src/` và `build/parts.json`.
- `.scratch/workstation-system/issues/01-workstation-save-foundation.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho lát cắt Issue 01.
- `tests/parity/source-parity.test.js` - đưa file runtime mới vào danh sách source được kiểm tra.
- `tests/parity/game-manager-native-parity.test.js` - cập nhật expectation cho save version mới, vẫn giữ parity phần hành vi cũ.
- `tests/parity/models-simulation-p3-parity.test.js` - nạp `WorkstationService` trước `Company` trong test runtime refactor.
- `tests/parity/persistence-core-parity.test.js` - cập nhật migration/converter test cho save version `9` và Workstation mặc định.

Files deleted:

- Không có.

## Blocked by

None - can start immediately
