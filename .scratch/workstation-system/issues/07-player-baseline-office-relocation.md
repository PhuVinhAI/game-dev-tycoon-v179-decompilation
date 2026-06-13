# Issue 07: Player Workstation Baseline theo cấp văn phòng

Status: ready-for-agent
Type: AFK
User stories covered: 43, 44, 45

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Khi chuyển văn phòng, Workstation slot `0` của player được nâng lên baseline tối thiểu phù hợp cấp phòng mới và xem như nằm trong chi phí relocation. Baseline không được hạ cấp part mà người chơi đã tự nâng cao hơn, và không tự nâng staff Workstation.

Lát cắt này nối Workstation với các mốc office level hiện có mà không đổi điều kiện chuyển văn phòng.

## Acceptance criteria

- [ ] Level 1 tạo player Workstation baseline khởi điểm.
- [ ] Chuyển lên level 2 áp baseline player phù hợp level 2.
- [ ] Chuyển lên level 3 áp baseline player phù hợp level 3.
- [ ] Chuyển lên level 4 áp baseline player phù hợp level 4.
- [ ] Nếu player đã nâng part tốt hơn baseline mới, part đó không bị downgrade.
- [ ] Staff Workstation giữ nguyên khi chuyển level 2/3/4.
- [ ] Level 4 chỉ mở khả năng slot `5..6`; không tự tạo hoặc tự nâng máy staff ở slot mới.
- [ ] Save mốc level sau relocation chứa player baseline đã cập nhật.
- [ ] Có test cho từng relocation, chống downgrade và staff không auto-upgrade.

## Blocked by

- Issue 01: Nền Workstation trong Company và save migration
