# Issue 06: Chi phí duy trì Workstation theo tháng

Status: ready-for-agent
Type: AFK
User stories covered: 41, 42

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Tích hợp Workstation Maintenance vào chi phí tháng của studio. Mỗi tháng, Workstation có người dùng tính full maintenance, Workstation trống tính reduced maintenance, và chi phí này đi qua cash/cash log như monthly costs hiện tại.

Lát cắt này phải làm người chơi thấy đầu tư hạ tầng có chi phí vận hành, nhưng không thêm repair, hỏng linh kiện hoặc minigame bảo trì.

## Acceptance criteria

- [ ] Monthly costs cộng maintenance từ Workstation và HardwarePart đang gắn.
- [ ] Workstation occupied tính full maintenance.
- [ ] Workstation vacant tính reduced maintenance.
- [ ] Slot player tính occupied/full maintenance.
- [ ] Bán Workstation trống làm chi phí tháng sau không còn tính máy đó.
- [ ] Chi phí maintenance đi vào cash/cash log theo nhãn dễ hiểu và không tạo NaN.
- [ ] Nếu đang phát triển game, chi phí tháng vẫn cộng vào game costs theo hành vi monthly cost hiện tại.
- [ ] UI Workstation detail hiển thị maintenance dự kiến của máy.
- [ ] Có test cho full/reduced maintenance, bán máy, cash log và game costs khi đang dev.

## Blocked by

- Issue 03: Workstation trống sau sa thải, bán lại và tái sử dụng
- Issue 04: Nâng cấp CPU/RAM/GPU/Storage với net cost và auto-resell
