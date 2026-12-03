# Kế hoạch và User Story

| Mã | User Story | Trạng thái | Ghi chú |
|---|---|---|---|
| US-001 | Đăng nhập, phiên và đổi mật khẩu | Đã triển khai | Tạo tài khoản quản trị một lần qua API |
| US-002 | Tạo và quản lý danh mục | Đã triển khai | CRUD và thuộc tính danh mục |
| US-003 | Tra cứu sản phẩm | Đã triển khai | Trang chỉ đọc; thống kê D1, bộ lọc, phân trang, Excel và chi tiết |
| US-004 | Nhập hàng và tăng tồn | Đã triển khai | Biểu mẫu hợp nhất; sản phẩm có sẵn/mới, mã tự sinh, ảnh R2, bảo hành theo lô/cá thể, lịch sử tìm kiếm-lọc-phân trang và D1 batch |
| US-005 | Bán hàng, giảm tồn và đổi trả | Đã triển khai | Tìm/lọc sản phẩm, chọn lô hoặc cá thể, xác minh giá/tồn/bảo hành tại backend, khách được liên kết hoặc tạo khi hoàn tất đơn |
| US-006 | Báo giá Build PC | Đã triển khai | 13 danh mục, lọc sản phẩm theo danh mục, lưu/sửa/sao chép/chuyển thành đơn, xuất PNG và XLSX |
| US-007 | Quản lý bảo hành | Đã triển khai | Tra cứu và cập nhật trạng thái |
| US-008 | Quản lý khách hàng | Đã triển khai | Danh sách khách mua gần đây 4 cột, tìm kiếm/phân trang, xuất Excel và chi tiết lịch sử đơn/báo giá/bảo hành |
| US-009 | Tổng quan kinh doanh | Đã triển khai | Preset ngày/tuần/tháng/năm hoặc khoảng tùy chọn; tính theo giờ Việt Nam và loại trừ đơn hoàn tiền toàn bộ |
| US-010 | Upload ảnh lên R2 | Đã deploy | Bucket/binding có; chưa upload ảnh kiểm thử production |
| US-011 | Menu điều hướng và chi tiết sản phẩm | Đã triển khai | Trạng thái active theo URL, SVG icons, hỗ trợ sáng/tối; chi tiết có ảnh và lịch sử |

Worker, Pages, D1 và R2 đã được cấu hình/deploy; migrations và khởi tạo đăng nhập production đã xác minh. Các nghiệp vụ khác và xuất file trên production vẫn cần kiểm thử thủ công. Xem [TRIEN_KHAI.md](./TRIEN_KHAI.md) và [KIEM_THU.md](./KIEM_THU.md).
