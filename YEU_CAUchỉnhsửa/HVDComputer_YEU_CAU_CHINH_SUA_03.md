# HVDCOMPUTER – YÊU CẦU CHỈNH SỬA LẦN 3

## 1. Phạm vi thực hiện

Chỉnh sửa trực tiếp dự án HVDComputer hiện tại. Giữ nguyên 8 mục menu, Frontend HTML/CSS/JavaScript thuần, Backend Cloudflare Workers, D1, R2 và Cloudflare Pages. Không tạo repository mới. Yêu cầu mới này được ưu tiên nếu mâu thuẫn với tài liệu trước đó, đặc biệt là quyền sửa và xóa sản phẩm.

## 2. US-01 – Bỏ mã cá thể khỏi giao diện, sửa sê-ri trên hóa đơn

Hiện trạng: hóa đơn bán hàng hiển thị cột “Mã cá thể / sê-ri” và giá trị dạng LK-UUID thay vì sê-ri thực tế đã nhập tại Nhập hàng.

- Bỏ mã cá thể khỏi các biểu mẫu, bảng, trang chi tiết, tìm kiếm và file xuất dành cho người dùng. Chỉ hiển thị trường “Sê-ri” khi cần nhận diện từng linh kiện.
- Không yêu cầu người dùng nhập mã cá thể. Giữ ID nội bộ, khóa chính, khóa ngoại và mã kỹ thuật nếu cần để bảo toàn quan hệ dữ liệu và chống bán trùng; không hiển thị chúng thay cho sê-ri.
- Kiểm tra toàn bộ luồng Nhập hàng → D1 → Sản phẩm → Bán hàng → Hóa đơn → Bảo hành. Truy vết nguyên nhân thực tế khiến hóa đơn lấy nhầm mã nội bộ.
- Lấy đúng sê-ri của linh kiện được chọn bán, đã lưu khi nhập hàng. Không lấy mã sản phẩm, UUID hoặc sê-ri của linh kiện khác cùng mẫu.
- Lưu sê-ri tại thời điểm bán trong chi tiết đơn hàng hoặc cơ chế snapshot tương đương để hóa đơn cũ không bị thay đổi khi sửa sản phẩm.
- Đối với hàng không có sê-ri, hiển thị “Không có sê-ri”; không tự sinh sê-ri giả. Hàng có nhiều sê-ri phải thể hiện đúng từng chiếc, không gộp mất thông tin.
- Đổi tên cột hóa đơn thành “Sê-ri”. Áp dụng cho xem hóa đơn, in và lưu PDF, các bản xuất liên quan nếu có.
- Với đơn cũ, chỉ khôi phục sê-ri từ liên kết dữ liệu đáng tin cậy; không suy đoán hoặc ghi đè lịch sử. Báo cáo các bản ghi không thể khôi phục.

Nghiệm thu: nhập thử linh kiện với sê-ri SN02, bán đúng linh kiện đó, hóa đơn và bảo hành phải hiển thị SN02, không phải LK-UUID. Kiểm thử thêm hai linh kiện cùng mẫu nhưng khác sê-ri và hàng không có sê-ri.

## 3. US-02 – Cho phép sửa và xóa sản phẩm

Thay thế yêu cầu cũ chỉ cho xem sản phẩm. Tại mục Sản phẩm, bổ sung cột Thao tác với nút Sửa và Xóa; giữ chức năng nhấn vào sản phẩm để xem chi tiết. Có thể đặt thêm hai nút tại trang chi tiết.

### Sửa sản phẩm

- Mở biểu mẫu có sẵn dữ liệu hiện tại. Cho sửa tên, danh mục, thương hiệu, tình trạng, giá bán, thời gian bảo hành mặc định, thông số, ghi chú và ảnh theo cấu trúc dữ liệu hiện có.
- Cho sửa sê-ri của cá thể khi nhập sai nếu hợp lệ, kiểm tra trùng theo quy tắc hiện hành; không làm thay đổi sê-ri snapshot của giao dịch đã hoàn thành.
- Không cho sửa trực tiếp số lượng tồn hoặc giá vốn lịch sử làm sai lệch nhập bán. Các điều chỉnh nghiệp vụ phải đi qua quy trình phù hợp.
- Kiểm tra dữ liệu ở cả FE và BE; lưu thực tế vào D1, cập nhật ảnh R2 nếu thay đổi. Sau khi lưu thành công, tải lại danh sách và chi tiết; thông báo bằng tiếng Việt. Nếu lỗi, giữ dữ liệu đang nhập.

