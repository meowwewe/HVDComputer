# HVDComputer – Chỉnh sửa báo giá và chức năng xóa sản phẩm

## 1. Phạm vi và yêu cầu chung

Agent hãy trực tiếp kiểm tra và chỉnh sửa mã nguồn dự án HVDComputer hiện tại, không chỉ lập kế hoạch. Giữ nguyên HTML, CSS, JavaScript, kiến trúc Frontend/Backend riêng biệt, Cloudflare Pages, Workers, D1 và R2. Giao diện và thông báo bằng tiếng Việt. Chỉ thực hiện hai nhóm chỉnh sửa dưới đây.

## 2. Báo giá Build PC – Bỏ hiển thị Mã SP

### Bản xem trước trên website

- Xóa tiêu đề cột **Mã SP** và toàn bộ ô dữ liệu tương ứng trong bản xem trước báo giá.
- Giữ hình ảnh sản phẩm trên bản xem trước.
- Bảng còn 7 cột theo thứ tự:

| STT | Hình ảnh | Tên sản phẩm | Bảo hành | Số lượng | Đơn giá | Thành tiền |
|---|---|---|---|---|---|---|

- Mở rộng cột tên sản phẩm, thu gọn STT, bảo hành, số lượng; cân đối CSS, colgroup, colspan, hàng trống và hàng tổng tiền. Không để tên sản phẩm xuống dòng quá nhiều.

### In và xuất PDF

- Không hiển thị Mã SP và Hình ảnh sản phẩm trong PDF, đúng yêu cầu trước đó.
- Bảng PDF còn 6 cột:

| STT | Tên sản phẩm | Bảo hành | Số lượng | Đơn giá | Thành tiền |
|---|---|---|---|---|---|

- Giữ logo HVDComputer, thông tin khách hàng, ngày giờ, khổ A4, định dạng tiếng Việt, giá bán và công thức tổng thanh toán.
- Không tải ảnh sản phẩm từ R2 chỉ để tạo PDF; vẫn giữ logo cửa hàng.
- Không xóa mã sản phẩm trong D1, không thay đổi dữ liệu báo giá hoặc mẫu hóa đơn bán hàng.

## 3. Sản phẩm – Xóa vĩnh viễn không phụ thuộc tồn kho

### 3.1. Frontend

- Bỏ điều kiện chặn xóa khi sản phẩm còn tồn kho.
- Khi nhấn Xóa, mở modal xác nhận, hiển thị tên, mã sản phẩm và số lượng tồn kho hiện tại.
- Nội dung: **Bạn có chắc chắn muốn xóa sản phẩm này không? Sản phẩm sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu, bao gồm hàng tồn hiện tại. Hành động này không thể hoàn tác.**
- Hai nút: **Hủy bỏ** và **Xác nhận xóa** (màu đỏ).
- Hủy bỏ hoặc đóng modal không gọi API xóa. Chỉ gọi API khi xác nhận; khóa nút trong lúc xử lý để tránh gửi lặp.
- Hiển thị thông báo thành công hoặc thất bại bằng tiếng Việt. Chỉ báo thành công khi Backend xác nhận đã xóa khỏi D1.
- Tải lại danh sách và các chỉ số thống kê sau khi xóa thành công.

### 3.2. Backend và Cloudflare D1

- Kiểm tra API xóa hiện tại và bỏ điều kiện từ chối chỉ vì còn tồn kho.
- Kiểm tra xác thực và quyền quản trị ở Backend, không chỉ ở Frontend.
- Thực hiện Hard Delete bản ghi sản phẩm khỏi D1, không chỉ ẩn hoặc chuyển trạng thái ngừng kinh doanh.
- Xử lý tồn kho, lô hàng, sê-ri còn trong kho và các bản ghi phụ thuộc theo schema thực tế. Không tái sử dụng mã sản phẩm đã cấp nếu hệ thống đang quản lý mã tuần tự.
- Kiểm tra khóa ngoại và thực hiện các thay đổi D1 trong một giao dịch nguyên tử bằng cơ chế D1 hỗ trợ (ví dụ batch phù hợp). Không tắt khóa ngoại hoặc ép xóa dây chuyền dữ liệu lịch sử.
- Giữ nguyên lịch sử nhập hàng, bán hàng, hóa đơn, báo giá đã lưu và bảo hành, bao gồm sê-ri đã bán, giá vốn lịch sử và thông tin khách hàng. Nếu lịch sử đang tham chiếu trực tiếp sản phẩm, thiết kế migration lưu snapshot và điều chỉnh tham chiếu phù hợp trước khi xóa. Không sửa sai lệch số liệu giao dịch đã hoàn thành.
- Nếu chưa thể bảo toàn lịch sử hoặc có ràng buộc nghiệp vụ chưa xử lý được, dừng thao tác, báo lỗi rõ ràng và báo cáo phương án; không xóa một phần dữ liệu.

