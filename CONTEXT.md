# Tech Industry Tycoon Core

Ngữ cảnh này mô tả các thuật ngữ gameplay đặc thù của core runtime để tránh trộn lẫn giữa phát triển game, phòng lab và hệ thống công nghệ studio.

## Language

**WorkstationChassis**:
Khung máy trạm quyết định số slot linh kiện và tier tối đa có thể gắn; khi mua Chassis sẽ đi kèm một WorkstationPreset linh kiện khởi điểm. Chassis Basic có 4 slot (1 CPU, 1 RAM, 1 GPU, 1 Storage), Chassis mạnh hơn mở rộng thêm slot RAM/GPU/Storage và có thể có 2 CPU; tier tối đa tăng dần từ 1 (Basic) đến 12 (Modern Studio).
_Tránh_: motherboard, case, preset-as-chassis

**Hardware lab**:
Phòng lab late-game dùng để phát triển console tùy chỉnh, quản lý ngân sách lab, crew lab và bảo trì console đã phát hành.
_Tránh_: Workstation, Dev PC, máy trạm

**Workstation**:
Máy trạm làm việc của player hoặc nhân viên trong studio; một Workstation mở một vị trí làm việc trong văn phòng và có thể được gán cho một người khi tuyển dụng.
_Tránh_: Hardware lab, HW lab, console hardware

**WorkstationPreset**:
Bộ linh kiện HardwarePart mặc định đi kèm khi mua một WorkstationChassis; linh kiện trong preset nằm ở tier tối đa mà Chassis cho phép. Preset cố định theo Chassis, không đổi theo năm. Chassis cao cấp không yêu cầu research riêng, chỉ unlock theo cấp văn phòng và timeline. Người chơi mua Chassis để mở WorkstationSlot rồi có thể nâng từng linh kiện sau, nhưng không vượt tier tối đa của Chassis.
_Tránh_: case trống, platform preset, research-locked chassis

**Initial Hardware Catalog**:
Vertical slice đầu dùng catalog cỡ vừa, khoảng 40-50 HardwarePart và 8-10 WorkstationPreset để đủ cảm giác tiến hóa công nghệ mà vẫn cân bằng được.
_Tránh_: tiny demo catalog, exhaustive real-world catalog

**Player Workstation Baseline**:
Cấu hình tối thiểu của Workstation slot 0 được nâng theo cấp văn phòng: Chassis được nâng lên mức tương ứng (nếu Chassis đó đã active theo timeline) và linh kiện cũ của người chơi được giữ nguyên; baseline không hạ cấp linh kiện người chơi đã tự nâng cao hơn.
_Tránh_: free upgrade mọi máy, staff auto-upgrade, free part upgrade on relocation

**WorkstationSlot**:
Vị trí làm việc trong văn phòng được mở bằng cách mua Workstation trước khi tuyển nhân viên vào slot đó. Level 2 và 3 có thể mở slot 1..4; level 4 có thể mở slot 1..6; slot nhân viên chỉ nên hiện sau khi người chơi mở khả năng Staff Management.
_Tránh_: staff slot trần, lab crew slot

**Company Workstations**:
Workstation được lưu theo slot trong Company, không lưu như tài sản của Character; Character chỉ dùng `slot` để tìm Workstation tương ứng.
_Tránh_: character-owned workstation, employee save ownership

**Workstation Save Migration**:
Save cũ không có dữ liệu Workstation được tạo Workstation mặc định cho player và mọi staff hiện có theo cấp văn phòng, không trừ tiền. Save đã có dữ liệu preset-only được map sang Chassis + Preset mới qua bảng mapping `presetId → chassisId`; khi triển khai Workstation cần tăng version save và vẫn load phòng thủ nếu thiếu field.
_Tránh_: paid legacy migration, missing staff workstation, lost preset data

**Workstation Relocation**:
Khi chuyển văn phòng, Workstation của player và nhân viên đang có sẵn được tự động nâng Chassis lên mức baseline tương ứng (nếu Chassis mới cao hơn Chassis hiện tại); level 4 chỉ mở thêm slot mới 5..6. Người chơi không thể thay Chassis yếu hơn Chassis hiện tại; chỉ cho phép nâng cấp hoặc cùng tier. Chassis cũ khi nâng được resale 50% giá khung.
_Tránh_: reset máy khi chuyển văn phòng, free part upgrade on relocation, downgrade chassis

