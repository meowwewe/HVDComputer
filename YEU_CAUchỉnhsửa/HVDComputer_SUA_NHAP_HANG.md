# HVDCOMPUTER – CHỈNH SỬA TRANG NHẬP HÀNG

## 1. Xóa trường Thông số kỹ thuật

Tại trang **Nhập hàng** (`/nhap-hang`):

- Xóa nhãn và ô nhập liệu **Thông số kỹ thuật**.
- Loại bỏ yêu cầu nhập và kiểm tra dữ liệu của trường này tại Frontend và Backend nếu có.
- Không xóa cột tương ứng trong CSDL D1 để bảo toàn dữ liệu cũ.
- Sắp xếp lại các trường nhập liệu, không để khoảng trắng dư thừa.

## 2. Đổi màu nút Thêm dòng nhập

- Màu nền xanh dương: `#2563EB`.
- Màu chữ: `#FFFFFF`.
- Hover: `#1D4ED8`.
- Active: `#1E40AF`.
- Bo góc: `8px`.
- Hiệu ứng chuyển màu: `150ms`.
- Giữ nguyên chức năng và sự kiện của nút; không đổi màu các nút khác.

## 3. Quy tắc bắt buộc

- Kiểm tra và đồng bộ mã nguồn mới nhất từ GitHub HVDComputer trước khi sửa; bảo toàn thay đổi hiện có.
- Chỉ thực hiện hai chỉnh sửa trên, không làm mất các chức năng đã hoàn thiện.
- Giữ nguyên mã sản phẩm tự sinh, nén ảnh, quản lý sê-ri và cập nhật tồn kho.
- Không xóa hoặc khởi tạo lại D1 và R2.
- Giữ nguyên kiến trúc Frontend và Backend riêng biệt.

## 4. Kiểm thử và triển khai chính thức

1. Kiểm tra giao diện trang Nhập hàng.
2. Kiểm thử Thêm dòng nhập và Xác nhận nhập hàng khi không có thông số kỹ thuật; sử dụng dữ liệu kiểm thử, không tạo giao dịch thật tùy tiện.
3. Kiểm thử hồi quy các chức năng liên quan.
4. Commit: `Remove technical specifications field and update import button style`.
5. Push mã nguồn lên GitHub repository HVDComputer.
6. Hợp nhất vào nhánh `main` sau khi kiểm thử thành công.
7. Deploy chính thức lên Cloudflare Pages Production và Workers nếu Backend có thay đổi.
8. Kiểm tra lại https://hdvcomputer.pages.dev/nhap-hang và đối chiếu phiên bản triển khai với commit mới.

Không dừng ở Preview. Triển khai Production nếu toàn bộ kiểm thử thành công. Nếu có lỗi hoặc thiếu quyền triển khai, báo cáo rõ và không tuyên bố thành công.

## 5. Báo cáo kết quả

Báo cáo danh sách file đã sửa, kết quả kiểm thử, Git commit ID, Deployment ID và trạng thái triển khai Production.
