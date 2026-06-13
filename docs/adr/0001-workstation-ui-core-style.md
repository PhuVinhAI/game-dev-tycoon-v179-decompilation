# Workstation UI nằm trong core theo style TAG_Mod

Workstation là tính năng core nên gameplay và UI chính của nó không được phụ thuộc vào mod loader, trạng thái bật/tắt TAG_Mod hoặc global `tagMod`. UI Workstation được triển khai trong core với visual language giống TAG_Mod và dùng SVG tĩnh nằm trong asset core; TAG_Mod chỉ cần chỉnh nếu override hiện có làm vỡ hoặc che sai UI Workstation.
