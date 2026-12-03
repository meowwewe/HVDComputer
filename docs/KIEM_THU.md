# Kết quả kiểm thử

## Đã kiểm tra cục bộ

- `npm test`: đạt, 10/10 kiểm thử helper, CORS và băm mật khẩu.
- `npm audit --omit=dev`: không phát hiện lỗ hổng phụ thuộc production.
- `node --check` cho Worker và Pages Function: đạt; cú pháp inline JavaScript của 11 trang HTML: đạt.
- `npm run db:migrate:local`: thành công, không còn migration chưa áp dụng (đã có 0001–0006).
- Worker `/api/health`: trả 200; CORS cho `https://hdvcomputer.pages.dev`: cho phép; origin ngoài allowlist: trả 403.
- Đã kiểm thử trước đó luồng nhập/bán, idempotency, bán sê-ri trùng, đổi trả, báo giá và chuyển báo giá thành đơn trên D1/Worker local.
- Đã mở trang đăng nhập trong trình duyệt và xác nhận form hiển thị; `git diff --check`: đạt.

## Kiểm thử bổ sung cho tra cứu và nhập sản phẩm

- Áp dụng migrations 0001–0006 trên một D1 local cô lập; không dùng dữ liệu production.
- `npm test`: đạt, 10/10; `node --check backend/src/index.js`, cú pháp inline JavaScript 11 trang HTML, `git diff --check` và `wrangler deploy --dry-run`: đạt.
- Worker/D1/R2 local: tạo sản phẩm mới qua phiếu nhập, upload ảnh thử và liên kết ảnh, tăng tồn lô, kiểm tra thống kê/chi tiết/lịch sử; tạo sản phẩm hàng cũ có sê-ri và phân bổ chi phí phát sinh vào giá vốn cá thể.
- Nhập thêm cá thể sê-ri vào sản phẩm có sẵn; xác nhận tồn cá thể/lô và giá vốn bình quân; gửi lại cùng `Idempotency-Key` không tăng tồn lần hai.
- Phiếu nhập có sê-ri trùng trả 409 và D1 batch rollback sản phẩm mới; bộ lọc còn hàng/sắp hết/hết hàng trả đúng nhóm dữ liệu.
- Mô phỏng menu trên tám URL clean của Pages và trang chi tiết; chỉ mục tương ứng active. Kiểm tra riêng lỗi đăng nhập 401, chuyển hướng phiên hết hạn và giữ bộ lọc khi quay lại danh sách.
- Không tạo hoặc sửa dữ liệu kiểm thử trên D1/R2 production.

## Đã xác minh production

- D1 production `hvdcomputer-db`: migrations 0001–0006 và 13 danh mục mặc định; chưa tạo đơn/sản phẩm kiểm thử production.
- Worker `https://hvdcomputer-api.havandungismeo.workers.dev/api/health`: HTTP 200.
- Pages `https://hdvcomputer.pages.dev/`: HTTP 200; `/api/health` qua proxy Pages: HTTP 200.
- Tài khoản quản trị được tạo và đăng nhập qua Pages API thành công; `GET /api/tai-khoan` trả đúng hồ sơ; đăng xuất thành công.
- Secret khởi tạo `SETUP_SECRET` đã xóa sau khi tạo tài khoản.
- Sau cập nhật: Worker deploy từ commit `97e2e78` (version `b73002df-ddbd-4ae7-81e8-d3ba97d6edf5`); Pages production deploy từ commit `74f8801`.
- Trang `/san-pham`, `/chi-tiet-san-pham?id=1`, Worker `/api/health` và Pages `/api/health` đều trả HTTP 200. Pages chuyển `.html` thành URL sạch bằng 308; đường dẫn sạch tiếp tục trả 200.
- Không tạo giao dịch thử trên D1/R2 production.

## Cập nhật 5 nhóm yêu cầu (kiểm thử local)

- `npm test`: đạt 10/10; `node --check backend/src/index.js`, cú pháp 11 khối inline JavaScript và `git diff --check`: đạt.
- Áp dụng migrations 0001–0007 trên D1 local biệt lập: thành công. Mô phỏng nâng cấp dữ liệu legacy từ 0001–0006 rồi chạy 0007: tồn sản phẩm 5 được giữ nguyên, backfill 4 chiếc theo lô và 1 cá thể sẵn sàng không bị đếm trùng; dữ liệu phiếu nhập, dòng bán, hai cá thể và thời hạn bảo hành được giữ/khởi tạo đúng.
- Worker/D1 local: kiểm thử xem trước mã sản phẩm, nhập hàng và retry idempotency, bán theo lô/cá thể, giá bán cũ, hết tồn, trùng sê-ri, xác nhận liên kết khách cùng số điện thoại nhưng khác tên, snapshot bảo hành, lịch sử khách hàng, lịch sử nhập và số liệu Tổng quan; đạt.
- Trình duyệt local: đăng nhập và tải Tổng quan; màn hình Nhập hàng hiển thị mã tự sinh, bộ lọc/lịch sử; Bán hàng chọn cá thể và hiển thị gợi ý/confirmation khách; Build PC hiển thị đủ 13 danh mục và lọc sản phẩm theo danh mục; chi tiết khách mở được lịch sử đơn/báo giá/bảo hành.
- CORS được kiểm tra trên response thành công, lỗi 404 và nguồn không được phép; giao diện khách hàng xác nhận chi tiết đã hoạt động sau khi chuẩn hóa header CORS.
- Chưa có thay đổi nào được áp dụng lên D1/R2 production trong bước kiểm thử này. Production hiện vẫn ở schema migration 0001–0006; migration 0007 và mã cập nhật chỉ triển khai sau khi push và sao lưu D1 thành công.

## Chưa kiểm thử

- Chưa upload/đọc ảnh thử trên R2 production để tránh lưu dữ liệu kiểm thử; bucket và binding đã xác minh khi deploy.
- Chưa kiểm thử đầy đủ các nghiệp vụ CRUD/giao dịch trên production, xuất/nhập Excel, in PDF/PNG trên các trình duyệt, kiểm thử tải hoặc đánh giá bảo mật toàn diện.
- Chưa xác nhận trực quan giao diện responsive trên thiết bị thật; menu được kiểm tra bằng mô phỏng JavaScript dùng chung cho tám trang và trang chi tiết.