### Xóa sản phẩm

- Hiển thị hộp thoại xác nhận có tên sản phẩm. Chỉ thực hiện khi người dùng xác nhận.
- Xóa thực tế khỏi D1 đối với sản phẩm không còn tồn kho và không có liên kết nghiệp vụ cần giữ. Với sản phẩm có lịch sử nhập, bán, bảo hành, báo giá hoặc liên kết cần bảo toàn, dùng xóa mềm/ngừng kinh doanh; ẩn khỏi danh sách mặc định và lựa chọn giao dịch mới. Nếu còn tồn kho khả dụng, chặn xóa và hướng dẫn xử lý tồn kho trước.
- Không xóa dây chuyền hóa đơn, phiếu nhập, bảo hành hoặc dữ liệu khách hàng. Không xóa ảnh R2 còn được tham chiếu.
- Bổ sung hoặc tái sử dụng API sửa/xóa có xác thực; xử lý lỗi và kiểm tra ràng buộc tại Backend. Không chỉ xóa dòng trên giao diện.

Nghiệm thu: sửa giá bán và tên, tải lại trang vẫn thấy giá trị mới; xóa sản phẩm đủ điều kiện, tải lại không còn sản phẩm; sản phẩm có lịch sử vẫn giữ được hóa đơn và bảo hành; hủy xác nhận không thay đổi dữ liệu.

## 4. US-03 – Việt hóa toàn bộ trạng thái và giá trị hiển thị

Tại Bán hàng → Đơn hàng gần đây, đổi `hoan_thanh` thành “Hoàn thành”. Rà soát toàn bộ 8 trang, trang chi tiết, bộ lọc, thông báo, hóa đơn, báo giá và file xuất để không hiển thị mã trạng thái kỹ thuật cho người dùng.

Ví dụ ánh xạ (đối chiếu với enum thực tế trước khi áp dụng):

| Giá trị kỹ thuật | Nhãn hiển thị |
|---|---|
| hoan_thanh | Hoàn thành |
| cho_xu_ly | Chờ xử lý |
| dang_xu_ly | Đang xử lý |
| da_huy | Đã hủy |
| con_hang | Còn hàng |
| het_hang | Hết hàng |
| con_han | Còn hạn |
| het_han | Hết hạn |
| tien_mat | Tiền mặt |
| chuyen_khoan | Chuyển khoản |

- Ảnh hóa đơn hiện tại cũng hiển thị “Phương thức: tien_mat”; sửa thành “Phương thức: Tiền mặt”.
- Tạo hàm hoặc bảng ánh xạ dùng chung; kiểm kê đầy đủ trạng thái thực tế, không giới hạn ở ví dụ trên. Không tự đổi giá trị enum trong D1/API nếu không cần thiết. Bộ lọc gửi giá trị kỹ thuật đúng nhưng hiển thị tiếng Việt.
- Không để lộ mã chưa ánh xạ; xử lý giá trị chưa xác định bằng nhãn phù hợp và ghi nhận lỗi để bổ sung.

Nghiệm thu: đơn hoàn thành hiển thị “Hoàn thành” ở danh sách, chi tiết và file xuất; bộ lọc vẫn hoạt động; phương thức thanh toán và trạng thái bảo hành hiển thị đúng tiếng Việt.

## 5. US-04 – Tra cứu bảo hành theo 4 tiêu chí

Tại mục Kiểm tra bảo hành, hỗ trợ đầy đủ:

1. Số điện thoại khách hàng (SĐT).
2. Sê-ri linh kiện thực tế.
3. Tên khách hàng (KH).
4. Mã bảo hành.

