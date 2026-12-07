# Yêu cầu chỉnh sửa HVDComputer -- Báo giá PDF và logo

## 1. Phạm vi

Agent hãy trực tiếp chỉnh sửa dự án HVDComputer hiện tại, không xây dựng lại. Giữ HTML/CSS/JavaScript, FE và BE riêng, Cloudflare Pages/Workers, D1 và R2. Chỉ sửa mẫu xuất báo giá PDF và logo thương hiệu; giữ nguyên tám mục menu, nghiệp vụ và dữ liệu.

Tài liệu tham chiếu đi kèm: - `thumb_1200_1553.webp`: mẫu bố cục báo giá HACOM. - `Logo HVD Computer đầy màu sắc.webp`: logo chính thức do chủ cửa hàng cung cấp.

## 2. Thiết kế lại PDF báo giá Build PC

Dựa trên bố cục ảnh mẫu, không sao chép thương hiệu, thông tin liên hệ hoặc dữ liệu sản phẩm của HACOM. Dùng nhận diện HVDComputer, màu xanh #2563EB, nền trắng, chữ tối, đường viền bảng mảnh.

### 2.1. Đầu trang

-   Khổ A4 dọc, lề 12--15 mm.
-   Bên trái: logo HVDComputer từ ảnh cung cấp, giữ tỷ lệ, không kéo giãn.
-   Bên phải: tên cửa hàng HVDComputer, địa chỉ, số điện thoại, email, website nếu đã được cấu hình. Không tự bịa thông tin; ẩn trường chưa có.
-   Đường kẻ ngang màu xanh phân cách phần đầu trang.
-   Tiêu đề căn giữa, in đậm: **BẢNG BÁO GIÁ LINH KIỆN MÁY TÍNH**.
-   Hiển thị mã báo giá, ngày giờ báo giá theo giờ Việt Nam, tên khách hàng nếu có; bên phải ghi Đơn vị tính: VNĐ.

### 2.2. Bảng chi tiết

  ----------------------------------------------------------------------------------------------------------------------------
  STT      Mã SP     Hình ảnh      Tên sản phẩm                                 Bảo hành   Số lượng   Đơn giá     Thành tiền
  -------- --------- ------------- -------------------------------------------- ---------- ---------- ----------- ------------
  1        SP00001   Ảnh thực tế   Tên linh kiện, thông số, tình trạng mới/cũ   12 tháng   1          1.000.000   1.000.000

  ----------------------------------------------------------------------------------------------------------------------------

Dòng trên chỉ minh họa, tuyệt đối không đưa dữ liệu giả vào PDF thực tế.

-   Lấy đúng danh sách linh kiện đã chọn trong báo giá Build PC, giữ thứ tự cấu hình.
-   STT tăng từ 1; mã SP lấy từ D1, không dùng mã cá thể.
-   Hình ảnh lấy ảnh đại diện thực tế từ R2, kích thước khoảng 12--15 mm, object-fit contain. Nếu thiếu ảnh hoặc tải lỗi, dùng ô thay thế trung tính, không làm hỏng xuất PDF.
-   Tên sản phẩm xuống dòng tự nhiên; ghi thông số và tình trạng Hàng mới/Hàng cũ nếu có dữ liệu. Không cắt mất tên.
-   Bảo hành lấy đúng số tháng của sản phẩm trong báo giá; không tự đặt thời hạn.
-   Số lượng căn giữa; tiền căn phải, định dạng vi-VN, không có phần thập phân không cần thiết.
-   Thành tiền = số lượng × đơn giá (áp dụng giảm giá dòng nếu hệ thống hiện tại có hỗ trợ và thể hiện rõ).
-   Không xuất danh mục chưa chọn, giá vốn, giá nhập, mã nội bộ hoặc thông tin nguồn nhập.

### 2.3. Tổng tiền và cuối trang

Bố trí bảng tổng kết ở góc phải bên dưới bảng sản phẩm, tương tự ảnh mẫu:

-   Tổng tiền linh kiện.
-   Giảm giá / khuyến mãi (nếu có).
-   Phí vận chuyển (nếu có).
-   Chi phí khác (nếu có).
-   **TỔNG TIỀN THANH TOÁN**: chữ đậm, màu xanh, nổi bật.

Chỉ sử dụng các khoản thực tế được hỗ trợ trong báo giá hiện tại; không tự tạo phí hoặc khuyến mãi. Tổng cuối phải khớp với giao diện và dữ liệu báo giá. Không trừ giảm giá hai lần.

Cuối trang có ghi chú: "Giá bán và tình trạng tồn kho có thể thay đổi tại thời điểm đặt hàng." Nếu có ghi chú báo giá thực tế thì hiển thị thêm. Không tự đặt chính sách hoặc thời hạn hiệu lực. Thêm đường kẻ màu xanh cuối trang.

