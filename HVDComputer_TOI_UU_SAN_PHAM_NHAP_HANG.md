# Yêu cầu chỉnh sửa HVDComputer — Sản phẩm và Nhập hàng

## 1. Phạm vi và nguyên tắc

Agent hãy trực tiếp kiểm tra và chỉnh sửa mã nguồn hiện tại của HVDComputer, không chỉ lập kế hoạch. Chỉ sửa hai trang Sản phẩm và Nhập hàng cùng API liên quan nếu cần. Giữ nguyên thiết kế xanh đen/xanh dương hiện tại, HTML/CSS/JavaScript, FE và BE riêng, Cloudflare D1, R2, Pages và Workers. Không làm mất dữ liệu, không khôi phục trường đã xóa, không thay đổi các nghiệp vụ khác. Giao diện tiếng Việt.

## 2. US-01 — Thu gọn trang Sản phẩm

### 2.1. Sáu ô thống kê

Giữ đủ sáu chỉ số và nguồn dữ liệu thực tế hiện tại:
- Tổng số sản phẩm.
- Tổng số lượng tồn kho.
- Linh kiện mới.
- Linh kiện cũ.
- Sản phẩm hết hàng.
- Giá vốn tồn kho.

Thu gọn toàn bộ cụm thống kê để chiếm tối đa khoảng 1/4 chiều cao vùng nội dung nhìn thấy trên desktop thông thường, không phải mỗi ô chiếm 1/4 trang. Ưu tiên sáu ô trên một hàng ở màn hình rộng; dùng CSS Grid, các ô bằng nhau, chiều cao mục tiêu 76–96px, padding 10–12px, gap 8–12px, nhãn 12–13px, số liệu 18–22px, icon 18–22px. Không cắt mất số tiền hoặc nhãn dài. Tablet dùng 3 cột, điện thoại 2 cột hoặc 1 cột nếu cần; không ép giới hạn chiều cao trên mobile. Không dùng khoảng trắng hoặc icon quá lớn.

### 2.2. Thanh tìm kiếm và bộ lọc

- Thu nhỏ ô Tìm sản phẩm, Trạng thái kinh doanh và toàn bộ bộ lọc hiện có; giữ nguyên chức năng, không tự ý bỏ bộ lọc.
- Desktop: bố trí theo một hàng, thứ tự đề xuất: tìm kiếm, danh mục, thương hiệu (nếu có), tình trạng mới/cũ, trạng thái kinh doanh, tồn kho, sắp xếp, nút đặt lại (nếu có), chuyển chế độ xem và xuất Excel. Nếu thiếu chỗ, xuống hàng có tổ chức.
- Chiều cao điều khiển 34–38px, gap 8px; ô tìm kiếm khoảng 220–280px, các select khoảng 120–160px, điều chỉnh theo nội dung. Dùng flex-wrap hoặc grid responsive, không kéo giãn từng ô hết chiều ngang.
- Giữ nhãn dễ hiểu, focus rõ ràng, không tràn ngang. Đưa danh sách sản phẩm lên gần thanh lọc, giảm khoảng trắng.
- Giữ nguyên tìm kiếm, lọc, phân trang, xem chi tiết, sửa/xóa và xuất file hiện có; không thêm biểu mẫu tạo sản phẩm.

## 3. US-02 — Mã sản phẩm tự sinh ngay khi mở trang Nhập hàng

