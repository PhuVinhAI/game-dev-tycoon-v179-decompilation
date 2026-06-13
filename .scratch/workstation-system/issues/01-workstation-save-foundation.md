# Issue 01: Nền Workstation trong Company và save migration

Status: ready-for-agent
Type: AFK
User stories covered: 2, 46, 47, 48, 53, 54

## Parent

`.scratch/workstation-system/PRD.md`

## What to build

Tạo lát cắt nền cho Workstation trong core: ván mới có Workstation slot `0` cho player, save/load giữ được Workstation theo slot trong Company, và save cũ được migrate để player cùng mọi staff hiện có có Workstation hợp lệ mà không bị trừ tiền.

Lát cắt này chưa cần UI mua bán đầy đủ. Mục tiêu là đặt format dữ liệu, helper/service tối thiểu và migration đủ chắc để các issue sau có thể dựa vào.

## Acceptance criteria

- [ ] Ván mới luôn có Workstation slot `0` cho player.
- [ ] Workstation được lưu theo slot trong Company, không lưu như tài sản của Character.
- [ ] Save/load round-trip giữ nguyên Workstation, part đang gắn, trạng thái vacant/occupied theo slot và dữ liệu cần thiết cho issue sau.
- [ ] Save cũ không có Workstation được migrate lên version save mới và tạo Workstation mặc định cho player cùng staff hiện có.
- [ ] Migration không trừ tiền, không đổi salary/stat/staff slot hiện có và không làm mất dữ liệu staff.
- [ ] Load phòng thủ khi thiếu field Workstation hoặc thiếu part id bằng cách rơi về preset/part mặc định hợp lệ.
- [ ] Runtime code giữ kiểu legacy global script hiện có, không dùng ESM hoặc syntax runtime hiện đại.
- [ ] Có test hành vi cho ván mới, save/load mới, migration save cũ và dữ liệu thiếu field.
- [ ] Nếu thêm file runtime mới, load order và runtime source map được cập nhật theo quy trình repo.

## Blocked by

None - can start immediately
