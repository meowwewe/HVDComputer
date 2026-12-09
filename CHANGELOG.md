# Nhật ký thay đổi

## Chưa phát hành
- Bổ sung tình trạng độc lập Còn BHH bên cạnh Hàng mới/Hàng cũ cho API, D1, nhập hàng, tồn kho, bán hàng, báo giá, bảo hành, khách hàng và thống kê; thêm migration `0012_con_bhh_product_condition.sql`.
- Thay card tồn kho cũ/mới trên Tổng quan bằng biểu đồ vòng danh mục bán chạy, có bộ lọc thời gian, đổi trả thuần, chú giải tương tác và trạng thái rỗng/lỗi.
- Loại bỏ trường thông số kỹ thuật khỏi sản phẩm, báo giá, API và schema D1; migration `0011_xoa_thong_so_ky_thuat.sql` đã áp dụng trên Preview và Production.
- Hợp nhất tối ưu nhập hàng, cấp mã sản phẩm không tái sử dụng, nén ảnh trước khi tải R2 và logo chính thức với các thay đổi mới về báo giá và xóa sản phẩm.
- Báo giá không hiển thị mã sản phẩm; PDF không chứa mã hoặc ảnh sản phẩm.
- Xóa sản phẩm sau xác nhận vẫn bảo toàn lịch sử giao dịch/bảo hành và không bị chặn bởi tồn kho.
- Ghi nhận quy trình yêu cầu và kiểm thử trong `AGENTS.md`, `REQUIREMENTS.md` và `TEST_CHECKLIST.md`.

## 0.1.0
- Khởi tạo cấu trúc frontend/backend, tài liệu và kế hoạch.