- Xóa chữ “Tự sinh khi xác nhận” khỏi ô Mã sản phẩm. Hiển thị mã dự kiến thực tế ngay khi mở biểu mẫu hoặc bắt đầu dòng sản phẩm mới.
- Định dạng SP + 5 chữ số, ví dụ SP00001, SP00002, SP00003. SP00000 là mẫu định dạng; nếu CSDL chưa có mã, đề xuất bắt đầu SP00001. Nếu đã có dữ liệu, tiếp tục dãy hiện tại, không đánh lại mã cũ.
- Ô mã chỉ đọc. Khi chọn sản phẩm đã có qua gợi ý tên sản phẩm, hiển thị mã của sản phẩm đó, không cấp mã mới.
- Backend là nguồn cấp mã chính thức; không dùng số lượng bản ghi + 1, không sinh mã ngẫu nhiên, không chỉ dựa vào localStorage. Kiểm tra schema D1 hiện tại, dùng bộ đếm tăng dần bền vững và ràng buộc duy nhất phù hợp. Khởi tạo bộ đếm không thấp hơn mã lớn nhất đã cấp còn xác minh được; không tái sử dụng mã đã xóa.
- API cung cấp mã dự kiến; khi xác nhận, cấp mã chính thức bằng thao tác nguyên tử/an toàn đồng thời trong D1. Nếu mã dự kiến đã được người khác sử dụng, tự cập nhật mã chính thức và thông báo rõ; không ghi đè sản phẩm. Nhiều dòng tạo mới trong cùng phiếu phải có mã riêng, trừ các dòng thực sự cùng sản phẩm. Không tạo bản ghi sản phẩm rỗng chỉ để hiển thị mã.
- Sau khi xác nhận thành công, làm mới mã dự kiến. Không tăng tồn kho hai lần khi gửi lại yêu cầu. Nếu vượt 99999, không cắt chữ số hoặc quay vòng; báo giới hạn và yêu cầu thống nhất cách mở rộng định dạng.
- Nếu cần migration D1, tạo migration bổ sung an toàn, sao lưu trước, kiểm tra trùng mã hiện có và báo cáo nếu có xung đột; không tự sửa mã lịch sử.

## 4. US-03 — Bỏ Ghi chú phiếu, tối ưu ảnh trước khi tải lên R2

### 4.1. Ghi chú phiếu

Xóa ô Ghi chú phiếu khỏi biểu mẫu Nhập hàng. Bỏ ràng buộc bắt buộc nhập ở FE/BE nếu có. Giữ dữ liệu ghi chú lịch sử trong D1 và khả năng đọc phiếu cũ. Không xóa Ghi chú sản phẩm vì không nằm trong yêu cầu.

### 4.2. Ảnh sản phẩm

Giữ chức năng chọn ảnh sản phẩm; yêu cầu ở đây được hiểu là nén ảnh, không phải xóa ô ảnh. Giữ quy tắc tạo sản phẩm mới cần 1–5 ảnh, chỉ 1 ảnh cũng đủ; nhập thêm sản phẩm có sẵn không bắt buộc tải lại ảnh nếu đã có ảnh hợp lệ.

- Nén tại Frontend trước khi gửi bất kỳ byte ảnh nào lên R2 (kể cả luồng tải ảnh trực tiếp qua URL ký sẵn nếu có). Có thể dùng Canvas/createImageBitmap và Blob, không cần thêm framework.
- Thông số đề xuất: cạnh dài tối đa 1600px, giữ tỷ lệ, không phóng lớn ảnh nhỏ; ưu tiên WebP chất lượng 0.8, mục tiêu khoảng 200–400 KB/ảnh nếu khả thi mà vẫn rõ chữ và chi tiết linh kiện. Có thể giảm chất lượng/kích thước từng bước; không ép đạt mục tiêu bằng cách làm ảnh quá mờ. Dùng JPEG phù hợp nếu WebP không được hỗ trợ; giữ PNG/WebP có alpha khi cần. Không tăng dung lượng nếu ảnh gốc đã tối ưu và đáp ứng giới hạn.
- Kiểm tra định dạng ảnh thật, kích thước và khả năng giải mã; xử lý hướng ảnh đúng, báo lỗi tiếng Việt nếu không đọc/nén được. Không âm thầm tải ảnh gốc khi nén thất bại.
- Hiển thị ảnh xem trước, số ảnh, dung lượng trước/sau nén; cho bỏ/chọn lại ảnh. Có trạng thái đang xử lý và khóa gửi khi chưa hoàn tất nén; giải phóng object URL sau khi dùng.
- Backend xác thực quyền, loại tệp thực tế và giới hạn dung lượng theo cấu hình; lưu đúng MIME, phần mở rộng, khóa R2 duy nhất và metadata/đường dẫn trong D1. Không tải ảnh gốc song song. Không làm hỏng ảnh cũ hoặc xóa ảnh đang được tham chiếu; xử lý ảnh mồ côi khi giao dịch thất bại theo cơ chế an toàn.
- Không nén lại ảnh đã lưu trên R2 hàng loạt trong nhiệm vụ này.

