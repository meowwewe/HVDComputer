# HVDComputer -- Bỏ ảnh và mã sản phẩm trong PDF báo giá Build PC

## 1. Yêu cầu chỉnh sửa

Trực tiếp chỉnh sửa chức năng xuất và in PDF tại mục Báo giá Build PC của dự án HVDComputer hiện tại.

-   Xóa hoàn toàn cột **Hình ảnh / Ảnh sản phẩm** khỏi bảng báo giá PDF, bao gồm tiêu đề cột, ô dữ liệu và khoảng trống tương ứng.
-   Xóa hoàn toàn cột **Mã SP / Mã sản phẩm** khỏi bảng PDF, bao gồm tiêu đề, dữ liệu và khoảng trống. Không hiển thị mã sản phẩm ở vị trí khác trong bảng. Giữ nguyên mã trong D1 và logic liên kết sản phẩm.
-   Không tải ảnh sản phẩm từ R2 khi tạo PDF; không nhúng ảnh sản phẩm vào PDF.
-   Giữ nguyên logo HVDComputer ở đầu báo giá. Không xóa logo.
-   Chỉ áp dụng thay đổi cho mẫu báo giá in/xuất PDF và bản xem trước khi in; không xóa ảnh trên giao diện chọn linh kiện, trang Sản phẩm hoặc dữ liệu ảnh trong R2.

## 2. Bố cục bảng báo giá mới

Bảng chỉ còn 6 cột theo thứ tự:

| STT | Tên sản phẩm | Bảo hành | Số lượng | Đơn giá | Thành tiền |
|---|---|---|---|---|---|

-   Phân bổ lại chiều rộng các cột, ưu tiên mở rộng cột Tên sản phẩm. Tỷ lệ tham khảo: 5%, 47%, 10%, 8%, 15%, 15%.
-   Tên sản phẩm dài được tự động xuống dòng; số tiền căn phải, số lượng và STT căn giữa.
-   Cập nhật colspan, cấu hình độ rộng cột và các dòng tổng tiền để phù hợp với 6 cột.
-   Giữ khổ A4 dọc, màu sắc, logo, thông tin cửa hàng, ngày báo giá, giảm giá, chi phí và tổng thanh toán theo mẫu hiện tại. Không tự ý thêm thông tin hoặc thay đổi công thức tính tiền.
-   Giữ tiếng Việt có dấu, định dạng tiền VNĐ và cơ chế ngắt trang; lặp tiêu đề bảng khi sang trang nếu có nhiều linh kiện.

## 3. Phạm vi kỹ thuật

-   Kiểm tra mã nguồn thực tế để xác định template in và thư viện xuất PDF đang dùng; sửa trực tiếp các đường xuất liên quan, không xây dựng lại hệ thống.
-   Giữ nguyên HTML, CSS, JavaScript, Frontend/Backend riêng biệt và Cloudflare D1, R2, Pages, Workers.
-   Không thay đổi CSDL, API nghiệp vụ hoặc xóa ảnh trên R2 chỉ để thực hiện yêu cầu này.
-   Không thay đổi hóa đơn bán hàng hoặc các định dạng xuất khác ngoài phạm vi PDF báo giá.

## 4. Kiểm thử và nghiệm thu

-   [ ] PDF có đúng 6 cột, không còn ảnh, mã sản phẩm hoặc khoảng trống dành cho hai cột đã xóa.
-   [ ] Logo HVDComputer vẫn hiển thị đúng.
-   [ ] Xuất PDF thành công kể cả khi ảnh sản phẩm trên R2 không truy cập được.
-   [ ] Tên dài, nhiều dòng sản phẩm và báo giá nhiều trang không bị cắt chữ hoặc lệch bảng.
-   [ ] Giá, bảo hành, số lượng, giảm giá và tổng thanh toán khớp dữ liệu báo giá thực tế.
-   [ ] Ảnh, mã sản phẩm trên website và các chức năng khác vẫn hoạt động bình thường.
-   [ ] Kiểm tra cả chức năng in và tải PDF hiện có.

## 5. GitHub và triển khai

Sau khi sửa và kiểm thử, commit và push lên repository HVDComputer trước khi triển khai Cloudflare Preview. Không tạo repository mới. Chờ người dùng duyệt trước khi deploy Production. Báo cáo danh sách file đã sửa, kết quả kiểm thử và cung cấp PDF mẫu để đối chiếu. Không tuyên bố hoàn thành các bước chưa thực hiện được.
