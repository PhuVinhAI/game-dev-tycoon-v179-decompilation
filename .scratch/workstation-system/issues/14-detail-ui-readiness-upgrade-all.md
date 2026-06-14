# Issue 14: Workstation detail UI + readiness indicator + upgrade-all

Status: ready-for-agent
Type: AFK
User stories covered: 18, 28, 39

## Parent

`.scratch/workstation-system/PRD-chassis-preset-redesign.md`

## What to build

Cập nhật UI Workstation detail để hiển thị thông tin Chassis (tên, số slot, tier tối đa) và danh sách linh kiện dạng grid slot. Thêm readiness indicator trên màn hình chọn dự án để báo workstation của player có đáp ứng requirement không. Thêm nút “Upgrade All Staff” shortcut trong UI Workstation để người chơi nâng cấp hàng loạt máy nhân viên cùng lúc.

## Acceptance criteria

- [ ] UI detail hiển thị tên Chassis, số slot per category, tier tối đa.
- [ ] UI detail hiển thị grid slot linh kiện, phân biệt rõ từng slot khi có nhiều slot cùng category.
- [ ] Màn hình chọn dự án có readiness indicator cho player workstation (màu xanh/vàng/đỏ + tooltip chi tiết).
- [ ] UI Workstation có nút “Upgrade All Staff” cho phép chọn Chassis để áp cho tất cả staff slot đủ điều kiện; vẫn tính tiền từng máy.
- [ ] Có smoke tests cho detail UI, readiness indicator, và upgrade-all shortcut.
- [ ] Build và test đầy đủ pass.

## Blocked by

- Issue 10: Chassis data model + buy Chassis flow
- Issue 12: Project Hardware Requirement tổng tier + balance
