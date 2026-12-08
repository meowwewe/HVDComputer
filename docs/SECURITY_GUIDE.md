# Hướng dẫn bảo mật

> Đây là hướng dẫn quy trình và ảnh chụp những kiểm soát nhìn thấy trong source HVDComputer, không phải báo cáo pentest hay chứng nhận an toàn. Đọc [KIEM_THU.md](./KIEM_THU.md) để biết phạm vi test chưa chạy.

## Mục lục

- [Authentication và session](#authentication-và-session)
- [Authorization, CORS và CSRF](#authorization-cors-và-csrf)
- [SQL, XSS và validation](#sql-xss-và-validation)
- [Upload, dữ liệu cá nhân và secret](#upload-dữ-liệu-cá-nhân-và-secret)
- [Log, response và checklist](#log-response-và-checklist)

## Authentication và session

### Hiện trạng đã xác minh trong source

- Mật khẩu băm bằng PBKDF2, SHA-256, 100.000 iterations, salt ngẫu nhiên 16 byte; không lưu plaintext.
- Session ID ngẫu nhiên được ghi vào bảng phiên; API nghiệp vụ tra session và trạng thái tài khoản trong D1.
- Cookie có `HttpOnly`, thời hạn 12 giờ; trên HTTPS đặt `Secure` và `SameSite=None`, trên HTTP local dùng `SameSite=Lax`.
- Login sai được đếm theo IP, khóa sau 5 lần trong 15 phút.
- Luồng khởi tạo quản trị dùng `SETUP_SECRET` một lần, từ chối nếu đã tồn tại tài khoản; mật khẩu quản trị tối thiểu 12 ký tự.

### Khuyến nghị vận hành

- Dùng secret mạnh qua Cloudflare Secrets/biến bảo mật; không đặt giá trị thật trong Git, README, terminal history hoặc screenshot.
- Dùng HTTPS ở môi trường chia sẻ; không hạ `Secure` production.
- Rà thời hạn session, thu hồi khi đổi mật khẩu, quản lý thiết bị/đăng xuất toàn bộ và policy khôi phục tài khoản theo nhu cầu.
- Kiểm tra lockout trước khi mở rộng nhiều người dùng/NAT; rate limit hiện quan sát được tập trung ở đăng nhập, không phải giới hạn toàn bộ API.

## Authorization, CORS và CSRF

- API nghiệp vụ yêu cầu session; các route ngoại lệ phải được liệt kê rõ (health, login/logout và bootstrap một lần).
- Backend kiểm tra `vai_tro` cho các thao tác quản trị như xóa sản phẩm và dọn queue R2; không coi việc ẩn nút trên Frontend là authorization.
- CORS sử dụng allowlist cấu hình và credentials. Request không có `Origin` được cho qua vì có thể là server-to-server; CORS không ngăn mọi request giả mạo và không thay thế xác thực.
- Pages Function chuyển `/api/*` cùng origin qua HTTPS để cookie hoạt động.
- Worker dùng `SameSite=None` trên HTTPS; cần đánh giá CSRF riêng cho mọi route ghi cookie-authenticated. CORS allowlist không phải CSRF token. Nếu threat model cần, dùng kiểm tra Origin/Fetch Metadata và token phù hợp mà không phá luồng Pages.
- Phân quyền đọc dữ liệu khách, báo cáo, giá vốn và export phải được xác minh ở API; chỉ trả trường cần thiết.

## SQL, XSS và validation

- Dùng `prepare(...).bind(...)` cho dữ liệu người dùng; các identifier như cột sort phải được map từ allowlist.
- Kiểm tra body JSON/FormData, số nguyên, enum, ngày ISO, giới hạn phân trang, file size, ownership và trạng thái hiện hành.
- Frontend có helper escape HTML; ưu tiên `textContent` khi có thể. Không render server error/HTML từ người dùng bằng `innerHTML` nếu chưa escape.
- Dùng constraints, unique indexes và triggers cho bất biến quan trọng như tồn không âm, mã/sê-ri trùng, giới hạn đổi trả.
- Thao tác nhiều bảng ghi trong D1 batch và có idempotency khi cần; không dùng giá/tồn/role do Client tự khai làm sự thật.
- Security headers: kiểm tra tại Pages/Worker từng deployment; không giả định host tự thêm mọi header. CSP, audit trail và CSRF controls cần đánh giá theo threat model hiện hành.

## Upload, dữ liệu cá nhân và secret

- FE kiểm tra file gốc tối đa 10 MiB, giới hạn ảnh 40 megapixels, nén WebP tối đa 1200×1200 và 500 KiB trước upload sản phẩm.
- Worker xác thực session, MIME allowlist, chữ ký byte và giới hạn dung lượng; không tin `Content-Type` do client tự khai.
- D1 lưu object key/metadata thay vì Base64. Ảnh private cần qua API xác thực; không biến object nhạy cảm thành public link không hết hạn.
- Khi một bước R2/D1 lỗi, cleanup hoặc queue phải cho phép retry; chỉ xóa object khi không còn tham chiếu.
- Dữ liệu khách hàng/số điện thoại/email không được ghi vào docs, test snapshot, log không giới hạn hay public issue.
- `.dev.vars`, credential files, D1 exports, logs, local `.wrangler` state và test fixtures phải bị loại khỏi commit.

## Log, response và checklist

- Trả thông báo tiếng Việt phù hợp; không trả stack trace, SQL, cookie, secret hoặc dữ liệu cá nhân.
- Log đủ mã lỗi/correlation context để điều tra nhưng hạn chế PII; đặt retention và quyền truy cập log.
- Có log/audit cho các thao tác quản trị quan trọng; nơi chưa có audit cần ghi là gap, không tuyên bố đã có.
- Trước release: xem [TEST_CHECKLIST.md](./TEST_CHECKLIST.md), rà `.gitignore`, secrets scan, dependency updates, CORS, cookies, upload limits, admin authorization, recovery và privacy.
- Security testing cần chạy trong môi trường được cho phép và trên dữ liệu test; đánh giá chuyên sâu bởi người có thẩm quyền khi hệ thống lưu dữ liệu thật.
