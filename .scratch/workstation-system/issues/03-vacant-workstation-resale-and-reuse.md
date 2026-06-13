# Issue 03: Workstation trống sau sa thải, bán lại và tái sử dụng

Status: ready-for-agent
Type: AFK
User stories covered: 36, 37, 38, 39, 40, 48

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Hoàn chỉnh vòng đời slot sau khi đã mua Workstation: tuyển nhân viên vào slot có máy, sa thải nhân viên thì Workstation vẫn ở lại, người chơi có thể tuyển người mới vào máy đó hoặc bán máy nếu slot đang thật sự trống.

Lát cắt này biến Workstation thành hạ tầng của Company thay vì đồ đi theo nhân viên.

## Acceptance criteria

- [ ] Thuê nhân viên vào slot đã có Workstation không tạo Workstation trùng hoặc chuyển ownership sang Character.
- [ ] Sa thải nhân viên gỡ Character khỏi staff nhưng giữ Workstation tại slot cũ.
- [ ] Slot có Workstation trống có thể dùng lại để tìm/tuyển nhân viên mới mà không cần mua máy lại.
- [ ] Slot có Workstation trống có hành động bán lại, trả tiền theo giá trị còn lại đã cân bằng.
- [ ] Không bán được Workstation slot `0` của player.
- [ ] Không bán được Workstation đang có nhân viên.
- [ ] Không bán được Workstation đang gắn với staff search đang chạy.
- [ ] Bán Workstation đóng slot đó và làm nút văn phòng quay lại trạng thái mua Workstation nếu đó là slot trống đầu tiên.
- [ ] Có test cho sa thải, tái tuyển, bán slot trống, và ba trường hợp không được bán.
- [ ] Có UI smoke test cho trạng thái vacant/occupied/searching.

## Blocked by

- Issue 02: Mua Workstation trước khi mở luồng tuyển nhân viên