**Vacant Workstation**:
Workstation đã mua vẫn ở lại slot khi nhân viên bị sa thải; slot đó có thể tuyển người mới mà không cần mua lại máy.
_Tránh_: auto-sell on fire, employee-owned workstation

**Vacant Workstation Resale**:
Workstation trống có thể bán lại để thu hồi giá trị còn lại và đóng slot; không bán được slot 0 của player, máy đang có nhân viên hoặc slot đang tìm nhân viên.
_Tránh_: selling occupied workstation, player workstation sale

**Workstation Effect**:
Tác động đầy đủ của cấu hình Workstation lên năng suất, điểm tạo ra, độ ổn định và khả năng đáp ứng yêu cầu dự án; hiệu ứng này bổ trợ nhưng không thay thế kỹ năng nhân viên.
_Tránh_: skill replacement, cosmetic-only workstation

**Workstation-Affected Activity**:
Workstation ảnh hưởng phát triển game, tạo engine và research; Workstation không ảnh hưởng training, vacation hoặc idle.
_Tránh_: training speed bonus, vacation modifier

**Full Workstation Effects**:
Phạm vi hiệu ứng Workstation trong vertical slice đầu gồm speed, output, stability/bugs và project requirement; chưa bao gồm socket/mainboard, PSU/cooling, driver bug hoặc hỏng linh kiện ngẫu nhiên.
_Tránh_: PC building simulator, cosmetic MVP

**Project Hardware Requirement**:
Mức cấu hình Workstation khuyến nghị cho một dự án, được xác định từ game size và feature đã chọn; requirement cơ bản cho Large/AAA được hạ xuống để khớp timeline Chassis, và hệ số feature bonus trong tính toán requirement được giảm. Requirement được kiểm tra theo từng người đang làm phần việc liên quan thay vì trung bình cả team.
_Tránh_: platform-only requirement, hidden team-average rule

**Hardware Soft Penalty**:
Penalty khi Workstation dưới Project Hardware Requirement làm giảm speed/output và tăng bug; công thức giữ nguyên hệ số hiện tại (speed −0.08, output −0.10, bug ×0.25 mỗi điểm deficit). Requirement tính theo tổng tier của từng category trên toàn bộ slot của Chassis. Penalty không chặn người chơi chọn feature hoặc bắt đầu dự án.
_Tránh_: hard gate, feature lock by hardware

**Discontinued HardwarePart**:
Linh kiện đã rời shop theo timeline công nghệ, tương tự platform rời thị trường; Workstation đang dùng linh kiện đó vẫn hoạt động nhưng chịu penalty mạnh khi không đáp ứng requirement hiện đại.
_Tránh_: deleted part, forced replacement

**Hardware Timeline**:
Lịch release/discontinue của HardwarePart theo năm và tháng trong game, độc lập với platform catalog; shop và tin tức công nghệ dùng timeline này để xác định linh kiện đang bán.
_Tránh_: platform-era-only hardware, real-world calendar coupling

**Hardware Timeline News**:
Tin tức công nghệ đơn giản đã có sẵn trong core qua `WorkstationService.getTimelineNewsEvents`; sẽ mở rộng để báo khi Chassis mới active, linh kiện/preset thế hệ mới mở bán hoặc đời cũ sắp ngừng bán. Vertical slice đầu chưa có event giá động, thiếu chip hoặc lỗi driver.
_Tránh_: dynamic market event, driver incident system

**Legacy Hardware In Use**:
Trạng thái Workstation vẫn đang dùng HardwarePart đã ngừng bán; part này không còn mua mới trong shop nhưng vẫn phải load được từ save.
_Tránh_: unavailable save item, removed inventory item

**Active Hardware Shop**:
Cửa hàng linh kiện chỉ bán HardwarePart đang trong timeline bán; HardwarePart đã ngừng bán chỉ hiện qua Workstation hoặc inventory hiện có.
_Tránh_: second-hand market, historical catalog

**Part Replacement Resale**:
Khi thay linh kiện trong Workstation, HardwarePart cũ được tự động bán lại theo giá trị còn lại; vertical slice đầu không có kho linh kiện rời. Người chơi chỉ mua linh kiện rời để lắp ngay vào slot trống hoặc thay slot đang có, không mua để cất kho.
_Tránh_: loose part inventory, manual salvage

**Hardware Purchase Cost**:
Mua Workstation hoặc nâng HardwarePart yêu cầu đủ tiền; nâng linh kiện dùng net cost sau khi trừ giá bán lại tự động của part cũ, và không cho mua nếu net cost vượt cash hiện có.
_Tránh_: hardware credit, forced negative cash purchase

