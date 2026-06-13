# Issue Tracker: Local Markdown

Issue, PRD và ticket triển khai của repo này được lưu bằng markdown trong `.scratch/`.

## Quy ước

- Mỗi feature có một thư mục: `.scratch/<feature-slug>/`.
- PRD của feature nằm ở `.scratch/<feature-slug>/PRD.md`.
- Issue triển khai nằm ở `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, đánh số từ `01`.
- Trạng thái triage được ghi bằng dòng `Status:` gần đầu file; xem `docs/agents/triage-labels.md` để biết tên nhãn.
- Nếu cần ghi lịch sử trao đổi, thêm vào cuối file dưới heading `## Comments`.

## Khi skill nói "publish to the issue tracker"

Tạo file markdown mới dưới `.scratch/<feature-slug>/`, tạo thư mục nếu chưa có.

## Khi skill nói "fetch the relevant ticket"

Đọc file markdown được nhắc tới bằng đường dẫn hoặc số issue mà người dùng cung cấp.