## 5. US-04 — Sắp xếp lại bố cục Nhập hàng

Giữ một biểu mẫu thống nhất, không tách Thông tin sản phẩm và Thông tin giao dịch thành hai khung; không có trường Thao tác. Bố trí 3 cột desktop, 2 cột tablet, 1 cột mobile, các trường cùng chiều cao khoảng 38–42px. Thứ tự đề xuất (chỉ dùng trường đang tồn tại):

| Hàng | Cột 1 | Cột 2 | Cột 3 |
|---|---|---|---|
| 1 | Mã sản phẩm | Tên sản phẩm | Danh mục |
| 2 | Thương hiệu | Tình trạng sản phẩm | Sê-ri |
| 3 | Số lượng | Đơn giá nhập | Đơn giá bán |
| 4 | Bảo hành | Tồn tối thiểu | Thông số |
| 5 | Ngày nhập | Người bán / nhà cung cấp | Điện thoại |
| 6 | Phương thức thanh toán | Chi phí phát sinh | Ghi chú sản phẩm |

Vùng chọn ảnh gọn phía dưới, thumbnail nhỏ; nút Thêm dòng nhập dễ thấy. Tiếp theo là bảng Các sản phẩm trong phiếu, tổng tiền, nút Xác nhận nhập hàng và Lịch sử nhập hàng. Giữ thông tin giao dịch dùng chung khi thêm nhiều dòng, không reset nhầm. Không khôi phục Mã cá thể, Ngoại hình, Ngoại hình từng chiếc, Nguồn nhập, Tìm sản phẩm và ô Sản phẩm riêng. Giữ nhập chung hàng cũ/mới, sê-ri thực tế, kiểm tra trùng sê-ri và cập nhật tồn kho đúng.

## 6. Kiểm thử và nghiệm thu

- Kiểm tra desktop 1366x768 và 1920x1080, tablet và mobile: sáu ô thống kê gọn, bộ lọc thẳng hàng, danh sách xuất hiện sớm, không tràn/cắt chữ.
- Kiểm tra dữ liệu sáu chỉ số không đổi; các bộ lọc, sửa/xóa, chi tiết, xuất Excel vẫn hoạt động.
- Mở Nhập hàng thấy mã ngay; thử sản phẩm mới, sản phẩm có sẵn, nhiều dòng, tải lại trang, hai phiên nhập đồng thời, sản phẩm đã xóa và gửi lại yêu cầu. Không trùng mã, không tạo sản phẩm rỗng, không nhân đôi tồn kho.
- Ghi chú phiếu không còn trên giao diện, phiếu lịch sử vẫn đọc được.
- Thử 1 ảnh và 5 ảnh, ảnh lớn, ảnh nhỏ, ảnh sai định dạng, ảnh xoay, bỏ ảnh, lỗi mạng. Kiểm tra dung lượng request thực tế và đối tượng R2 để xác nhận ảnh đã nén trước khi gửi; không lưu thêm bản gốc. Thử 0 ảnh và 6 ảnh theo đúng quy tắc.
- Kiểm tra nhập hàng thành công, tồn kho, sê-ri, giá và ảnh hiển thị đúng trên Sản phẩm; không ảnh hưởng Bán hàng, hóa đơn và bảo hành.

## 7. GitHub và triển khai

1. Kiểm tra mã nguồn, API, schema và cấu hình hiện tại; chỉnh sửa tối thiểu, không tạo dự án mới.
2. Chạy kiểm thử FE/BE và migration trên môi trường thử nghiệm nếu cần. Không dùng dữ liệu giả thay API production.
3. Commit và push lên repository GitHub HVDComputer trước khi deploy. Không commit token, secret hoặc thông tin khách hàng.
4. Deploy Cloudflare Preview, kiểm tra D1/R2 thử nghiệm; báo cáo ảnh trước/sau và dung lượng ảnh trước/sau. Chờ chủ dự án duyệt trước khi deploy Production Pages/Workers và áp dụng migration production nếu có.
5. Báo cáo từng US, file thay đổi, kết quả kiểm thử, commit hash, URL Preview, migration và vấn đề còn tồn tại. Không tuyên bố đã hoàn thành khi chưa kiểm chứng.