### 2.4. Xuất PDF thực sự

-   Giữ nút Xuất PDF tại trang Báo giá Build PC; tạo file PDF có thể tải xuống, không chỉ mở trang about:blank.
-   Tên file: `Bao-gia-HVDComputer-<ma-bao-gia>.pdf` (nếu chưa có mã, dùng ngày giờ hợp lệ).
-   Ưu tiên tận dụng thư viện xuất PDF hiện có; nếu cần bổ sung thư viện, chọn loại tương thích HTML/JS và Cloudflare, không chuyển framework.
-   Font hỗ trợ đầy đủ dấu tiếng Việt; nhúng font khi thư viện yêu cầu. Ưu tiên PDF có văn bản chọn được.
-   Chờ ảnh và font tải xong trước khi xuất; xử lý CORS/R2 bằng endpoint hiện có hoặc proxy Workers được cấp quyền, không công khai bucket hay khóa bí mật chỉ để xuất ảnh.
-   Khi nhiều linh kiện, tự ngắt trang, lặp tiêu đề bảng, tránh cắt ngang dòng, không đè footer, không sinh trang trắng. Tổng tiền chỉ xuất một lần cuối bảng. Có số trang nếu hỗ trợ.
-   Không đưa nút bấm, menu, URL trình duyệt, ngày giờ in mặc định của trình duyệt vào PDF.
-   Không sửa mẫu hóa đơn bán hàng trong nhiệm vụ này.

## 3. Thay biểu tượng chip cạnh chữ HVDComputer

-   Dùng đúng file `Logo HVD Computer đầy màu sắc.webp` do chủ cửa hàng gửi, không vẽ lại hoặc dùng logo khác.
-   Đưa file vào thư mục tài nguyên tĩnh của FE, ví dụ `assets/images/logo-hvdcomputer.webp`; dùng đường dẫn phù hợp cấu trúc thực tế và Cloudflare Pages.
-   Tìm biểu tượng chip đang nằm cạnh chữ HVDComputer trong sidebar/header thương hiệu và thay bằng thẻ img trỏ đến logo mới. Giữ nguyên chữ HVDComputer bên cạnh, màu chữ và liên kết trang chủ hiện tại.
-   Bố trí flex, căn giữa theo chiều dọc, khoảng cách 8--10px; logo khoảng 36--44px, object-fit: contain. Có thể tăng kích thước nhẹ nếu logo khó nhìn; không làm tăng chiều rộng sidebar.
-   Logo thu gọn sidebar vẫn hiển thị, chữ ẩn theo cơ chế hiện tại. Kiểm tra cả Light/Dark Mode và mobile; giữ tỷ lệ, không cắt mất logo, không làm méo ảnh. Có alt="HVDComputer".
-   Dùng chung tài nguyên logo cho đầu trang PDF; không thay các icon CPU của danh mục hoặc các chức năng khác.
-   Nếu ảnh có khoảng trống lớn, có thể tối ưu bản sao tài nguyên bằng cách cắt phần trong suốt dư thừa mà không thay đổi thiết kế logo; giữ nguyên ảnh gốc.
-   Nếu chưa có hai ảnh tham chiếu trong workspace, yêu cầu chủ cửa hàng cung cấp đúng file; không tự thay bằng ảnh khác.

## 4. Kiểm thử và triển khai

-   Kiểm tra PDF với 1 linh kiện, cấu hình đầy đủ, nhiều trang, tên dài có dấu, ảnh thiếu, hàng mới/cũ, số lượng lớn hơn 1 và giảm giá nếu có.
-   Đối chiếu mã SP, ảnh, bảo hành, đơn giá, số lượng, tổng tiền với báo giá thực tế; xác nhận PDF mở được và in A4 không mất cột.
-   Kiểm tra logo trên cả 8 trang, sidebar mở/thu gọn, desktop/mobile, Light/Dark Mode và PDF.
-   Không thay đổi dữ liệu D1, ảnh sản phẩm R2, API nghiệp vụ hoặc cấu hình production không cần thiết. Không commit secret.
-   Chạy kiểm thử/build hiện có; sửa lỗi phát sinh. Commit và push lên repository GitHub HVDComputer trước khi deploy Cloudflare Preview. Chờ chủ cửa hàng duyệt trước khi deploy Production.
-   Báo cáo file đã sửa, commit, kết quả kiểm thử, ảnh chụp giao diện logo và PDF mẫu, link Preview nếu triển khai thành công; nêu rõ phần chưa hoàn thành.

**Yêu cầu Agent:** thực hiện trực tiếp các thay đổi, không chỉ lập kế hoạch. Các kích thước, màu sắc và tiêu đề trong tài liệu là quy chuẩn đề xuất để tái hiện bố cục ảnh mẫu theo nhận diện HVDComputer.
