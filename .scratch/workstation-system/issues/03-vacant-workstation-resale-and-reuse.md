# Issue 03: Workstation trống sau sa thải, bán lại và tái sử dụng

Status: completed
Type: AFK
User stories covered: 36, 37, 38, 39, 40, 48

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Hoàn chỉnh vòng đời slot sau khi đã mua Workstation: tuyển nhân viên vào slot có máy, sa thải nhân viên thì Workstation vẫn ở lại, người chơi có thể tuyển người mới vào máy đó hoặc bán máy nếu slot đang thật sự trống.

Lát cắt này biến Workstation thành hạ tầng của Company thay vì đồ đi theo nhân viên.

## Acceptance criteria

- [x] Thuê nhân viên vào slot đã có Workstation không tạo Workstation trùng hoặc chuyển ownership sang Character.
- [x] Sa thải nhân viên gỡ Character khỏi staff nhưng giữ Workstation tại slot cũ.
- [x] Slot có Workstation trống có thể dùng lại để tìm/tuyển nhân viên mới mà không cần mua máy lại.
- [x] Slot có Workstation trống có hành động bán lại, trả tiền theo giá trị còn lại đã cân bằng.
- [x] Không bán được Workstation slot `0` của player.
- [x] Không bán được Workstation đang có nhân viên.
- [x] Không bán được Workstation đang gắn với staff search đang chạy.
- [x] Bán Workstation đóng slot đó và làm nút văn phòng quay lại trạng thái mua Workstation nếu đó là slot trống đầu tiên.
- [x] Có test cho sa thải, tái tuyển, bán slot trống, và ba trường hợp không được bán.
- [x] Có UI smoke test cho trạng thái vacant/occupied/searching.

## Blocked by

- Issue 02: Mua Workstation trước khi mở luồng tuyển nhân viên

## Implementation notes

Hoàn tất vòng đời vacant/reuse/resale cho Workstation: sa thải nhân viên chỉ gỡ Character khỏi staff và đánh dấu Workstation slot cũ là `vacant`; slot vacant vẫn dùng lại được cho luồng tìm/tuyển nhân viên hiện có; Workstation vacant có nút bán nhỏ trả lại 50% giá preset/part hiện có, xóa slot khỏi `Company.workstations` và đưa nút văn phòng về trạng thái mua Workstation. Guard bán chặn slot `0`, slot occupied và slot đang gắn với staff search.

Files created:

- Không có.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm helper occupancy, mark vacant, tính resale value, guard bán và thao tác bán Workstation theo slot.
- `src/domain/models/character.js` - khi sa thải nhân viên, đánh dấu Workstation slot cũ là vacant trước khi cập nhật visual.
- `src/presentation/visuals/visuals-manager.js` - giữ ảnh máy khi sa thải nếu slot còn Workstation, thêm nút bán cho Workstation vacant và refresh nút slot sau khi bán.
- `game/css/layout.css` - thêm style cho nút bán Workstation nhỏ trên nút slot.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map sau khi thêm API Workstation mới.
- `tests/unit/workstation-hiring-flow.test.js` - bổ sung test acceptance cho sa thải, tái tuyển, bán slot vacant, guard không bán được và UI smoke vacant/occupied/searching.
- `.scratch/workstation-system/issues/03-vacant-workstation-resale-and-reuse.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 03.

Files deleted:

- Không có.
