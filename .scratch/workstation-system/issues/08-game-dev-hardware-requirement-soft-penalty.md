# Issue 08: Project Hardware Requirement và soft penalty trong phát triển game

Status: done
Type: AFK
User stories covered: 18, 19, 20, 21, 22, 23, 24, 25, 33

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Thêm Project Hardware Requirement cho phát triển game và áp soft penalty theo từng staff member đang làm việc. Requirement dựa chủ yếu vào game size và feature đã chọn; nếu Workstation yếu hoặc dùng part legacy quá lỗi thời, nhân vật đó làm chậm hơn, tạo ít output hơn và có áp lực bug cao hơn, nhưng người chơi vẫn được bắt đầu dự án.

Lát cắt này chỉ áp dụng cho game development path, bao gồm stage focus, selected features và bug pressure trong lúc dev.

## Acceptance criteria

- [x] Requirement được tính từ game size và selected features theo quy tắc cân bằng rõ ràng.
- [x] Feature selection hoặc project UI hiển thị cảnh báo nếu staff/Workstation có rủi ro underpowered.
- [x] Cảnh báo không khóa nút bắt đầu dự án hoặc không khóa chọn feature.
- [x] Penalty được kiểm tra theo từng staff member đang làm work item liên quan.
- [x] Workstation yếu làm giảm tốc độ/progress hiệu dụng của nhân vật đó.
- [x] Workstation yếu làm giảm output design/technology/research liên quan của nhân vật đó trong game development.
- [x] Workstation yếu hoặc legacy outdated làm tăng bug pressure.
- [x] Team average không được che mất một máy quá yếu.
- [x] Staff skill, workload, boost và feature responsibility vẫn còn tác dụng; Workstation không thay thế các hệ thống này.
- [x] Có test cho requirement theo size/feature, không hard-gate, penalty per-staff, output thấp hơn và bug pressure cao hơn.

## Blocked by

- Issue 04: Nâng cấp CPU/RAM/GPU/Storage với net cost và auto-resell
- Issue 05: Hardware Timeline, shop active/discontinued và tin tức công nghệ

## Implementation notes

Issue 08 hoàn tất Project Hardware Requirement và soft penalty cho game development: requirement lấy nền từ game size, cộng thêm nhu cầu theo selected/current features, so sánh theo từng staff member và work item thay vì team average. Workstation thiếu tier hoặc part legacy discontinued quá xa requirement sẽ giảm progress/output D/T/R của nhân vật đó và tăng bug pressure, nhưng UI chỉ cảnh báo rủi ro chứ không khóa chọn feature hoặc bắt đầu dự án.

Files created:

- `tests/unit/workstation-project-soft-penalty.test.js` - test acceptance cho requirement theo size/feature, cảnh báo không hard-gate, penalty per-staff, output/progress thấp hơn, bug pressure cao hơn và skill vẫn còn tác dụng.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm Project Hardware Requirement, trọng số feature/work item, status per-staff, modifier soft penalty và cảnh báo Workstation underpowered.
- `src/domain/models/character.js` - áp modifier Workstation vào game development path: progress, output design/technology/research, bug fixing và bug pressure theo từng nhân vật.
- `src/presentation/ui/develop/features.js` - thêm helper cập nhật cảnh báo Workstation trong stage feature selection khi người chơi đổi feature/focus.
- `src/presentation/ui/develop/game-definition.js` - thêm fallback helper và hiển thị cảnh báo Workstation trong màn feature selection của game definition.
- `game/defaultBrowser.html` - thêm placeholder `.workstationProjectWarning` cho game definition và stage feature dialog.
- `game/css/layout.css` - thêm style cảnh báo Workstation trong project UI.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map cho API/UI Workstation mới.
- `.scratch/workstation-system/issues/08-game-dev-hardware-requirement-soft-penalty.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 08.

Files deleted:

- Không có.
