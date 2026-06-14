# Issue 10: Chassis data model + buy Chassis flow

Status: ready-for-agent
Type: AFK
User stories covered: 1, 2, 3, 4, 6, 34, 35

## Parent

`.scratch/workstation-system/PRD-chassis-preset-redesign.md`

## What to build

Tách dữ liệu Workstation thành `WorkstationChassis` và `WorkstationPreset`. Chassis là khung máy quyết định số slot, tier tối đa, giá mua và maintenance; Preset chỉ là bộ linh kiện mặc định đi kèm. Thay thế API mua preset cũ bằng API mua Chassis, và cập nhật UI mua Workstation để hiển thị danh sách Chassis thay vì Preset. Kết thúc slice này, người chơi có thể mua một Chassis cho slot trống và slot đó mở ra để sau này tuyển nhân viên.

## Acceptance criteria

- [ ] Có dữ liệu `WorkstationChassis` với `id`, `name`, `tierMax`, `slots` (per category), `cost`, `maintenance`, `release`.
- [ ] Có dữ liệu `WorkstationPreset` với `id`, `name`, `chassisId`, `parts` (map category → part id); không còn `cost` và `maintenance`.
- [ ] API `createWorkstation(slot, chassisId, presetId, occupied)` tạo Workstation từ Chassis + Preset mặc định.
- [ ] API `purchaseChassisForSlot(company, slot, chassisId)` thay thế `purchasePresetForSlot`; trừ `chassis.cost`, tạo Workstation, để slot vacant.
- [ ] UI mua Workstation hiển thị danh sách Chassis với thông tin slot, tier max, giá.
- [ ] Luồng slot trống vẫn là “Buy Workstation” trước, “Fill Position” sau.
- [ ] Có tests cho mua Chassis, tạo Workstation, guard cash/slot/search.
- [ ] Build và test đầy đủ pass.

## Blocked by

None - can start immediately
