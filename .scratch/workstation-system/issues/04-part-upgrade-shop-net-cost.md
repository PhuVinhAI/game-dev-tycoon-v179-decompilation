# Issue 04: Nâng cấp CPU/RAM/GPU/Storage với net cost và auto-resell

Status: ready-for-agent
Type: AFK
User stories covered: 11, 12, 13, 14, 15, 16, 17, 49, 50, 52

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Tạo luồng xem Workstation và nâng từng HardwarePart. Người chơi mở Workstation từ slot có máy, xem CPU/RAM/GPU/Storage đang gắn, chọn part mới đang bán, thấy net cost sau resale part cũ, và nâng cấp nếu đủ tiền.

Lát cắt này chưa cần timeline discontinue đầy đủ ngoài việc dùng danh sách part đang active do catalog cung cấp.

## Acceptance criteria

- [ ] Workstation detail hiển thị đủ CPU, RAM, GPU và Storage đang gắn.
- [ ] Mỗi category có danh sách part nâng cấp hợp lệ, không yêu cầu ảnh model riêng.
- [ ] UI hiển thị giá part mới, giá resale part cũ và net cost phải trả.
- [ ] Nếu cash không đủ net cost, hành động upgrade bị khóa hoặc bị từ chối rõ ràng.
- [ ] Upgrade thành công trừ đúng net cost, ghi cash log hợp lý và thay đúng part trong Workstation.
- [ ] Part cũ được auto-resell, không tạo loose part inventory.
- [ ] Save/load sau upgrade giữ đúng part mới.
- [ ] UI dùng icon tĩnh cho category part và không phụ thuộc TAG_Mod hay runtime Lucide.
- [ ] Có test cho upgrade từng category, net cost, thiếu tiền, resale và save/load.
- [ ] Có smoke test UI cho Workstation detail và upgrade thành công/thất bại.

## Blocked by

- Issue 02: Mua Workstation trước khi mở luồng tuyển nhân viên