**Workstation Maintenance**:
Chi phí duy trì thụ động theo tháng của WorkstationChassis và các HardwarePart đang gắn; slot linh kiện trống không tốn maintenance. Bảo trì linh kiện được giảm 25% so với thiết kế cũ để cân bằng với số slot nhiều hơn của Chassis mới. Workstation có người dùng tính đầy đủ, Workstation trống tính phí giảm, và vertical slice đầu không có nút repair hay hỏng linh kiện ngẫu nhiên.
_Tránh_: active repair system, random part failure

**Trần tuyển dụng**:
Giới hạn số người có thể tuyển theo training và cấp văn phòng; WorkstationSlot mở vị trí làm việc nhưng không thay thế trần tuyển dụng.
_Tránh_: workstation limit, hardware limit

**HardwareVendor**:
Hãng sản xuất linh kiện thật được nhóm trong Cửa hàng linh kiện, ví dụ Intel, AMD, NVIDIA, Kingston; mỗi tab category (CPU/RAM/GPU/Storage) chứa các sub-tab hoặc nhóm theo vendor.
_Tránh_: platform company, supplier

**HardwarePart**:
Một linh kiện có thể mua và gắn vào Workstation, ví dụ CPU, RAM, GPU hoặc Storage; catalog đại diện nổi tiếng từ 1982–2020, khoảng 70–90 part thay vì exhaustive. Mỗi HardwarePart có field `tier` rõ ràng để lọc shop, kiểm tra max tier của Chassis và tính Project Hardware Requirement.
_Tránh_: Platform, research item, lab project

**Real Hardware Naming**:
HardwarePart có thể dùng tên hãng và model phần cứng thật cho bản local-only của người chơi; chỉ số performance/reliability/maintenance là gameplay stat cân bằng riêng, không phải benchmark thật tuyệt đối.
_Tránh_: fake-only hardware names, logo requirement, benchmark-locked balance

**Cửa hàng linh kiện**:
Màn hình mua bán HardwarePart cho Workstation của studio; layout gồm tab ngang theo category (CPU/RAM/GPU/Storage) và tab dọc theo HardwareVendor trong mỗi category.
_Tránh_: Platform shop, lab project menu

**Workstation UI Entry**:
Luồng mở UI Workstation từ slot trống trong văn phòng hoặc từ nhân viên/PC hiện có; vertical slice đầu chưa cần mục menu chính riêng cho Cửa hàng linh kiện. Màn hình chọn dự án hiển thị readiness indicator cho player workstation (slot 0) bằng màu xanh/vàng/đỏ dựa trên Project Hardware Requirement.
_Tránh_: main-menu-only shop, hidden staff-list-only flow

**Core Workstation UI**:
UI Workstation là UI core duy nhất và dùng hệ UI có sẵn của core; thiết kế UI cơ bản đã được mô tả trong PRD `.scratch/workstation-system/PRD.md` (Issues 01–09). Redesign Chassis/Preset sẽ tái sử dụng dialog, slot list, detail panel, icon tĩnh và CSS namespace hiện có, chỉ điều chỉnh để phân biệt Chassis và Preset. UI không phụ thuộc mod loader, trạng thái bật/tắt mod hoặc bất kỳ asset/runtime nào từ mod.
_Tránh_: two-track placeholder/skin UI, mod-dependent core UI, external mod UI style

**Core Workstation Icons**:
Icon Workstation dùng SVG tĩnh nằm trong core, ưu tiên copy từ Lucide vào thư mục asset core; không load Lucide framework/runtime và không lấy icon trực tiếp từ mod.
_Tránh_: React/Vue Lucide runtime, node_modules runtime path, mod icon dependency

## Flagged Ambiguities

**Hardware**:
Trong code hiện tại, "Hardware lab" đã có nghĩa rõ là phòng lab phát triển console. Khi nói về nâng cấp máy đang sử dụng, dùng "Workstation" hoặc "HardwarePart" để tránh nhầm với Hardware lab.

## Example Dialogue

Dev: "Tính năng mới có nâng cấp Hardware lab không?"

Domain expert: "Không. Hardware lab vẫn là phòng làm console. Tính năng mới nâng cấp Workstation của từng người trong studio."

Dev: "Vậy CPU mới là gì trong domain?"

Domain expert: "CPU là một HardwarePart, được mua ở Cửa hàng linh kiện và gắn vào Workstation."
