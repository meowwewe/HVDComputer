# Kế hoạch và User Story

| Mã | User Story | Trạng thái | Ghi chú |
|---|---|---|---|
| US-001 | Đăng nhập, phiên và đổi mật khẩu | Đã triển khai | Tạo tài khoản quản trị một lần qua API |
| US-002 | Tạo và quản lý danh mục | Đã triển khai | CRUD và thuộc tính danh mục |
| US-003 | Tra cứu sản phẩm | Đã triển khai | Trang chỉ đọc; thống kê D1, bộ lọc, phân trang, Excel và chi tiết |
| US-004 | Nhập hàng và tăng tồn | Đã triển khai | Chọn sản phẩm có sẵn hoặc tạo mới kèm ảnh R2; D1 batch, giá vốn bình quân, cá thể và idempotency |
| US-005 | Bán hàng, giảm tồn và đổi trả | Đã triển khai | Ràng buộc tồn kho, sê-ri và đổi trả |
| US-006 | Báo giá Build Case | Đã triển khai | Lưu, sửa và chuyển thành đơn bán |
| US-007 | Quản lý bảo hành | Đã triển khai | Tra cứu và cập nhật trạng thái |
| US-008 | Quản lý khách hàng | Đã triển khai | Tạo, tìm kiếm và xem lịch sử |
| US-009 | Tổng quan kinh doanh | Đã triển khai | Bộ lọc khoảng ngày và chỉ số tổng hợp |
| US-010 | Upload ảnh lên R2 | Đã deploy | Bucket/binding có; chưa upload ảnh kiểm thử production |
| US-011 | Menu điều hướng và chi tiết sản phẩm | Đã triển khai | Trạng thái active theo URL, SVG icons, hỗ trợ sáng/tối; chi tiết có ảnh và lịch sử |

Worker, Pages, D1 và R2 đã được cấu hình/deploy; migrations và khởi tạo đăng nhập production đã xác minh. Các nghiệp vụ khác và xuất file trên production vẫn cần kiểm thử thủ công. Xem [TRIEN_KHAI.md](./TRIEN_KHAI.md) và [KIEM_THU.md](./KIEM_THU.md).