### 3.3. Cloudflare R2

- Sau khi D1 xóa thành công, chỉ dọn ảnh thuộc sản phẩm nếu chắc chắn không còn bản ghi khác hoặc lịch sử cần sử dụng.
- Không xóa logo, ảnh dùng chung hoặc ảnh sản phẩm khác. Nếu dọn R2 thất bại, ghi nhận để thử lại an toàn; không báo sai trạng thái xóa D1.
- Giữ nguyên chức năng nén ảnh trước upload hiện tại.

### 3.4. Thống kê

Cập nhật tổng số sản phẩm, tổng số lượng tồn kho, linh kiện mới/cũ, sản phẩm hết hàng, giá vốn tồn kho và các chỉ số liên quan trên Tổng quan. Không thay đổi doanh thu, lợi nhuận của giao dịch đã hoàn thành.

## 4. Kiểm thử và nghiệm thu

- [ ] Bản xem trước không còn Mã SP, vẫn có ảnh sản phẩm.
- [ ] PDF không có Mã SP và ảnh sản phẩm, vẫn có logo; bảng 6 cột, tiếng Việt và tổng tiền chính xác.
- [ ] Kiểm tra báo giá nhiều dòng, tên dài, ngắt trang và giao diện responsive.
- [ ] Hủy xác nhận xóa không làm thay đổi D1/R2.
- [ ] Xóa thành công sản phẩm còn tồn kho và hết hàng; xác minh bản ghi sản phẩm thực sự không còn trong D1.
- [ ] Kiểm tra sản phẩm có sê-ri, theo lô, nhiều ảnh và đã phát sinh giao dịch.
- [ ] Lịch sử nhập, bán, hóa đơn, báo giá và bảo hành vẫn truy cập được, số liệu lịch sử không đổi.
- [ ] Thống kê tồn kho cập nhật đúng; ảnh dùng chung không bị xóa.
- [ ] API từ chối người không có quyền; kiểm tra lỗi máy chủ, khóa ngoại, gửi lặp và thao tác đồng thời.

## 5. Quy trình triển khai

1. Kiểm tra mã nguồn, schema D1, cấu hình R2 và các thay đổi gần nhất.
2. Sao lưu D1 trước migration hoặc thao tác phá hủy dữ liệu; chuẩn bị phương án phục hồi.
3. Chỉnh sửa FE và BE đúng phạm vi; không đưa secret hoặc dữ liệu khách hàng lên GitHub.
4. Kiểm thử bằng dữ liệu thử nghiệm trên môi trường tách biệt, không xóa sản phẩm thật trên Production để kiểm thử.
5. Commit và push lên repository GitHub HVDComputer trước khi triển khai Cloudflare Preview; xác minh Preview không dùng D1/R2 Production cho thử nghiệm xóa.
6. Chờ chủ dự án xác nhận trước khi áp dụng migration hoặc deploy Production.
7. Báo cáo danh sách file đã sửa, cách xử lý khóa ngoại và lịch sử, kết quả kiểm thử, commit và URL Preview nếu triển khai thành công. Nêu rõ mọi lỗi hoặc việc chưa hoàn thành.

**Yêu cầu cuối:** Thực hiện đầy đủ cả hai chỉnh sửa. Không thay đổi các chức năng khác hoặc xóa dữ liệu thực tế ngoài thao tác được quản trị viên xác nhận.
