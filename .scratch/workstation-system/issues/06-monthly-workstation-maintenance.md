# Issue 06: Chi phí duy trì Workstation theo tháng

Status: done
Type: AFK
User stories covered: 41, 42

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Tích hợp Workstation Maintenance vào chi phí tháng của studio. Mỗi tháng, Workstation có người dùng tính full maintenance, Workstation trống tính reduced maintenance, và chi phí này đi qua cash/cash log như monthly costs hiện tại.

Lát cắt này phải làm người chơi thấy đầu tư hạ tầng có chi phí vận hành, nhưng không thêm repair, hỏng linh kiện hoặc minigame bảo trì.

## Acceptance criteria

- [x] Monthly costs cộng maintenance từ Workstation và HardwarePart đang gắn.
- [x] Workstation occupied tính full maintenance.
- [x] Workstation vacant tính reduced maintenance.
- [x] Slot player tính occupied/full maintenance.
- [x] Bán Workstation trống làm chi phí tháng sau không còn tính máy đó.
- [x] Chi phí maintenance đi vào cash/cash log theo nhãn dễ hiểu và không tạo NaN.
- [x] Nếu đang phát triển game, chi phí tháng vẫn cộng vào game costs theo hành vi monthly cost hiện tại.
- [x] UI Workstation detail hiển thị maintenance dự kiến của máy.
- [x] Có test cho full/reduced maintenance, bán máy, cash log và game costs khi đang dev.

## Blocked by

- Issue 03: Workstation trống sau sa thải, bán lại và tái sử dụng
- Issue 04: Nâng cấp CPU/RAM/GPU/Storage với net cost và auto-resell

## Implementation notes

Hoàn tất chi phí duy trì Workstation theo tháng: mỗi Workstation tính maintenance từ preset máy và các HardwarePart đang gắn; slot occupied, gồm slot player `0`, chịu full maintenance; slot vacant chịu reduced maintenance 50%. Chi phí được cộng vào `General.getMonthlyCosts`, trừ trong `General.payMonthlyCosts`, ghi cash log riêng với nhãn `Workstation maintenance`, và vẫn cộng vào `currentGame.costs` khi đang phát triển game. UI detail Workstation hiển thị maintenance dự kiến theo trạng thái slot hiện tại.

Files created:

- `tests/unit/workstation-monthly-maintenance.test.js` - test acceptance cho full/reduced maintenance, player slot, bán máy trống, cash log, game costs và UI detail maintenance.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm maintenance nền cho WorkstationPreset, hệ số vacant 50%, helper tính maintenance theo slot và tổng maintenance tháng.
- `src/domain/simulation/general.js` - tách base monthly cost, cộng Workstation maintenance vào monthly costs và ghi cash log maintenance riêng.
- `src/presentation/ui/company/staff.js` - hiển thị maintenance dự kiến trong dialog Workstation detail.
- `game/defaultBrowser.html` - thêm placeholder `workstationMaintenanceLabel` trong dialog Workstation.
- `game/css/layout.css` - thêm style cho label maintenance trong Workstation detail.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map sau khi thêm API Workstation/General mới.
- `.scratch/workstation-system/issues/06-monthly-workstation-maintenance.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 06.

Files deleted:

- Không có.
