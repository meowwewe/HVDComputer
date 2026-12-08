# YÊU CẦU CHỈNH SỬA WEBSITE HVDCOMPUTER

Hãy tiếp tục chỉnh sửa trực tiếp dự án HVDComputer hiện tại. Không tạo dự án mới, không thay đổi kiến trúc Frontend, Backend và không làm ảnh hưởng đến các chức năng đang hoạt động.

## 1. Cải thiện thanh menu điều hướng

Hiện tại thanh menu bên trái chưa có hiệu ứng phân biệt trang đang được sử dụng.

- Khi người dùng đang ở trang nào thì mục menu tương ứng phải được làm nổi bật.
- Sử dụng nền xanh dương nhạt, chữ xanh dương đậm, tăng độ đậm của chữ và thêm đường viền xanh dương bên trái mục đang được chọn.
- Bo góc nhẹ cho các mục menu, thêm hiệu ứng hover và CSS transition khoảng 0.2–0.3 giây.
- Tự động xác định trang hiện tại thông qua URL bằng JavaScript.
- Khi tải lại trang, mục menu đang sử dụng vẫn phải được làm nổi bật.
- Tại trang chi tiết sản phẩm, mục Sản phẩm vẫn phải được làm nổi bật.
- Bổ sung biểu tượng phù hợp cho từng mục menu.
- Áp dụng đồng nhất trên cả 8 trang, hỗ trợ chế độ sáng và tối.

Giữ nguyên tên và thứ tự 8 mục menu hiện tại. Sử dụng thành phần menu, CSS và JavaScript dùng chung, không viết lại logic riêng cho từng trang.

## 2. Thiết kế lại trang Sản phẩm

### 2.1. Loại bỏ các thành phần không cần thiết

Xóa khỏi giao diện trang Sản phẩm:

- Toàn bộ khung Thêm sản phẩm mẫu và biểu mẫu nhập thông tin sản phẩm.
- Nút Lưu sản phẩm.
- Chức năng thêm, sửa, xóa sản phẩm.
- Chức năng nhập sản phẩm từ Excel.
- Cột Thao tác trong bảng danh sách.

Trang Sản phẩm chỉ có nhiệm vụ hiển thị, tìm kiếm, lọc và xem chi tiết các sản phẩm trong kho. Không xóa các API, bảng dữ liệu hoặc nghiệp vụ tạo sản phẩm đang được sử dụng bởi chức năng Nhập hàng.

### 2.2. Bố cục trang Sản phẩm mới

1. Tiêu đề Sản phẩm.
2. Các thẻ thống kê nhanh.
3. Thanh tìm kiếm và bộ lọc.
4. Danh sách sản phẩm.
5. Phân trang.

Các thẻ thống kê gồm tổng số sản phẩm, tổng số lượng linh kiện tồn kho, số lượng linh kiện mới, số lượng linh kiện cũ, số sản phẩm hết hàng và tổng giá vốn tồn kho. Tất cả số liệu phải lấy từ Cloudflare D1 thông qua Backend API.

### 2.3. Thanh tìm kiếm và bộ lọc

- Tìm kiếm theo tên, mã sản phẩm, số sê-ri hoặc mã cá thể.
- Lọc theo danh mục, thương hiệu, tình trạng cũ/mới và tình trạng tồn kho.
- Sắp xếp theo tên, giá bán, số lượng tồn và ngày nhập.
- Nút đặt lại bộ lọc.
- Nút xuất danh sách Excel.

Bố trí các thành phần gọn gàng, đồng nhất về chiều cao và khoảng cách.

### 2.4. Danh sách sản phẩm

Hiển thị bảng với các cột: Hình ảnh, Mã sản phẩm, Tên sản phẩm, Danh mục, Thương hiệu, Tình trạng cũ/mới, Số lượng tồn kho, Giá bán, Trạng thái.

- Hình ảnh lấy từ Cloudflare R2, có ảnh mặc định nếu chưa có hình ảnh.
- Giá bán hiển thị theo định dạng tiền Việt Nam.
- Hàng mới: nhãn xanh dương; hàng cũ: nhãn cam.
- Còn hàng: xanh lá; sắp hết hàng: cam; hết hàng: đỏ.
- Khi di chuột vào dòng sản phẩm, làm nổi bật nhẹ và chuyển con trỏ thành pointer.
- Khi nhấn vào dòng sản phẩm, chuyển đến trang chi tiết sản phẩm.
- Hỗ trợ phân trang và thông báo rõ ràng khi không có sản phẩm.
- Không hiển thị nút thêm, sửa hoặc xóa.

## 3. Xây dựng trang Chi tiết sản phẩm

Tạo trang riêng, ví dụ `chi-tiet-san-pham.html?id=123`. Khi nhấn vào sản phẩm, lấy ID và gọi Backend API để hiển thị dữ liệu thực tế.

### 3.1. Thông tin chung

Hiển thị hình ảnh, bộ sưu tập ảnh nếu có, tên sản phẩm, mã sản phẩm, danh mục, thương hiệu, tình trạng cũ/mới, giá bán, giá vốn, số lượng tồn kho, lợi nhuận dự kiến, thời gian bảo hành, trạng thái, thông số kỹ thuật và ghi chú.

### 3.2. Danh sách linh kiện thực tế trong kho

Hiển thị các cá thể hoặc lô hàng thuộc sản phẩm đang xem, gồm:

