# Issue 02: Mua Workstation trước khi mở luồng tuyển nhân viên

Status: ready-for-agent
Type: AFK
User stories covered: 1, 3, 4, 5, 6, 7, 8, 9, 10, 17, 57

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Đổi flow slot trống đầu tiên trong văn phòng: nếu slot nhân viên hợp lệ chưa có Workstation thì nút ở văn phòng mở luồng mua WorkstationPreset; sau khi mua xong, cùng slot đó mới mở lại luồng tìm/tuyển nhân viên hiện có.

Flow phải giữ nguyên Staff Management, office capacity và nhịp UI hiện tại: game đang chỉ hiển thị một nút cho slot trống đầu tiên, nên MVP không cần dựng toàn bộ lưới slot trống.

## Acceptance criteria

- [ ] Khi chưa học Staff Management, người chơi vẫn nhận hint training như hiện tại và không thể bypass bằng Workstation.
- [ ] Ở level 2/3, slot nhân viên hợp lệ chỉ là `1..4`; ở level 4 là `1..6`.
- [ ] Nếu slot trống đầu tiên chưa có Workstation, nút văn phòng hiển thị hành động mua Workstation thay vì vào thẳng tìm nhân viên.
- [ ] Người chơi chọn được WorkstationPreset hợp lệ, thấy giá, thiếu tiền thì không mua được.
- [ ] Mua preset trừ tiền bằng cash/cash log bình thường và tạo Workstation cho đúng slot.
- [ ] Sau khi slot đã có Workstation, nút cùng vị trí gọi lại luồng tìm nhân viên hiện có.
- [ ] Workstation đã mua được vẽ như PC/máy ở slot đó dù chưa có nhân viên, nếu văn phòng hiện tại có asset slot tương ứng.
- [ ] Staff search đang chạy vẫn khóa hành động slot tương ứng và không cho mua/sửa máy làm lệch state tìm người.
- [ ] Có test cho gate Staff Management, office level slot limit, mua preset đủ/thiếu tiền và chuyển từ buy flow sang hire flow.
- [ ] Có smoke test UI tối thiểu cho nút slot trống đầu tiên và nhãn/hành động sau khi mua.

## Blocked by

- Issue 01: Nền Workstation trong Company và save migration
