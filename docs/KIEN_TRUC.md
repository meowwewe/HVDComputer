# Kiến trúc

Frontend là trang HTML tĩnh. Backend là Worker dùng D1 và R2. Các API kiểm tra phiên đăng nhập bằng cookie HttpOnly. Các thao tác nhập/bán/cập nhật tồn thực hiện thông qua truy vấn tham số hóa và batch D1.

Các lớp backend:
- `src/api`: route REST
- `src/dich-vu`: quy tắc nghiệp vụ
- `src/co-so-du-lieu`: truy vấn D1
- `src/bao-mat`: mật khẩu và phiên
- `src/tien-ich`: phản hồi JSON
