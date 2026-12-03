# Kết quả kiểm thử

## Đã kiểm tra cục bộ

- `npm test`: đạt, 1/1 kiểm thử băm mật khẩu.
- `npm audit --omit=dev`: không phát hiện lỗ hổng phụ thuộc production.
- `node --check` cho Worker và Pages Function: đạt; cú pháp inline JavaScript của 10 trang HTML: đạt.
- `npm run db:migrate:local`: thành công, không còn migration chưa áp dụng (đã có 0001–0006).
- Worker `/api/health`: trả 200; CORS cho `https://hdvcomputer.pages.dev`: cho phép; origin ngoài allowlist: trả 403.
- Đã kiểm thử trước đó luồng nhập/bán, idempotency, bán sê-ri trùng, đổi trả, báo giá và chuyển báo giá thành đơn trên D1/Worker local.
- Đã mở trang đăng nhập trong trình duyệt và xác nhận form hiển thị; `git diff --check`: đạt.

## Đã xác minh production

- D1 production `hvdcomputer-db`: migrations 0001–0006 và 13 danh mục mặc định; chưa tạo đơn/sản phẩm kiểm thử production.
- Worker `https://hvdcomputer-api.havandungismeo.workers.dev/api/health`: HTTP 200.
- Pages `https://hdvcomputer.pages.dev/`: HTTP 200; `/api/health` qua proxy Pages: HTTP 200.
- Tài khoản quản trị được tạo và đăng nhập qua Pages API thành công; `GET /api/tai-khoan` trả đúng hồ sơ; đăng xuất thành công.
- Secret khởi tạo `SETUP_SECRET` đã xóa sau khi tạo tài khoản.

## Chưa kiểm thử

- Chưa upload/đọc ảnh thử trên R2 production để tránh lưu dữ liệu kiểm thử; bucket và binding đã xác minh khi deploy.
- Chưa kiểm thử đầy đủ các nghiệp vụ CRUD/giao dịch trên production, xuất/nhập Excel, in PDF/PNG trên các trình duyệt, kiểm thử tải hoặc đánh giá bảo mật toàn diện.
