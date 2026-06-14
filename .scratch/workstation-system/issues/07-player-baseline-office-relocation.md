# Issue 07: Player Workstation Baseline theo cấp văn phòng

Status: done
Type: AFK
User stories covered: 43, 44, 45

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Khi chuyển văn phòng, Workstation slot `0` của player được nâng lên baseline tối thiểu phù hợp cấp phòng mới và xem như nằm trong chi phí relocation. Baseline không được hạ cấp part mà người chơi đã tự nâng cao hơn, và không tự nâng staff Workstation.

Lát cắt này nối Workstation với các mốc office level hiện có mà không đổi điều kiện chuyển văn phòng.

## Acceptance criteria

- [x] Level 1 tạo player Workstation baseline khởi điểm.
- [x] Chuyển lên level 2 áp baseline player phù hợp level 2.
- [x] Chuyển lên level 3 áp baseline player phù hợp level 3.
- [x] Chuyển lên level 4 áp baseline player phù hợp level 4.
- [x] Nếu player đã nâng part tốt hơn baseline mới, part đó không bị downgrade.
- [x] Staff Workstation giữ nguyên khi chuyển level 2/3/4.
- [x] Level 4 chỉ mở khả năng slot `5..6`; không tự tạo hoặc tự nâng máy staff ở slot mới.
- [x] Save mốc level sau relocation chứa player baseline đã cập nhật.
- [x] Có test cho từng relocation, chống downgrade và staff không auto-upgrade.

## Blocked by

- Issue 01: Nền Workstation trong Company và save migration

## Implementation notes

Hoàn tất baseline Workstation của player theo cấp văn phòng: ván mới vẫn có slot `0` baseline level 1, khi chuyển lên level 2/3/4 thì slot `0` được nâng tối thiểu theo preset baseline tương ứng và được áp trước khi lưu mốc `L2`/`L3`/`L4`. Logic baseline chỉ nâng part yếu hơn, giữ nguyên part player đã nâng mạnh hơn, không đụng Workstation staff hiện có và không tự tạo slot staff `5..6` khi lên level 4.

Files created:

- `tests/unit/workstation-office-relocation.test.js` - test acceptance cho baseline level 1, relocation level 2/3/4, save mốc relocation, chống downgrade và staff không auto-upgrade.

Files modified:

- `src/domain/workstation/workstation-service.js` - thêm baseline preset theo cấp văn phòng và API `applyPlayerBaselineForLevel` để nâng slot player tối thiểu mà không downgrade part mạnh hơn.
- `src/domain/content/decisions/milestones.js` - áp player baseline trong các completion chuyển văn phòng level 2/3/4 trước khi lưu save mốc level.
- `game/compressed/codeNw.js` - bundle runtime được build lại từ source.
- `docs/RUNTIME_SOURCE_MAP.md` - cập nhật runtime source map sau khi thêm API Workstation và dependency relocation mới.
- `.scratch/workstation-system/issues/07-player-baseline-office-relocation.md` - cập nhật trạng thái, checklist và ghi chú triển khai issue.
- `.scratch/workstation-system/PRD.md` - bổ sung ghi chú triển khai PRD cho Issue 07.

Files deleted:

- Không có.
