# HVDComputer

Hệ thống quản lý cửa hàng linh kiện máy tính cũ và mới. Repository này gồm ứng dụng HVDComputer và một playbook Markdown có thể tái sử dụng để khởi động dự án website khác.

## Ứng dụng

- Frontend: HTML/CSS/JavaScript thuần, Cloudflare Pages.
- Backend: REST API trên Cloudflare Workers.
- Database: Cloudflare D1; lưu ảnh bằng Cloudflare R2.
- Cấu hình/mã nguồn ứng dụng ở [`HVDComputer/`](./HVDComputer/).
- Production URL được ghi nhận: [Website](https://hdvcomputer.pages.dev) · [Worker API](https://hvdcomputer-api.havandungismeo.workers.dev).

Đọc [Yêu cầu HVDComputer](./docs/YEU_CAU.md), [API](./docs/API.md), [cơ sở dữ liệu](./docs/CO_SO_DU_LIEU.md), [kết quả kiểm thử](./docs/KIEM_THU.md) và [triển khai HVDComputer](./docs/TRIEN_KHAI.md). Trạng thái production thay đổi theo thời gian; kiểm tra deployment record và health trước khi dựa vào.

## Website Development Playbook

- Bắt đầu dự án mới: [START_NEW_PROJECT.md](./START_NEW_PROJECT.md).
- Quy trình 10 giai đoạn: [docs/MASTER_WORKFLOW.md](./docs/MASTER_WORKFLOW.md).
- Tài liệu kỹ thuật: [kiến trúc](./docs/PROJECT_ARCHITECTURE.md), [phát triển](./docs/DEVELOPMENT_GUIDE.md), [UI/UX](./docs/UI_UX_GUIDELINES.md), [database](./docs/DATABASE_GUIDE.md), [bảo mật](./docs/SECURITY_GUIDE.md), [triển khai](./docs/DEPLOYMENT_GUIDE.md).
- [SKILLS.md](./docs/SKILLS.md) phân biệt SKILL đã xác minh (hiện chưa có bằng chứng về SKILL cụ thể đã dùng) với các đề xuất.
- [Checklist kiểm thử dùng chung](./docs/TEST_CHECKLIST.md) khác với checklist tám trang HVDComputer ở [`TEST_CHECKLIST.md`](./TEST_CHECKLIST.md).
- Bài học và mức bằng chứng: [docs/LESSONS_LEARNED.md](./docs/LESSONS_LEARNED.md).
- Template khởi đầu: [`templates/`](./templates/).

Quy tắc chung trong playbook không thay thế yêu cầu riêng của dự án, approval Production, license tài sản hay quyền truy cập môi trường.
