# Điểm Hook

Tài liệu này cố ý không liệt kê hook cụ thể.

Core đã được tách và comment để tự đọc. Khi cần can thiệp một hành vi, hãy tìm
owner của hành vi đó trong `src/`, đọc quanh luồng liên quan, rồi chọn điểm patch
phù hợp với mod của mình.

## Quy Tắc Chung

- Bắt đầu từ điểm nhỏ và rõ nhất.
- Giữ side effect gốc nếu mod vẫn cần chúng.
- Nếu không đủ sâu, đi lên owner lớn hơn.
- Nếu vẫn không đủ, dùng patch runtime bẩn hơn nhưng cô lập thật kỹ.
- Không copy công thức/hook từ docs; luôn kiểm lại trong source.

## Ranh Giới

Mod thường can thiệp tốt vào tương lai sau khi nó load. Với state đã tạo trước
đó, mod phải tự refresh, rebuild, hoặc chạy lại flow liên quan nếu muốn thay đổi
kết quả.

Local trong closure không expose thì không gán trực tiếp được. Cách xử lý tùy
từng vùng code, nên đọc `src/` thay vì dựa vào danh sách hook cố định.

## Triển Khai

```powershell
npm run mods:deploy
```

Sau khi bật mod trong game, restart game để loader load lại mod.
