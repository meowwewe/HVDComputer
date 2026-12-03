# Yêu cầu HVDComputer

Tài liệu này ghi nhận phạm vi và bắt buộc kỹ thuật theo yêu cầu dự án:
- Frontend HTML/CSS/JavaScript thuần, Cloudflare Pages.
- Backend JavaScript trên Cloudflare Workers, REST API.
- Cloudflare D1 SQLite và Cloudflare R2.
- Tiếng Việt, VNĐ, ngày dd/MM/yyyy, múi giờ Asia/Ho_Chi_Minh.
- FE và BE tách riêng; không LocalStorage làm cơ sở dữ liệu nghiệp vụ.

## Bổ sung: điều hướng và tra cứu sản phẩm

- Dùng menu chung, giữ nguyên tên/thứ tự tám mục, có biểu tượng và trạng thái active theo URL; trang chi tiết sản phẩm làm nổi bật mục Sản phẩm, cả ở chế độ sáng và tối.
- Trang Sản phẩm chỉ tra cứu: thống kê từ D1, lọc/sắp xếp/phân trang, xuất Excel và mở chi tiết; không tạo/sửa/xóa hoặc nhập Excel tại trang này.
- Trang Chi tiết sản phẩm hiển thị ảnh R2, thông tin, tồn kho theo cá thể/lô và lịch sử nhập/bán.
- Nhập hàng là nơi duy nhất trong giao diện tạo sản phẩm mới: upload ảnh R2, tạo sản phẩm và ghi phiếu/chi tiết/tồn/lịch sử trong D1 batch; giữ tính giá vốn bình quân hiện hành.
- Các thay đổi không xóa dữ liệu hoặc thay đổi kiến trúc Pages/Workers/D1/R2; bộ chọn tệp hiển thị nhãn tiếng Việt.