- Mã cá thể, số sê-ri, tình trạng ngoại hình.
- Ngày nhập, nguồn nhập, giá nhập thực tế, giá bán.
- Số lượng, thời gian bảo hành, trạng thái linh kiện.

Đối với linh kiện cũ, hiển thị riêng từng cá thể để phân biệt giá vốn, tình trạng và số sê-ri.

### 3.3. Lịch sử giao dịch

Tích hợp các thẻ nội dung:

- Thông tin sản phẩm.
- Linh kiện trong kho.
- Lịch sử nhập hàng: mã phiếu nhập, ngày nhập, số lượng, giá nhập và nguồn nhập.
- Lịch sử bán hàng: mã đơn hàng, ngày bán, khách hàng, số lượng và giá bán.

### 3.4. Điều hướng

- Có nút Quay lại danh sách sản phẩm.
- Có đường dẫn điều hướng: Sản phẩm / Chi tiết sản phẩm.
- Giữ nguyên trạng thái làm nổi bật mục Sản phẩm trên thanh menu.
- Ưu tiên khôi phục bộ lọc và trang danh sách trước đó khi quay lại.
- Không có chức năng thêm, sửa hoặc xóa tại trang chi tiết.

## 4. Điều chỉnh chức năng Nhập hàng

Do đã loại bỏ chức năng thêm sản phẩm tại trang Sản phẩm, cần đảm bảo việc tạo sản phẩm mới được thực hiện tại trang Nhập hàng.

Khi nhập hàng, cho phép:

- Chọn sản phẩm đã tồn tại hoặc tạo sản phẩm mới nếu chưa có trong hệ thống.
- Nhập thông tin sản phẩm mới, tải hình ảnh lên R2.
- Nhập giá vốn, giá bán, số lượng, số sê-ri, tình trạng cũ/mới.
- Nhập thời gian bảo hành, thông số kỹ thuật và ghi chú.

Sau khi xác nhận phiếu nhập thành công:

- Lưu dữ liệu vào Cloudflare D1 và tự động cập nhật tồn kho.
- Sản phẩm mới tự động xuất hiện trong trang Sản phẩm.
- Sản phẩm đã tồn tại được cập nhật số lượng và bổ sung cá thể hoặc lô nhập tương ứng.
- Không tạo trùng sản phẩm ngoài ý muốn.
- Không làm sai lệch giá vốn của các linh kiện đã nhập trước đó.

## 5. Yêu cầu kỹ thuật

- Giữ nguyên HTML, CSS, JavaScript thuần.
- Giữ nguyên cấu trúc Frontend và Backend riêng biệt.
- Tiếp tục sử dụng Cloudflare D1 và R2.
- Tái sử dụng API hiện tại nếu phù hợp.
- Bổ sung API xem chi tiết sản phẩm và lịch sử giao dịch nếu chưa có.
- Không sử dụng dữ liệu giả, không làm mất dữ liệu hiện tại.
- Không xóa bảng hoặc cột trong cơ sở dữ liệu khi không cần thiết.
- Không thay đổi các chức năng khác ngoài phạm vi yêu cầu.
- Toàn bộ giao diện sử dụng tiếng Việt, bao gồm cả các nút chọn tệp đang hiển thị tiếng Anh.
- Đảm bảo giao diện tương thích với máy tính và điện thoại.

## 6. Kiểm thử và cập nhật GitHub

1. Kiểm tra hiệu ứng thanh menu trên cả 8 trang.
2. Kiểm tra trạng thái menu khi tải lại trang.
3. Kiểm tra danh sách sản phẩm.
4. Kiểm tra tìm kiếm và bộ lọc.
5. Kiểm tra chức năng xem chi tiết sản phẩm.
6. Kiểm tra lịch sử nhập và bán.
7. Kiểm tra tạo sản phẩm mới từ chức năng Nhập hàng.
8. Kiểm tra cập nhật tồn kho.
9. Kiểm tra kết nối D1 và R2.
10. Kiểm tra không ảnh hưởng các chức năng khác.
11. Cập nhật tài liệu yêu cầu và tiến độ dự án.
12. Commit và push lên repository GitHub HVDComputer.
13. Sau khi push thành công mới triển khai bản cập nhật lên Cloudflare Pages và Workers nếu Backend có thay đổi.
14. Kiểm tra website sau khi triển khai.

Nội dung commit đề xuất:

```text
Cap nhat menu dieu huong va thiet ke lai trang san pham
```

## 7. Luồng hoạt động mong muốn

Nhập hàng (tạo sản phẩm mới hoặc nhập thêm hàng) → Cloudflare D1 + R2 (lưu thông tin và hình ảnh) → Sản phẩm (tự động hiển thị danh sách hàng hóa) → Chi tiết sản phẩm (thông tin, tồn kho, lịch sử giao dịch).

Nhập hàng là nơi tạo và bổ sung hàng hóa; Sản phẩm chỉ là nơi xem, tìm kiếm và tra cứu hàng hóa. Các thẻ thống kê nhanh, biểu tượng menu và lịch sử giao dịch là cải tiến bổ sung, không làm tăng số lượng menu chính.

Hãy thực hiện trực tiếp trên mã nguồn hiện tại, không chỉ phân tích hoặc đưa ra mã minh họa. Báo cáo các file đã chỉnh sửa, kết quả kiểm thử, commit GitHub và trạng thái triển khai.
