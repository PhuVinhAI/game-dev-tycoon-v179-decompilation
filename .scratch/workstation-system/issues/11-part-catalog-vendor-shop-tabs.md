# Issue 11: Part catalog expansion + vendor field + shop tab category/vendor

Status: ready-for-agent
Type: AFK
User stories covered: 7, 8, 9, 10, 12, 37, 38

## Parent

`.scratch/workstation-system/PRD-chassis-preset-redesign.md`

## What to build

Mở rộng `HardwarePart` catalog lên khoảng 70–90 part thật từ 1982–2020, thêm `vendor` cho mỗi part, và tổ chức cửa hàng linh kiện theo tab category ngang (CPU/RAM/GPU/Storage) và tab vendor dọc trong mỗi category. Chỉ hiển thị part đang active theo timeline và có tier phù hợp với Chassis đang xem.

## Acceptance criteria

- [ ] `HardwarePart` có field `vendor` rõ ràng.
- [ ] Catalog có ~70–90 part đại diện nổi tiếng từ 1982–2020, chia đều 4 category.
- [ ] API `getVendorsByCategory(category)` trả về danh sách vendor.
- [ ] API `getActivePartsByVendor(company, category, vendor)` trả về part active theo category + vendor.
- [ ] Shop UI nâng cấp part có tab category ngang và tab vendor dọc.
- [ ] Chỉ hiển thị part có `tier <= chassis.tierMax` và đang active.
- [ ] Có tests cho catalog size, vendor grouping, active filtering, tier max guard.
- [ ] Build và test đầy đủ pass.

## Blocked by

- Issue 10: Chassis data model + buy Chassis flow
