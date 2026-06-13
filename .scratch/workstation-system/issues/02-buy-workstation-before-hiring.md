# Issue 02: Mua Workstation trước khi mở luồng tuyển nhân viên

Status: done
Type: AFK
User stories covered: 1, 3, 4, 5, 6, 7, 8, 9, 10, 17, 57

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Đổi flow slot trống đầu tiên trong văn phòng: nếu slot nhân viên hợp lệ chưa có Workstation thì nút ở văn phòng mở luồng mua WorkstationPreset; sau khi mua xong, cùng slot đó mới mở lại luồng tìm/tuyển nhân viên hiện có.

Flow phải giữ nguyên Staff Management, office capacity và nhịp UI hiện tại: game đang chỉ hiển thị một nút cho slot trống đầu tiên, nên MVP không cần dựng toàn bộ lưới slot trống.

## Acceptance criteria

- [x] Khi chưa học Staff Management, người chơi vẫn nhận hint training như hiện tại và không thể bypass bằng Workstation.
- [x] Ở level 2/3, slot nhân viên hợp lệ chỉ là `1..4`; ở level 4 là `1..6`.
- [x] Nếu slot trống đầu tiên chưa có Workstation, nút văn phòng hiển thị hành động mua Workstation thay vì vào thẳng tìm nhân viên.
- [x] Người chơi chọn được WorkstationPreset hợp lệ, thấy giá, thiếu tiền thì không mua được.
- [x] Mua preset trừ tiền bằng cash/cash log bình thường và tạo Workstation cho đúng slot.
- [x] Sau khi slot đã có Workstation, nút cùng vị trí gọi lại luồng tìm nhân viên hiện có.
- [x] Workstation đã mua được vẽ như PC/máy ở slot đó dù chưa có nhân viên, nếu văn phòng hiện tại có asset slot tương ứng.
- [x] Staff search đang chạy vẫn khóa hành động slot tương ứng và không cho mua/sửa máy làm lệch state tìm người.
- [x] Có test cho gate Staff Management, office level slot limit, mua preset đủ/thiếu tiền và chuyển từ buy flow sang hire flow.
- [x] Có smoke test UI tối thiểu cho nút slot trống đầu tiên và nhãn/hành động sau khi mua.

## Blocked by

- Issue 01: Nền Workstation trong Company và save migration

## Implementation notes

Đã đổi flow vị trí trống đầu tiên trong văn phòng thành `mua Workstation -> tìm/tuyển nhân viên`: Staff Management và `maxStaff` vẫn là gate trước, slot hợp lệ vẫn theo level văn phòng, staff search đang chạy khóa đúng slot, và Workstation trống được vẽ bằng asset PC hiện có.

Files created:

- `tests/unit/workstation-hiring-flow.test.js` - test acceptance cho gate Staff Management, giới hạn slot level 2/3/4, mua preset đủ/thiếu tiền, khóa staff search và smoke UI buy-to-hire.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm preset có giá, helper slot hợp lệ, kiểm tra/mua Workstation theo slot, guard staff search/cash/capacity.
- `src/presentation/ui/company/staff.js` - thêm modal mua WorkstationPreset, xử lý thiếu tiền, trừ cash log và sync Workstation occupied sau khi thuê nhân viên.
- `src/presentation/visuals/visuals-manager.js` - đổi nút slot trống đầu tiên sang mua Workstation khi chưa có máy, khóa nút khi đang search và vẽ PC cho Workstation trống.
- `game/defaultBrowser.html` - thêm template dialog `buyWorkstationDialog`.
- `game/css/layout.css` - thêm style tối thiểu cho nút mua Workstation và danh sách preset.
- `game/compressed/codeNw.js` - bundle runtime build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật map runtime sau khi thêm API Workstation/UI mới.
- `.scratch/workstation-system/issues/02-buy-workstation-before-hiring.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 02.

Files deleted:

- Không có.

Verification:

- `npm run lint` - không chạy được vì `package.json` chưa có script `lint`.
- `npm run typecheck` - không chạy được vì `package.json` chưa có script `typecheck`.
- `npm test` - pass, 25 files / 134 tests.
- `npm run verify` - pass.
- `npm run docs:runtime-map:check` - pass.
