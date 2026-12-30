# Nhật ký thay đổi

## Chưa phát hành
- 0018 đồng bộ đổi trả theo dòng, giải phóng cá thể đủ điều kiện, giữ lịch sử bảo hành, hỗ trợ khách thiếu SĐT và sửa tháng bảo hành trước khi bán.
- Quản trị viên có thể xóa báo giá đã lưu sau xác nhận. Tra cứu bảo hành hỗ trợ đoạn giữa sê-ri và số điện thoại.
- Giữ nút lưu báo giá bị khóa trong lúc tải lại danh sách. Nếu tải lại lỗi, lần chỉnh sửa tiếp theo cập nhật đúng ID vừa lưu.
- Sửa lưu báo giá: thêm khóa idempotency D1, tách success/error sau API, giữ dữ liệu form và chỉ xóa form sau khi refresh danh sách thành công.
- Sửa upload ảnh Mobile: input file dùng vùng nhấn đầy đủ, hỗ trợ HEIC/HEIF khi trình duyệt giải mã được, preview/nén và thông báo lỗi rõ ràng; giữ giới hạn 10 MiB/500 KiB cho sản phẩm và 5 MiB cho bảo hành.
- Sửa lưu và đồng bộ giá nhập/bán dự kiến của hàng đang về: API phân biệt giá 0 với trường trống, UI làm mới danh sách sau lưu, Build PC cảnh báo và cho cập nhật giá đợt mới trong báo giá đang soạn.
- Bổ sung quản lý hàng đang về: tạo/sửa/hủy đợt, thống kê riêng, chọn đợt trong Báo giá Build PC và nhận một phần/toàn bộ qua phiếu nhập nguyên tử.
- Bổ sung migration `0014_hang_dang_ve.sql`, `0015_hang_dang_ve_bao_gia.sql` và `0016_hang_dang_ve_nhap.sql`.
- Đơn giản hóa danh mục: bỏ thuộc tính kỹ thuật khỏi form/API ghi, giữ nguyên dữ liệu D1 đã lưu.
- Bổ sung sửa số lượng tồn kho sản phẩm: cập nhật lô/tồn và lịch sử trước/sau mà không tạo giao dịch nhập/bán; sản phẩm theo sê-ri đồng bộ với cá thể thực tế.
- Cho phép sê-ri trống/tùy chọn khi sửa sản phẩm và bỏ trường Ngoại hình khỏi form sửa, giữ dữ liệu Ngoại hình hiện có.
- Đặt phân trang trang Sản phẩm ở mức 10 sản phẩm mỗi trang.
- Sửa xác nhận nhập hàng để không kiểm tra các trường giá đã được chuyển vào dòng hàng; cảnh báo dòng đang soạn, giữ dữ liệu/idempotency khi lỗi và xác thực ngày nhập rõ ràng.
- Bổ sung sửa sê-ri theo ID cá thể, kiểm tra trùng ở Worker, phân quyền hiệu chỉnh cá thể đã bán/có bảo hành và nhật ký giá trị cũ/mới; không sửa snapshot giao dịch hoặc chính sách bảo hành.
- Đổi nhãn `con_bhh` thành Hàng lướt trên giao diện, giữ nguyên mã lưu/API và các snapshot lịch sử; không đổi dữ liệu hoặc thời hạn bảo hành.
- Thêm migration `0013_sua_so_seri_audit.sql` cho nhật ký hiệu chỉnh sê-ri.
- Bổ sung tình trạng độc lập Còn BHH bên cạnh Hàng mới/Hàng cũ cho API, D1, nhập hàng, tồn kho, bán hàng, báo giá, bảo hành, khách hàng và thống kê; thêm migration `0012_con_bhh_product_condition.sql`.
- Thay card tồn kho cũ/mới trên Tổng quan bằng biểu đồ vòng danh mục bán chạy, có bộ lọc thời gian, đổi trả thuần, chú giải tương tác và trạng thái rỗng/lỗi.
- Loại bỏ trường thông số kỹ thuật khỏi sản phẩm, báo giá, API và schema D1; migration `0011_xoa_thong_so_ky_thuat.sql` đã áp dụng trên Preview và Production.
- Hợp nhất tối ưu nhập hàng, cấp mã sản phẩm không tái sử dụng, nén ảnh trước khi tải R2 và logo chính thức với các thay đổi mới về báo giá và xóa sản phẩm.
- Báo giá không hiển thị mã sản phẩm; PDF không chứa mã hoặc ảnh sản phẩm.
- Xóa sản phẩm sau xác nhận vẫn bảo toàn lịch sử giao dịch/bảo hành và không bị chặn bởi tồn kho.
- Ghi nhận quy trình yêu cầu và kiểm thử trong `AGENTS.md`, `REQUIREMENTS.md` và `TEST_CHECKLIST.md`.

## 0.1.0
- Khởi tạo cấu trúc frontend/backend, tài liệu và kế hoạch.
