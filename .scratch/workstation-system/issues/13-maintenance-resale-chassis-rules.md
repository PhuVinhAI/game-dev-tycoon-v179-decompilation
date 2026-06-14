# Issue 13: Maintenance + resale + Chassis rules

Status: ready-for-agent
Type: AFK
User stories covered: 19, 20, 21, 22, 23, 24, 25, 26, 27

## Parent

`.scratch/workstation-system/PRD-chassis-preset-redesign.md`

## What to build

Chuyển maintenance và resale từ `WorkstationPreset` sang `WorkstationChassis`. Giảm maintenance của linh kiện 25% để cân bằng với số slot nhiều hơn. Slot linh kiện trống không tốn maintenance; Workstation vacant giảm 50% tổng maintenance. Thêm ràng buộc không cho phép thay Chassis yếu hơn Chassis hiện tại. Giữ nguyên guard bán Workstation: không bán slot 0, occupied, hoặc đang tìm nhân viên.

## Acceptance criteria

- [ ] `getWorkstationBaseMaintenance` tính `chassis.maintenance + sum(parts maintenance)`.
- [ ] Maintenance linh kiện giảm 25% so với giá trị hiện tại.
- [ ] Empty slot (category có số slot > part đang lắp) không tốn maintenance.
- [ ] Vacant slot giảm 50% tổng maintenance.
- [ ] `getWorkstationResaleValue` tính `chassis.cost + sum(parts.cost)` rồi nhân 50%.
- [ ] `canChangeChassis` / logic tương đương chặn thay Chassis yếu hơn Chassis hiện tại.
- [ ] Guard bán Workstation vẫn chặn slot 0, occupied, searching.
- [ ] Có tests cho maintenance, resale, vacant, empty slot, downgrade guard.
- [ ] Build và test đầy đủ pass.

## Blocked by

- Issue 10: Chassis data model + buy Chassis flow
