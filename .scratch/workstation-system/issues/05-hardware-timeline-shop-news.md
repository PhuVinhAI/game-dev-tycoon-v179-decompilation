# Issue 05: Hardware Timeline, shop active/discontinued và tin tức công nghệ

Status: ready-for-agent
Type: AFK
User stories covered: 30, 31, 32, 33, 34, 35, 51, 55, 56

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Hoàn chỉnh catalog theo thời gian: HardwarePart và WorkstationPreset có release/discontinue theo năm/tháng trong game; shop chỉ bán đồ active; đồ discontinued vẫn load và vẫn hiện nếu đang được gắn trong Workstation; game phát tin tức đơn giản khi có thế hệ mới hoặc khi part/preset quan trọng sắp ngừng bán.

Catalog MVP nên đủ cỡ để tạo cảm giác tiến hóa công nghệ, khoảng 40-50 HardwarePart và 8-10 WorkstationPreset, dùng tên thật theo quyết định local-only nhưng stat là stat gameplay.

## Acceptance criteria

- [ ] Catalog có HardwarePart theo CPU/RAM/GPU/Storage và WorkstationPreset theo tier rõ ràng.
- [ ] Mỗi part/preset có release timing và discontinue timing dùng lịch trong game.
- [ ] Shop chỉ list part/preset đang active tại ngày hiện tại.
- [ ] Part discontinued đang được gắn trong Workstation vẫn load, vẫn hiển thị trong detail và không bị tự thay thế.
- [ ] UI phân biệt part active, discontinued và legacy installed rõ ràng.
- [ ] News xuất hiện khi thế hệ mới mở bán.
- [ ] News cảnh báo trước khi part/preset quan trọng sắp ngừng bán.
- [ ] Không có second-hand market, historical catalog hoặc price event động trong issue này.
- [ ] Có test cho active filtering, discontinued filtering, legacy installed load và news timing.
- [ ] Balance data có chú thích rõ là stat gameplay, không phải benchmark thật tuyệt đối.

## Blocked by

- Issue 01: Nền Workstation trong Company và save migration
- Issue 04: Nâng cấp CPU/RAM/GPU/Storage với net cost và auto-resell
