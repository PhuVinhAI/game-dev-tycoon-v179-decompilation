# Game Dev Tycoon Core

Ngữ cảnh này mô tả các thuật ngữ gameplay đặc thù của core runtime để tránh trộn lẫn giữa phát triển game, phòng lab và hệ thống công nghệ studio.

## Language

**Hardware lab**:
Phòng lab late-game dùng để phát triển console tùy chỉnh, quản lý ngân sách lab, crew lab và bảo trì console đã phát hành.
_Tránh_: Workstation, Dev PC, máy trạm

**Workstation**:
Máy trạm làm việc của player hoặc nhân viên trong studio; một Workstation mở một vị trí làm việc trong văn phòng và có thể được gán cho một người khi tuyển dụng.
_Tránh_: Hardware lab, HW lab, console hardware

**WorkstationPreset**:
Bộ máy trạm dựng sẵn gồm các HardwarePart mặc định; người chơi mua preset để mở WorkstationSlot rồi có thể nâng từng linh kiện sau. Preset nhân viên trong MVP mở theo cấp văn phòng và năm công nghệ, chưa mở bằng research.
_Tránh_: case trống, platform preset

**Initial Hardware Catalog**:
Vertical slice đầu dùng catalog cỡ vừa, khoảng 40-50 HardwarePart và 8-10 WorkstationPreset để đủ cảm giác tiến hóa công nghệ mà vẫn cân bằng được.
_Tránh_: tiny demo catalog, exhaustive real-world catalog

**Player Workstation Baseline**:
Cấu hình tối thiểu của Workstation slot 0 được nâng theo cấp văn phòng và được xem là nằm trong chi phí chuyển văn phòng; baseline không hạ cấp linh kiện người chơi đã tự nâng cao hơn.
_Tránh_: free upgrade mọi máy, staff auto-upgrade

**WorkstationSlot**:
Vị trí làm việc trong văn phòng được mở bằng cách mua Workstation trước khi tuyển nhân viên vào slot đó. Level 2 và 3 có thể mở slot 1..4; level 4 có thể mở slot 1..6; slot nhân viên chỉ nên hiện sau khi người chơi mở khả năng Staff Management.
_Tránh_: staff slot trần, lab crew slot

**Company Workstations**:
Workstation được lưu theo slot trong Company, không lưu như tài sản của Character; Character chỉ dùng `slot` để tìm Workstation tương ứng.
_Tránh_: character-owned workstation, employee save ownership

**Workstation Save Migration**:
Save cũ không có dữ liệu Workstation được tạo Workstation mặc định cho player và mọi staff hiện có theo cấp văn phòng, không trừ tiền; khi triển khai Workstation cần tăng version save và vẫn load phòng thủ nếu thiếu field.
_Tránh_: paid legacy migration, missing staff workstation

**Workstation Relocation**:
Khi chuyển văn phòng, Workstation nhân viên giữ nguyên theo slot tương ứng; level 4 chỉ mở thêm slot mới 5..6 và không tự nâng máy nhân viên.
_Tránh_: staff auto-upgrade, reset máy khi chuyển văn phòng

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
Mức cấu hình Workstation khuyến nghị cho một dự án, được xác định chủ yếu từ game size và feature đã chọn; requirement được kiểm tra theo từng người đang làm phần việc liên quan thay vì trung bình cả team.
_Tránh_: platform-only requirement, hidden team-average rule

**Hardware Soft Penalty**:
Penalty khi Workstation dưới Project Hardware Requirement làm giảm speed/output và tăng bug, nhưng không chặn người chơi chọn feature hoặc bắt đầu dự án.
_Tránh_: hard gate, feature lock by hardware

**Discontinued HardwarePart**:
Linh kiện đã rời shop theo timeline công nghệ, tương tự platform rời thị trường; Workstation đang dùng linh kiện đó vẫn hoạt động nhưng chịu penalty mạnh khi không đáp ứng requirement hiện đại.
_Tránh_: deleted part, forced replacement

**Hardware Timeline**:
Lịch release/discontinue của HardwarePart theo năm và tháng trong game, độc lập với platform catalog; shop và tin tức công nghệ dùng timeline này để xác định linh kiện đang bán.
_Tránh_: platform-era-only hardware, real-world calendar coupling

