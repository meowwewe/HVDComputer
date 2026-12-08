# Kiến trúc

Xem [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md) để biết sơ đồ, ranh giới thành phần, công nghệ, luồng dữ liệu và các khoảng trống đã được rà soát. Tài liệu này giữ phần tóm tắt cấu trúc HVDComputer.

Frontend là trang HTML tĩnh dùng JavaScript thuần. Giao diện dùng chung nằm trong `frontend/css/` (tokens, layout, components, pages, responsive) và `frontend/js/` (API, cấu hình, điều hướng/theme, định dạng và xuất file). Backend là Cloudflare Worker dùng D1 và R2. Các API nghiệp vụ kiểm tra phiên đăng nhập bằng cookie HttpOnly. Các thao tác nhập/bán/cập nhật tồn thực hiện thông qua truy vấn tham số hóa và batch D1.

Worker hiện định tuyến REST và điều phối nghiệp vụ trong `backend/src/index.js`; các tiện ích dùng chung, xác thực mật khẩu và xử lý ngày/điện thoại nằm trong `backend/src/tien-ich/` và `backend/src/bao-mat/`. Schema D1 được quản lý bằng các migration SQL trong `backend/migrations/`; không có migration mới cho nâng cấp UI.
