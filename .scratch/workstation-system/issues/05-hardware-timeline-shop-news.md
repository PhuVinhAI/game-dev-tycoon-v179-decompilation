# Issue 05: Hardware Timeline, shop active/discontinued và tin tức công nghệ

Status: done
Type: AFK
User stories covered: 30, 31, 32, 33, 34, 35, 51, 55, 56

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Hoàn chỉnh catalog theo thời gian: HardwarePart và WorkstationPreset có release/discontinue theo năm/tháng trong game; shop chỉ bán đồ active; đồ discontinued vẫn load và vẫn hiện nếu đang được gắn trong Workstation; game phát tin tức đơn giản khi có thế hệ mới hoặc khi part/preset quan trọng sắp ngừng bán.

Catalog MVP nên đủ cỡ để tạo cảm giác tiến hóa công nghệ, khoảng 40-50 HardwarePart và 8-10 WorkstationPreset, dùng tên thật theo quyết định local-only nhưng stat là stat gameplay.

## Acceptance criteria

- [x] Catalog có HardwarePart theo CPU/RAM/GPU/Storage và WorkstationPreset theo tier rõ ràng.
- [x] Mỗi part/preset có release timing và discontinue timing dùng lịch trong game.
- [x] Shop chỉ list part/preset đang active tại ngày hiện tại.
- [x] Part discontinued đang được gắn trong Workstation vẫn load, vẫn hiển thị trong detail và không bị tự thay thế.
- [x] UI phân biệt part active, discontinued và legacy installed rõ ràng.
- [x] News xuất hiện khi thế hệ mới mở bán.
- [x] News cảnh báo trước khi part/preset quan trọng sắp ngừng bán.
- [x] Không có second-hand market, historical catalog hoặc price event động trong issue này.
- [x] Có test cho active filtering, discontinued filtering, legacy installed load và news timing.
- [x] Balance data có chú thích rõ là stat gameplay, không phải benchmark thật tuyệt đối.

## Blocked by

- Issue 01: Nền Workstation trong Company và save migration
- Issue 04: Nâng cấp CPU/RAM/GPU/Storage với net cost và auto-resell

## Implementation notes

Issue 05 hoàn tất Hardware Timeline cho shop và tin tức công nghệ: catalog mở rộng lên 48 HardwarePart chia đều CPU/RAM/GPU/Storage và 9 WorkstationPreset theo tier, mỗi entry có release/discontinue theo lịch trong game. Shop preset/part chỉ trả về entry active tại tuần hiện tại; entry discontinued vẫn được normalize/load nếu đang lắp trong Workstation, vẫn hiển thị trong detail là `Discontinued · Legacy installed` và không bị tự thay bằng part khác. Media phát `Hardware News` khi thế hệ quan trọng mở bán và cảnh báo trước 8 tuần khi entry quan trọng sắp rời shop. Dữ liệu balance có comment rõ đây là stat gameplay, không phải benchmark thật.

Files created:

- `tests/unit/workstation-timeline-shop-news.test.js` - test acceptance cho catalog/timeline, active filtering, discontinued filtering, legacy installed load/UI và news timing.

Files modified:

- `src/domain/workstation/workstation-service.js` - mở rộng catalog, thêm release/discontinue, lọc active, trạng thái availability, legacy installed helper và timeline news event helper.
- `src/domain/simulation/media.js` - tích hợp Workstation timeline news vào luồng Media hằng tuần và tạo notification release/warning.
- `src/presentation/ui/company/staff.js` - hiển thị trạng thái active/discontinued/legacy installed trong preset/detail Workstation.
- `src/presentation/visuals/visuals-manager.js` - đánh dấu nút slot có Workstation đang dùng part legacy discontinued.
- `game/css/layout.css` - thêm style cho badge trạng thái Workstation và cảnh báo legacy.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map sau thay đổi runtime.
- `.scratch/workstation-system/issues/05-hardware-timeline-shop-news.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 05.

Files deleted:

- Không có.

Verification:

- `node --check game/compressed/codeNw.js`
- `node tools/check-free-vars.mjs`
- `npx tsc --noEmit` - không chạy được vì repo chưa cài/config TypeScript; `npx` trả về stub yêu cầu cài `typescript`.
- `npm test`
- `npm run docs:runtime-map:check`
