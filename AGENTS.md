# Quy tắc làm việc trong repo

- Luôn viết tiếng Việt có dấu trong câu trả lời, tài liệu, checklist, comment mới và hướng dẫn sử dụng.
- Không viết tiếng Việt không dấu để né lỗi terminal hoặc lỗi patch. Nếu công cụ hiển thị mojibake, vẫn phải ghi nội dung UTF-8 có dấu vào file.
- Tất cả file text mới phải dùng UTF-8.
- Khi cần sửa tài liệu tiếng Việt, kiểm tra lại bằng `Select-String` hoặc `node` đọc UTF-8 để chắc chắn nội dung lưu đúng dấu.
- Dự án đang phát triển trực tiếp trên core hiện tại. Test mới đặt trong `tests/` và bám hành vi core/runtime mong muốn.