**Hardware Timeline News**:
Tin tức công nghệ đơn giản báo linh kiện/preset thế hệ mới mở bán hoặc đời cũ sắp ngừng bán; vertical slice đầu chưa có event giá động, thiếu chip hoặc lỗi driver.
_Tránh_: dynamic market event, driver incident system

**Legacy Hardware In Use**:
Trạng thái Workstation vẫn đang dùng HardwarePart đã ngừng bán; part này không còn mua mới trong shop nhưng vẫn phải load được từ save.
_Tránh_: unavailable save item, removed inventory item

**Active Hardware Shop**:
Cửa hàng linh kiện chỉ bán HardwarePart đang trong timeline bán; HardwarePart đã ngừng bán chỉ hiện qua Workstation hoặc inventory hiện có.
_Tránh_: second-hand market, historical catalog

**Part Replacement Resale**:
Khi thay linh kiện trong Workstation, HardwarePart cũ được tự động bán lại theo giá trị còn lại; vertical slice đầu không có kho linh kiện rời.
_Tránh_: loose part inventory, manual salvage

**Hardware Purchase Cost**:
Mua Workstation hoặc nâng HardwarePart yêu cầu đủ tiền; nâng linh kiện dùng net cost sau khi trừ giá bán lại tự động của part cũ, và không cho mua nếu net cost vượt cash hiện có.
_Tránh_: hardware credit, forced negative cash purchase

**Workstation Maintenance**:
Chi phí duy trì thụ động theo tháng của Workstation và các HardwarePart đang gắn; Workstation có người dùng tính đầy đủ, Workstation trống tính phí giảm, và vertical slice đầu không có nút repair hay hỏng linh kiện ngẫu nhiên.
_Tránh_: active repair system, random part failure

**Trần tuyển dụng**:
Giới hạn số người có thể tuyển theo training và cấp văn phòng; WorkstationSlot mở vị trí làm việc nhưng không thay thế trần tuyển dụng.
_Tránh_: workstation limit, hardware limit

**HardwarePart**:
Một linh kiện có thể mua và gắn vào Workstation, ví dụ CPU, RAM, GPU hoặc Storage.
_Tránh_: Platform, research item, lab project

**Real Hardware Naming**:
HardwarePart có thể dùng tên hãng và model phần cứng thật cho bản local-only của người chơi; chỉ số performance/reliability/maintenance là gameplay stat cân bằng riêng, không phải benchmark thật tuyệt đối.
_Tránh_: fake-only hardware names, logo requirement, benchmark-locked balance

**Cửa hàng linh kiện**:
Màn hình hoặc luồng mua bán HardwarePart cho Workstation của studio.
_Tránh_: Platform shop, lab project menu

**Workstation UI Entry**:
Luồng mở UI Workstation từ slot trống trong văn phòng hoặc từ nhân viên/PC hiện có; vertical slice đầu chưa cần mục menu chính riêng cho Cửa hàng linh kiện.
_Tránh_: main-menu-only shop, hidden staff-list-only flow

**TAG_Mod-style Workstation Core UI**:
UI Workstation là UI core duy nhất và dùng visual language của TAG_Mod ngay từ đầu, nhưng được triển khai bằng CSS/class/asset riêng trong core. TAG_Mod không phải dependency của gameplay Workstation và chỉ cần chỉnh khi override hiện có làm vỡ hoặc che sai UI Workstation.
_Tránh_: two-track placeholder/skin UI, mod-loader-dependent core UI, tagMod namespace coupling

**Core Workstation Icons**:
Icon Workstation dùng SVG tĩnh nằm trong core, ưu tiên copy từ Lucide vào thư mục asset core; không load Lucide framework/runtime và không lấy icon trực tiếp từ TAG_Mod.
_Tránh_: React/Vue Lucide runtime, node_modules runtime path, TAG_Mod icon dependency

## Flagged Ambiguities

**Hardware**:
Trong code hiện tại, "Hardware lab" đã có nghĩa rõ là phòng lab phát triển console. Khi nói về nâng cấp máy đang sử dụng, dùng "Workstation" hoặc "HardwarePart" để tránh nhầm với Hardware lab.

## Example Dialogue

Dev: "Tính năng mới có nâng cấp Hardware lab không?"

Domain expert: "Không. Hardware lab vẫn là phòng làm console. Tính năng mới nâng cấp Workstation của từng người trong studio."

Dev: "Vậy CPU mới là gì trong domain?"

Domain expert: "CPU là một HardwarePart, được mua ở Cửa hàng linh kiện và gắn vào Workstation."
