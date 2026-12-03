# Tiến độ yêu cầu chỉnh sửa lần 3

## US-01 – Sê-ri và hóa đơn

Nguyên nhân: API hóa đơn cung cấp `ma_ca_the`, và giao diện ưu tiên hiển thị mã kỹ thuật này trước `so_seri`. API nhập hàng và dữ liệu D1 đã có sê-ri thật, nhưng hóa đơn chọn nhầm trường.

Đã bỏ mã cá thể khỏi giao diện người dùng, dùng sê-ri thật để nhận diện linh kiện và lưu snapshot sê-ri cùng chi tiết đơn hàng. Hóa đơn và bảo hành đọc snapshot sau bán; hàng không có sê-ri hiển thị “Không có sê-ri”. Migration 0009 chỉ backfill sê-ri lịch sử qua liên kết `linh_kien_id` đáng tin cậy; không suy đoán cho dòng không liên kết.

## US-02 – Sửa và xóa sản phẩm

Đã bổ sung sửa thông tin sản phẩm, sửa sê-ri cá thể có kiểm tra trùng, và xóa có kiểm tra tồn kho/liên kết nghiệp vụ. Sản phẩm có lịch sử chuyển sang ngừng bán; sản phẩm đủ điều kiện mới được xóa khỏi D1. Ảnh R2 chỉ được dọn khi không còn bản ghi tham chiếu. Số lượng tồn và giá vốn lịch sử không nằm trong biểu mẫu sửa.

## US-03 – Nhãn hiển thị tiếng Việt

Đã dùng ánh xạ trạng thái/giá trị chung cho các trang và đầu ra hóa đơn. Giá trị chưa ánh xạ hiển thị “Chưa xác định” và được ghi vào console để tiện bổ sung; giá trị enum lưu trong D1/API không bị đổi.

## US-04 – Tra cứu bảo hành

Đã bổ sung tra cứu theo SĐT, sê-ri, tên khách hàng và mã bảo hành, phân trang, trạng thái đang tải/lỗi/không có kết quả, cùng dữ liệu đơn hàng và thời hạn tại thời điểm bán. Tìm tên dùng cột chuẩn hóa và FTS5; SĐT được chuẩn hóa theo định dạng Việt Nam.

## Migration, kiểm thử và hạn chế

- Migration mới: `backend/migrations/0009_serial_snapshot_warranty_search.sql`; đã chạy trên D1 local. Chưa áp dụng lên D1 production.
- Backend tests: 14/14 đạt. `node --check` và `git diff --check` đạt.
- Worker local: đã kiểm tra sửa sản phẩm không làm đổi tồn/giá vốn; bán sê-ri SN02 rồi sửa sê-ri cá thể vẫn giữ SN02 trên hóa đơn; bán linh kiện cùng mẫu có sê-ri SN03 hiển thị đúng SN03; tra cứu đủ bốn tiêu chí, tên không dấu, SĐT `+84`, phân trang; xóa mềm sản phẩm có lịch sử vẫn giữ hóa đơn và bảo hành.
- Dữ liệu lịch sử không có liên kết linh kiện đáng tin cậy không thể khôi phục sê-ri, và được giữ nguyên thay vì suy đoán. Bản ghi bảo hành không thể đối chiếu duy nhất với chi tiết bán giữ thời hạn snapshot mặc định 0; giao diện thể hiện thời hạn là “Không xác định” nếu không có hạn kết thúc.
- Các kiểm thử API dùng D1/Worker local; không tạo dữ liệu thử trên production. Cần sao lưu production trước khi chạy migration và xác minh Pages/Workers sau triển khai.
