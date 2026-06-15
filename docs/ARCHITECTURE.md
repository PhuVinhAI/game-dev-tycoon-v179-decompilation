# Kiến Trúc

Repo này mô tả core Game Dev Tycoon ở mức đủ để định hướng mod thường. Chi tiết
kiến trúc thật nằm trong `src/`, không nằm trong docs.

## Mô Hình Runtime

Game chạy core trước, rồi mod bridge, rồi các mod đã bật. Vì vậy mod thường làm
việc với runtime đã tồn tại. Những gì đã chạy xong trong quá khứ không tự đổi
ngược lại, trừ khi mod dựng lại hoặc chạy lại phần state liên quan.

## Cách Đọc Source

- Folder chỉ giúp người đọc định vị khu vực.
- Thứ tự chạy thật nằm trong `build/parts.json`.
- Comment trong từng file giải thích vai trò, phụ thuộc, quirk và điểm cần giữ
  nguyên.
- Nếu docs không nói đủ, đọc source. Đó là chủ đích của repo này.

## Dữ Liệu Và Tương Thích

Save data, public property, key string và API gốc là phần cần cẩn thận nhất. Mod
nên giữ dữ liệu riêng, migrate có kiểm soát, và không đổi format gốc nếu chỉ
đang viết mod thường.

## Tham Chiếu Game Gốc

`game-reference/` là bản copy nhỏ từ game gốc để đối chiếu loader, API, style và
thư viện. Nội dung trong đó giữ gần upstream, không biến thành tài liệu hướng
dẫn chi tiết.

## Build

`npm run build -- --no-deploy` dùng để kiểm tra source readable còn nối lại
được. Đây là công cụ sanity check cho repo, không phải workflow bắt buộc khi
viết mod thường.
