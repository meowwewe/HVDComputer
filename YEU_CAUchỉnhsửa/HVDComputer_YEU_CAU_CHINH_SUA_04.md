# HVDComputer – Chỉnh sửa lần 04: Đơn giản hóa trang Nhập hàng

## 1. Phạm vi
Chỉnh sửa trực tiếp dự án HVDComputer hiện tại. Giữ nguyên HTML, CSS, JavaScript thuần, Frontend và Backend riêng biệt, Cloudflare D1, R2, Pages và Workers. Yêu cầu này ưu tiên hơn các thiết kế nhập hàng trước đó nếu có mâu thuẫn.

## 2. US-01 – Bỏ trường Thao tác
- Xóa nhãn và ô lựa chọn Thao tác, bao gồm hai lựa chọn Nhập thêm sản phẩm có sẵn và Tạo sản phẩm mới.
- Không tạo thêm ô Tìm sản phẩm hoặc Sản phẩm riêng biệt.
- Tích hợp gợi ý sản phẩm có sẵn vào ô Tên sản phẩm. Khi chọn gợi ý, sử dụng ID sản phẩm tương ứng và tự điền thông tin phù hợp. Cho phép nhập tên mới nếu chưa có sản phẩm phù hợp.
- Backend tự xác định tạo mới hay nhập thêm dựa trên ID sản phẩm đã chọn và dữ liệu đã xác thực. Không tự gộp sản phẩm chỉ vì trùng tên; cần phân biệt danh mục, model, tình trạng cũ/mới và thông số nếu có. Nếu có kết quả mơ hồ, yêu cầu chọn đúng sản phẩm ngay trong ô tên.
- Mã sản phẩm mới do hệ thống tự sinh, bảo đảm duy nhất; sản phẩm có sẵn giữ nguyên mã. Không yêu cầu người dùng chọn chế độ thao tác.
- Rà soát validation Frontend và Backend để không còn bắt buộc trường Thao tác do người dùng nhập. Có thể giữ cơ chế phân biệt nội bộ nếu cần.

## 3. US-02 – Gộp Thông tin sản phẩm và Thông tin giao dịch
- Bỏ hai khung riêng và hai tiêu đề Thông tin sản phẩm, Thông tin giao dịch. Gộp thành một khung biểu mẫu Nhập hàng duy nhất.
- Bố trí đề xuất theo từng hàng, ba cột trên máy tính, tự co về hai hoặc một cột trên màn hình nhỏ:

| Cột 1 | Cột 2 | Cột 3 |
|---|---|---|
| Mã sản phẩm | Tên sản phẩm | Danh mục |
| Thương hiệu (nếu đang có) | Tình trạng sản phẩm | Số sê-ri (nếu có) |
| Số lượng | Đơn giá nhập | Đơn giá bán |
| Bảo hành (tháng) | Tồn tối thiểu | Thông số kỹ thuật |
| Ngày nhập | Người bán / nhà cung cấp | Điện thoại |
| Phương thức thanh toán | Chi phí phát sinh | Ảnh sản phẩm |
| Ghi chú sản phẩm | Ghi chú phiếu | |

- Giữ các trường nghiệp vụ hiện có ngoài trường Thao tác; không tự bổ sung trường bắt buộc mới. Không khôi phục mã cá thể, ngoại hình, ngoại hình từng chiếc, nguồn nhập hoặc các ô tìm/chọn sản phẩm riêng đã bị loại bỏ.
- Nút Thêm dòng nhập nằm cuối biểu mẫu, tiếp theo là bảng Các sản phẩm trong phiếu, tổng tiền và nút Xác nhận nhập hàng. Giữ Lịch sử nhập hàng bên dưới.
- Khi thêm dòng, chỉ đặt lại thông tin của dòng sản phẩm cần thiết; giữ thông tin giao dịch chung cho cả phiếu (ngày, nhà cung cấp, điện thoại, thanh toán, chi phí, ghi chú phiếu). Không nhân chi phí phát sinh theo số dòng.
- Cho phép thêm nhiều dòng, bỏ dòng trước khi xác nhận. Chỉ lưu giao dịch chính thức và tăng tồn kho khi xác nhận thành công; không tạo trùng sản phẩm khi gửi lại yêu cầu.
- Ngày nhập mặc định theo ngày hiện tại tại Việt Nam, định dạng hiển thị dd/MM/yyyy. Tiền hiển thị VNĐ. Việt hóa nút chọn ảnh.

## 4. Bảo toàn nghiệp vụ và dữ liệu
- Cho phép hàng cũ và mới trong cùng phiếu; tình trạng theo từng dòng. Không tái tạo lỗi tình trạng sản phẩm phải khớp loại phiếu nhập.
- Sản phẩm mới cần 1–5 ảnh; sản phẩm đã có ảnh không bắt buộc tải lại. Lưu ảnh R2, dữ liệu D1.
- Giữ đúng sê-ri đã nhập, không thay bằng mã cá thể nội bộ; kiểm tra trùng sê-ri theo quy tắc hiện hành. Sản phẩm có sê-ri theo dõi từng chiếc, không có sê-ri theo dõi theo lô theo nghiệp vụ hiện tại.
- Giữ nguyên giá vốn lịch sử, bảo hành, hóa đơn, liên kết khách hàng và tồn kho. Không xóa dữ liệu hoặc thay đổi schema không cần thiết. Nếu cần migration, sao lưu và kiểm thử trước.
- Duy trì xác thực, validation phía Backend, tính nguyên tử của giao dịch D1 và chống gửi trùng. Nếu tải ảnh hoặc xác nhận thất bại, không làm tăng tồn kho một phần; giữ dữ liệu biểu mẫu để người dùng thử lại an toàn.

## 5. Tiêu chí nghiệm thu
- Không còn trường Thao tác hoặc hai khung thông tin tách riêng.
- Tạo sản phẩm mới và nhập thêm sản phẩm có sẵn đều hoạt động qua ô Tên sản phẩm.
- Sản phẩm trùng tên nhưng khác tình trạng hoặc model không bị gộp sai.
- Nhập một ảnh, nhiều ảnh, nhập thêm không tải lại ảnh khi đã có ảnh đều hoạt động đúng.
- Nhập nhiều dòng cũ/mới cùng phiếu; thông tin giao dịch được giữ khi thêm dòng; tổng tiền và chi phí chính xác.
- Sê-ri, giá, bảo hành, ảnh, tồn kho và lịch sử nhập hiển thị đúng sau khi tải lại trang.
- Kiểm tra giao diện máy tính và điện thoại, lỗi API, gửi trùng, và không ảnh hưởng Bán hàng, Sản phẩm, Bảo hành, Tổng quan.

## 6. GitHub và triển khai
1. Kiểm tra mã nguồn hiện tại và xác định các file cần sửa.
2. Thực hiện trực tiếp, kiểm thử và cập nhật tài liệu tiến độ.
3. Commit và push lên repository HVDComputer trước khi triển khai; không đưa bí mật lên GitHub.
4. Deploy Cloudflare Pages và Workers nếu Backend thay đổi; áp dụng migration an toàn nếu có.
5. Xác minh phiên bản thực tế sau deploy. Không tuyên bố thành công nếu chưa kiểm tra hoặc thiếu quyền.

Commit đề xuất: `Don gian hoa bieu mau nhap hang va bo truong thao tac`

Báo cáo các file đã sửa, cách tự xác định sản phẩm, kết quả kiểm thử, commit, trạng thái deploy và các hạn chế còn lại. Không chỉ lập kế hoạch hoặc đưa mã minh họa.