Đề xuất giao diện gọn: một ô tìm kiếm, bộ chọn tiêu chí (Tất cả, SĐT, Sê-ri, Tên khách hàng, Mã bảo hành), nút Tra cứu và nút Xóa bộ lọc. Có thể nhấn Enter để tìm.

- Tìm kiếm qua API Backend và dữ liệu D1 thực tế, liên kết bảo hành với chi tiết đơn bán, linh kiện và khách hàng. Không tra cứu bằng mã cá thể nội bộ thay cho sê-ri.
- Chuẩn hóa khoảng trắng và định dạng SĐT Việt Nam (0/+84 khi phù hợp); tìm tên không phân biệt hoa thường, ưu tiên hỗ trợ có dấu/không dấu. Sê-ri và mã bảo hành ưu tiên khớp chính xác, không làm mất số 0 đầu hoặc ký tự có ý nghĩa.
- Nếu chưa có mã bảo hành riêng, bổ sung mã duy nhất, ổn định, tự sinh khi tạo bảo hành từ đơn bán; migration an toàn cho bản ghi cũ, không đổi mã đã cấp.
- Hiển thị tất cả kết quả phù hợp nếu một khách có nhiều linh kiện; không tự chọn nhầm bản ghi. Có phân trang nếu cần.
- Kết quả gồm mã bảo hành, tên khách hàng, SĐT, tên sản phẩm, sê-ri, mã đơn hàng, ngày mua, thời hạn bảo hành, ngày hết hạn, số ngày còn lại và trạng thái tiếng Việt. Giữ chức năng xem chi tiết và xử lý bảo hành hiện có.
- Tính hạn theo ngày bán và chính sách tại thời điểm bán. Không dùng ngày nhập. Không trả về thông tin khách hàng cho người chưa đăng nhập.
- Có trạng thái đang tải, không tìm thấy và lỗi kết nối. Dùng truy vấn SQL tham số hóa và chỉ mục phù hợp.

Nghiệm thu: cùng một bản ghi có thể tìm được bằng cả bốn tiêu chí; tên trùng trả về đúng nhiều kết quả; số điện thoại có định dạng khác nhau vẫn tìm đúng; sê-ri không tồn tại trả về thông báo rõ ràng; bảo hành hết hạn hiển thị chính xác.

## 6. Kiểm thử, GitHub và triển khai

- Đọc mã nguồn và schema D1 hiện tại trước khi sửa. Kiểm tra API, migrations và các liên kết dữ liệu. Sao lưu dữ liệu trước migration sản xuất; thử migration trên môi trường kiểm thử.
- Không xóa dữ liệu lịch sử, không reset D1, không ghi đè ảnh R2, không đưa dữ liệu thử hoặc bí mật lên GitHub.
- Kiểm thử từng US và kiểm thử hồi quy Nhập hàng (bao gồm chọn 1 ảnh), Sản phẩm, Bán hàng, Tổng quan, Khách hàng, Báo giá và Bảo hành. Kiểm tra tồn kho, doanh thu và lợi nhuận không sai lệch sau sửa/xóa.
- Cập nhật tài liệu tiến độ, ghi rõ nguyên nhân lỗi thực tế, file sửa, migration, API, kết quả kiểm thử và hạn chế còn lại.
- Commit và push lên repository GitHub HVDComputer hiện tại trước khi deploy. Commit đề xuất: `Sua seri hoa don, quan ly san pham va tra cuu bao hanh`.
- Sau khi push thành công và kiểm thử đạt, triển khai Backend Workers và Frontend Pages theo cấu hình hiện có; áp dụng migration cần thiết theo thứ tự tương thích. Kiểm tra lại website thực tế và API. Không tuyên bố thành công nếu chưa xác minh.
- Nếu thiếu quyền hoặc có nguy cơ mất dữ liệu, dừng thao tác có rủi ro và báo người dùng. Không tự mở rộng phạm vi.

Hãy thực hiện trực tiếp trên mã nguồn, không chỉ phân tích hoặc đưa mã minh họa. Báo cáo kết quả theo từng US, commit GitHub và trạng thái triển khai.
