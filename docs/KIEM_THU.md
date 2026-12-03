# Kết quả kiểm thử

## Đã kiểm tra cục bộ

- `npm test`: đạt, 1/1 kiểm thử băm mật khẩu.
- `npm audit --omit=dev`: không phát hiện lỗ hổng phụ thuộc production.
- `node --check` cho Worker và Pages Function: đạt; cú pháp inline JavaScript của 10 trang HTML: đạt.
- `npm run db:migrate:local`: thành công, không còn migration chưa áp dụng (đã có 0001–0006).
- Worker `/api/health`: trả 200; CORS cho `https://hdvcomputer.pages.dev`: cho phép; origin ngoài allowlist: trả 403.
- Đã kiểm thử trước đó luồng nhập/bán, idempotency, bán sê-ri trùng, đổi trả, báo giá và chuyển báo giá thành đơn trên D1/Worker local.
- Đã mở trang đăng nhập trong trình duyệt và xác nhận form hiển thị; `git diff --check`: đạt.

## Chưa kiểm thử hoặc còn chờ

- Chưa xác minh thao tác upload/đọc ảnh trên R2 production, deployment Pages/Worker, hoặc quy trình xuất/nhập Excel, in PDF/PNG trên các trình duyệt thực.
- Chưa chạy kiểm thử tải hay đánh giá bảo mật toàn diện.
- Cloudflare chưa xác thực trong môi trường này; D1 ID và Worker URL còn là placeholder. Không có deployment production.
