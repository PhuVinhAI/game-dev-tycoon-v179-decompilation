# Issue 08: Project Hardware Requirement và soft penalty trong phát triển game

Status: ready-for-agent
Type: AFK
User stories covered: 18, 19, 20, 21, 22, 23, 24, 25, 33

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Thêm Project Hardware Requirement cho phát triển game và áp soft penalty theo từng staff member đang làm việc. Requirement dựa chủ yếu vào game size và feature đã chọn; nếu Workstation yếu hoặc dùng part legacy quá lỗi thời, nhân vật đó làm chậm hơn, tạo ít output hơn và có áp lực bug cao hơn, nhưng người chơi vẫn được bắt đầu dự án.

Lát cắt này chỉ áp dụng cho game development path, bao gồm stage focus, selected features và bug pressure trong lúc dev.

## Acceptance criteria

- [ ] Requirement được tính từ game size và selected features theo quy tắc cân bằng rõ ràng.
- [ ] Feature selection hoặc project UI hiển thị cảnh báo nếu staff/Workstation có rủi ro underpowered.
- [ ] Cảnh báo không khóa nút bắt đầu dự án hoặc không khóa chọn feature.
- [ ] Penalty được kiểm tra theo từng staff member đang làm work item liên quan.
- [ ] Workstation yếu làm giảm tốc độ/progress hiệu dụng của nhân vật đó.
- [ ] Workstation yếu làm giảm output design/technology/research liên quan của nhân vật đó trong game development.
- [ ] Workstation yếu hoặc legacy outdated làm tăng bug pressure.
- [ ] Team average không được che mất một máy quá yếu.
- [ ] Staff skill, workload, boost và feature responsibility vẫn còn tác dụng; Workstation không thay thế các hệ thống này.
- [ ] Có test cho requirement theo size/feature, không hard-gate, penalty per-staff, output thấp hơn và bug pressure cao hơn.

## Blocked by

- Issue 04: Nâng cấp CPU/RAM/GPU/Storage với net cost và auto-resell
- Issue 05: Hardware Timeline, shop active/discontinued và tin tức công nghệ
