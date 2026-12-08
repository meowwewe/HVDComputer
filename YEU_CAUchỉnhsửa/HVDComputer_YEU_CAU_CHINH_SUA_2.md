# HVDCOMPUTER — YÊU CẦU CHỈNH SỬA LẦN 2

## 0. Nhiệm vụ và phạm vi

Hãy trực tiếp chỉnh sửa dự án HVDComputer hiện tại theo 5 yêu cầu dưới đây, căn cứ tài liệu “Những mục cần sửa đổi_2.docx” và 4 ảnh tham chiếu: Nhập hàng, Bán hàng, Build PC HACOM, Khách hàng. Yêu cầu mới này được ưu tiên nếu mâu thuẫn với tài liệu thiết kế cũ. Không tạo dự án hoặc repository mới.

- Giữ riêng `frontend/` (HTML, CSS, JavaScript thuần) và `backend/` (Cloudflare Workers), D1 lưu dữ liệu, R2 lưu ảnh, Pages triển khai FE.
- Giữ nguyên 8 mục menu, hiệu ứng active/hover đã làm, giao diện tiếng Việt, nhận diện HVDComputer. Không thêm phân hệ ngoài phạm vi.
- Trang Sản phẩm tiếp tục chỉ hiển thị, tìm kiếm, lọc và xem chi tiết; không khôi phục form thêm/sửa/xóa tại đó.
- Kiểm tra mã nguồn, API và schema thực tế trước khi sửa; tái sử dụng thành phần hiện có. Không giả định tên cột hoặc API chưa kiểm tra.
- Không dùng dữ liệu giả thay cho API; không xóa dữ liệu hiện có. Mọi thay đổi schema phải qua migration tương thích và sao lưu trước khi áp dụng sản xuất.

## 1. Tổng quan — sửa bộ lọc thời gian

### Hiện trạng
Chọn mốc thời gian nhưng ngày tháng chưa nhảy đúng theo lựa chọn.

### Yêu cầu
- Khi chọn mốc có sẵn, tự động cập nhật ô Từ ngày và Đến ngày tương ứng, đồng thời tải lại thống kê và biểu đồ theo cùng khoảng thời gian.
- Với các mốc hiện có như hôm nay, tuần này, tháng này, năm nay (nếu có), tính đúng ngày bắt đầu/kết thúc theo lịch; tuần tính từ thứ Hai đến Chủ nhật. Khoảng tùy chọn cho phép nhập hai ngày và kiểm tra thứ tự hợp lệ.
- Dùng múi giờ Asia/Ho_Chi_Minh, hiển thị dd/MM/yyyy. Backend thống nhất quy ước lọc ngày; nếu dùng timestamp, lọc từ đầu ngày bắt đầu đến trước đầu ngày kế tiếp của ngày kết thúc.
- Không chỉ đổi chữ trên giao diện; tham số API, số liệu doanh thu, lợi nhuận, đơn hàng và biểu đồ phụ thuộc thời gian phải thực sự cập nhật. Chỉ số tồn kho hiện tại phải ghi rõ là tồn hiện tại nếu không tính tồn lịch sử.
- Xử lý trạng thái đang tải, lỗi và không có dữ liệu; tránh phản hồi cũ ghi đè lựa chọn mới.

### Nghiệm thu
Chuyển liên tục giữa các mốc, kiểm tra ngày hiển thị và dữ liệu D1 khớp; kiểm thử đầu/cuối tháng, năm, khoảng tùy chọn và giao dịch sát nửa đêm.

## 2. Nhập hàng — gộp thành một biểu mẫu

### Hiện trạng theo ảnh
Trang có khung thông tin phiếu nhập ở trên và khung “Thêm sản phẩm vào phiếu” riêng ở dưới, thao tác bị chia nhỏ.

### Bố cục mới
Chỉ còn một khung chính **Nhập hàng** và một khung **Lịch sử nhập hàng** bên dưới. Không giữ hai biểu mẫu tách biệt như hiện tại. Bố trí các trường theo nhóm thông tin sản phẩm và thông tin giao dịch trong cùng khung, có nhãn rõ ràng.

| STT | Trường | Cách xử lý |
|---|---|---|
| 1 | Mã sản phẩm | Tự sinh dạng SP00000 (ví dụ SP00001), chỉ đọc; sản phẩm đã tồn tại dùng lại mã cũ |
| 2 | Chọn ảnh | Chọn tệp, xem trước, lưu R2; D1 lưu khóa ảnh |
| 3 | Danh mục | Chọn từ danh mục hiện có như VGA, RAM, CPU |
| 4 | Tên sản phẩm | Nhập tên hoặc tìm chọn sản phẩm đã có |
| 5 | Số sê-ri | Nhập nếu có; quản lý riêng từng chiếc có sê-ri |
| 6 | Số lượng | Số nguyên dương |
| 7 | Loại nhập | Cũ hoặc mới |
| 8 | Bảo hành | Số tháng, cho phép 0 nếu không bảo hành; ghi rõ đơn vị |
| 9 | Đơn giá nhập | VNĐ, không âm |
| 10 | Đơn giá bán | VNĐ, không âm |
| 11 | Ghi chú | Thông tin bổ sung |
| 12 | Ngày nhập | Mặc định ngày hiện tại tại Việt Nam |
| 13 | Nguồn nhập | Tên nhà cung cấp hoặc cá nhân bán hàng |
| 14 | Điện thoại | Số điện thoại nguồn nhập, lưu dạng chuỗi |
| 15 | Phương thức thanh toán | Tiền mặt hoặc chuyển khoản, giữ lựa chọn hợp lệ đang có |

- Nút chính: **Xác nhận nhập hàng**, đặt cuối biểu mẫu. Không bắt người dùng tạo sản phẩm mẫu ở trang khác trước khi nhập.
- Cho phép nhập thêm hàng của sản phẩm đã tồn tại ngay trong cùng biểu mẫu, không tự tạo mã sản phẩm mới cho mỗi lần nhập cùng mẫu. Không tự gộp hàng cũ/mới hoặc cá thể khác nhau làm mất giá vốn, bảo hành và sê-ri.
- Giữ khả năng nhập nhiều dòng nếu nghiệp vụ hiện tại hỗ trợ, nhưng đặt trong cùng khung, không tái tạo biểu mẫu độc lập “Thêm sản phẩm vào phiếu”. Cho phép bỏ dòng chưa xác nhận.
- Tự tính thành tiền = số lượng × đơn giá nhập; nếu giữ chi phí phát sinh cũ thì không bắt buộc nhập và không làm mất dữ liệu lịch sử.
- Sản phẩm có sê-ri phải theo dõi từng cá thể; không dùng một sê-ri cho nhiều chiếc. Kiểm tra trùng và sinh mã duy nhất ở Backend, tránh xung đột khi gửi đồng thời.
- Chỉ tăng tồn sau khi xác nhận thành công; chống gửi trùng khi bấm nhiều lần. Dùng cơ chế ghi nguyên tử phù hợp D1 cho phiếu, chi tiết, sản phẩm/cá thể và tồn kho. Xử lý ảnh R2 lỗi hoặc mồ côi khi giao dịch thất bại.

### Lịch sử nhập hàng
Đổi tiêu đề “Phiếu nhập gần đây” thành **Lịch sử nhập hàng**. Hiển thị lịch sử đầy đủ có phân trang, tìm theo mã/tên/sê-ri/nguồn nhập, lọc ngày. Hiển thị mã phiếu, ngày, sản phẩm, loại nhập, số lượng, đơn giá nhập, tổng tiền, nguồn nhập, trạng thái; nhấn để xem chi tiết giao dịch. Không xóa cứng lịch sử.

### Đồng bộ trang Sản phẩm và D1
- Cập nhật schema/API nếu thiếu các trường trong bảng trên. Phân bổ đúng cấp dữ liệu: mã/tên/danh mục ở sản phẩm; sê-ri, giá vốn, bảo hành và tình trạng ở cá thể/lô; ngày, nguồn, điện thoại, thanh toán ở phiếu nhập; ảnh ở R2 và khóa ảnh trong D1. Không sao chép thông tin phiếu thành một giá trị duy nhất làm mất lịch sử.
- Trang Sản phẩm hiển thị dữ liệu vừa nhập, ảnh, mã, tên, danh mục, cũ/mới, tồn và giá bán; trang chi tiết hiển thị đầy đủ các thuộc tính nhập hàng liên quan, gồm lịch sử từng lô/cá thể và thông tin nguồn nhập.
- Không ghi đè giá vốn hoặc bảo hành lịch sử khi nhập thêm hàng.

### Nghiệm thu
Nhập một sản phẩm mới có ảnh; nhập thêm cùng mẫu; nhập hàng cũ có sê-ri; kiểm tra mã, ảnh, tồn, lịch sử và chi tiết sản phẩm sau khi tải lại trang. Kiểm thử số lượng sai, sê-ri trùng, gửi trùng và lỗi API/R2.

## 3. Bán hàng — tìm và chọn sản phẩm trước

### Hiện trạng theo ảnh
Thông tin đơn hàng đặt trước, phần chọn sản phẩm là các ô nhỏ thiếu nhãn và khó thao tác.

### Bố cục mới theo đúng thứ tự
1. **Tìm kiếm sản phẩm**: tái sử dụng cách tìm kiếm và bộ lọc của trang Sản phẩm (tên, mã, sê-ri, danh mục, cũ/mới, tồn kho nếu có). Kết quả hiển thị rõ ảnh, mã, tên, số lượng tồn, bảo hành, giá bán và nút `+`.
2. **Sản phẩm đã chọn**: nhấn `+` để thêm một hoặc nhiều sản phẩm vào cùng đơn. Hiển thị ảnh, mã, tên, số lượng bán, bảo hành, đơn giá bán, thành tiền; cho phép đổi số lượng hoặc bỏ dòng trước khi hoàn thành. Với hàng theo sê-ri chọn đúng cá thể; mỗi cá thể chỉ bán một chiếc.
3. **Tổng tiền**: tự lấy giá bán từ dữ liệu sản phẩm/cá thể và tính lại khi thêm, bỏ hoặc đổi số lượng. Thành tiền từng dòng = số lượng × đơn giá bán; tổng tiền = tổng thành tiền. Nếu giữ giảm giá cũ thì mặc định 0, hiển thị rõ tổng trước giảm và tổng thanh toán, không để giảm vượt tổng.
4. **Thông tin bán hàng**: Ngày bán, Tên khách hàng, Số điện thoại, Phương thức thanh toán. Ngày mặc định theo giờ Việt Nam. Nhập trực tiếp tên và điện thoại, gợi ý khách đã có khi nhập số điện thoại. Không bắt buộc tạo khách ở trang Khách hàng trước. Giữ hỗ trợ khách lẻ nếu không có thông tin, không tạo khách giả hoặc gộp khách không có số điện thoại.
5. Nút **Hoàn thành đơn hàng** đặt sau thông tin và tổng tiền. Chỉ bật khi đơn hợp lệ.
6. **Đơn hàng gần đây** đặt cuối trang, giữ tìm kiếm/lọc ngày, hiển thị mã đơn, ngày bán, khách hàng, tổng thanh toán, trạng thái và xem chi tiết.

### Nghiệp vụ Backend
- Kiểm tra lại giá, tồn kho, cá thể và bảo hành tại Backend; không tin giá/tổng tiền do FE gửi. Nếu giá thay đổi cần thông báo để người dùng xác nhận lại.
- Không bán vượt tồn hoặc bán trùng sê-ri. Ghi đơn, chi tiết, trừ tồn, liên kết khách và dữ liệu bảo hành nhất quán; chống gửi trùng.
- Lưu giá vốn, giá bán và bảo hành tại thời điểm bán; giữ nghiệp vụ hóa đơn, đổi trả và bảo hành đang hoạt động, không phá vỡ lịch sử.
- Tự động tìm hoặc tạo khách theo quy tắc mục 5 khi hoàn thành giao dịch.

### Nghiệm thu
Tìm theo tên/mã/sê-ri, thêm hai loại linh kiện bằng `+`, thay số lượng, kiểm tra tổng tiền, hoàn thành đơn, kiểm tra tồn và bảo hành. Thử bán vượt tồn, bán trùng cá thể, bấm hoàn thành hai lần và lỗi kết nối.

## 4. Báo giá Build Case — theo bố cục HACOM

Tham chiếu ảnh mẫu HACOM.vn/buildpc người dùng gửi: mỗi danh mục là một hàng, tên danh mục bên trái và nút `+ Chọn ...` bên phải. Chỉ tham khảo bố cục và cách thao tác, không sao chép logo, quảng cáo, thương hiệu hay dữ liệu sản phẩm HACOM. Giữ màu sắc HVDComputer.

### Danh mục và thứ tự bắt buộc

| STT | Danh mục | Nút chọn |
|---|---|---|
| 1 | CPU | + Chọn CPU |
| 2 | Mainboard | + Chọn Mainboard |
| 3 | VGA | + Chọn VGA |
| 4 | RAM | + Chọn RAM |
| 5 | SSD | + Chọn SSD |
| 6 | HDD | + Chọn HDD |
| 7 | PSU | + Chọn PSU |
| 8 | Tản nhiệt | + Chọn Tản nhiệt |
| 9 | Vỏ Case | + Chọn Vỏ Case |
| 10 | FAN | + Chọn FAN |
| 11 | Màn hình | + Chọn Màn hình |
| 12 | Bàn phím | + Chọn Bàn phím |
| 13 | Chuột | + Chọn Chuột |

- Ánh xạ theo ID danh mục thực tế; kiểm tra tên tương đương như Nguồn máy tính/PSU, Vỏ máy tính/Vỏ Case. Bổ sung danh mục thiếu bằng migration/seed không trùng, không xóa danh mục cũ.
- Nhấn nút chọn mở hộp thoại danh sách sản phẩm chỉ thuộc đúng danh mục đó, có tìm kiếm, ảnh R2, tên, mã, tình trạng, tồn, giá bán và bảo hành. Không hiển thị sản phẩm danh mục khác.
- Sau khi chọn, hiển thị ảnh, tên, mã, cũ/mới, số lượng, bảo hành, đơn giá và thành tiền ngay trên hàng tương ứng. Có nút đổi hoặc bỏ linh kiện; hỗ trợ thêm nhiều chiếc/dòng cùng danh mục khi cần (RAM, SSD, FAN...).
- Không bắt buộc chọn đủ 13 danh mục. Cảnh báo hết hàng; không tự khẳng định tương thích nếu thiếu thông số.
- Tổng tiền cuối trang = tổng số lượng × giá bán của các linh kiện đã chọn; cập nhật ngay khi thay đổi. Báo giá không trừ hoặc giữ tồn kho.
- Chỉ cần hai nút xuất chính theo yêu cầu mới: **Xuất PNG** và **Xuất Excel (.xlsx)**. Không bắt buộc xuất PDF ở giao diện này; không xóa mã xuất PDF đang được chức năng khác dùng.
- File xuất có tên HVDComputer, ngày báo giá, danh mục, tên linh kiện, tình trạng, số lượng, bảo hành, đơn giá, thành tiền, tổng tiền. Không xuất giá vốn/lợi nhuận cho khách. PNG rõ chữ, không cắt dòng, không chụp menu/nút điều khiển; xử lý tải ảnh R2 và font trước khi xuất. Excel dùng ô số thực cho tiền, tiếng Việt đúng dấu, tổng khớp giao diện.
- Giữ dữ liệu báo giá cũ và chức năng lưu/chuyển đơn đang có nếu không mâu thuẫn; không mở rộng thêm chức năng ngoài yêu cầu.

### Nghiệm thu
Kiểm tra đủ 13 hàng, chọn CPU chỉ thấy CPU, chọn VGA chỉ thấy VGA; kiểm tra danh mục rỗng, chọn nhiều RAM/FAN, đổi/bỏ linh kiện, tổng tiền và hai file xuất mở được. Kiểm tra báo giá không làm đổi tồn.

## 5. Khách hàng — tự động lấy từ Bán hàng

### Hiện trạng theo ảnh
Trang có biểu mẫu “Thêm khách hàng” với mã, tên, điện thoại, địa chỉ, Zalo, ghi chú và nút lưu.

### Bố cục mới
- Bỏ toàn bộ biểu mẫu “Thêm khách hàng” và nút lưu thủ công khỏi trang Khách hàng. Không xóa API tạo khách đang cần cho Bán hàng.
- Trên cùng là thanh tìm kiếm theo mã KH, tên và điện thoại.
- Bên dưới là danh sách **Khách hàng mua gần đây**, sắp xếp theo lần mua hoàn thành mới nhất giảm dần, có phân trang nếu cần.
- Chỉ hiển thị bốn cột chính: Mã KH, Tên khách hàng, Số điện thoại, Đã mua bao nhiêu lần. Không bắt buộc địa chỉ, Zalo, tổng chi tiêu hoặc các cột khác; không xóa dữ liệu cũ của các trường này. Có thể giữ nút xuất Excel hiện có nếu không làm rối giao diện.

### Quy tắc tự động tạo và thống kê
- Khi hoàn thành đơn có thông tin khách, Backend chuẩn hóa số điện thoại (chuỗi, giữ số 0 đầu, loại khoảng trắng/dấu phân cách; thống nhất +84 và 0 với số Việt Nam hợp lệ), tìm khách hiện có trước khi tạo.
- Khách mới: sinh mã KH duy nhất theo quy ước hiện có (nếu chưa có, đề xuất KH00001), lưu tên và điện thoại, liên kết đơn hàng.
- Khách cũ: dùng đúng mã KH đầu tiên, không tạo mã mới sau mỗi lần mua. Không tự gộp hai người chỉ vì trùng tên. Nếu cùng số nhưng tên mâu thuẫn, yêu cầu xác nhận thay vì tự ghi đè.
- Kiểm tra trùng tại Backend và ràng buộc dữ liệu phù hợp để tránh hai yêu cầu đồng thời tạo hai khách. Nếu dữ liệu cũ có số trùng, báo cáo và xử lý có kiểm soát, không tự xóa/gộp mất lịch sử.
- Số lần mua tính từ số đơn hàng hoàn thành hợp lệ khác nhau của khách, không tính số dòng linh kiện hay số lượng sản phẩm. Không tính đơn nháp/hủy; đề xuất không tính đơn hoàn trả toàn bộ, đơn trả một phần vẫn tính một lần. Giữ nhất quán với trạng thái đơn thực tế.
- Khách lẻ không có số điện thoại không được tự động gán chung một mã khách thật. Không tạo khách từ đơn chưa hoàn thành.
- Thống kê truy vấn từ D1, không tăng bộ đếm thủ công thiếu kiểm soát. Cập nhật ngay sau bán hàng và sau khi tải lại trang.

### Nghiệm thu
Bán cho khách mới → xuất hiện một mã KH và số lần mua = 1. Bán lần hai với cùng số điện thoại → vẫn đúng mã cũ, số lần mua = 2. Một đơn nhiều linh kiện chỉ tính một lần. Kiểm tra định dạng điện thoại khác nhau, đơn hủy, hoàn trả và tìm kiếm.

## 6. Yêu cầu chung về FE, BE và dữ liệu

- Giao diện gọn, nhãn trường rõ ràng, các nút đúng chức năng, không còn ô chọn trống không giải thích; responsive trên điện thoại.
- Hiển thị tiền VNĐ, ngày dd/MM/yyyy; dùng UTF-8. Ngày lưu trữ theo quy ước thống nhất của hệ thống.
- D1 là nguồn dữ liệu chính; R2 lưu ảnh. Giữ xác thực, phân quyền, CORS, kiểm tra đầu vào, truy vấn tham số và bảo mật API hiện có. Không đưa token, mật khẩu, dữ liệu khách thật lên GitHub.
- Kiểm tra tác động đến Tổng quan, Sản phẩm, Danh mục, Nhập hàng, Bán hàng, Báo giá, Bảo hành và Khách hàng. Không làm mất dữ liệu hoặc thay đổi các mục ngoài phạm vi.
- Những chi tiết kỹ thuật chưa được người dùng quy định (tuần bắt đầu thứ Hai, mã KH mặc định, bảo hành theo tháng, quy tắc hoàn trả) là đề xuất triển khai; ưu tiên quy ước hiện có nếu phù hợp, ghi rõ lựa chọn và hỏi nếu có xung đột nghiệp vụ quan trọng.

## 7. Trình tự thực hiện, GitHub và triển khai

1. Kiểm tra repository HVDComputer, nhánh và trạng thái Git; đọc FE, BE, migration và tài liệu hiện tại. Không ghi đè thay đổi chưa commit của người dùng.
2. Cập nhật kế hoạch/User Story cho 5 mục; đánh dấu rõ việc cần sửa FE, BE, D1/R2.
3. Sửa Tổng quan, Nhập hàng và đồng bộ Sản phẩm; sau đó Bán hàng, Khách hàng và Build Case. Kiểm thử từng phần và toàn bộ luồng nhập → bán → khách hàng → bảo hành → tổng quan.
4. Chạy kiểm thử cục bộ/staging bằng dữ liệu thử riêng; kiểm tra PNG/XLSX thực tế. Cập nhật tài liệu yêu cầu, tiến độ và kết quả kiểm thử.
5. Commit theo nhóm thay đổi, ví dụ `Sua bo loc thoi gian tong quan`, `Gop giao dien nhap hang`, `Cap nhat ban hang va khach hang`, `Thiet ke lai bao gia Build Case`.
6. Push toàn bộ mã nguồn lên repository GitHub HVDComputer hiện tại, xác minh commit trên remote. Không force push, không tạo repo mới. **Bắt buộc push thành công trước khi deploy sản xuất.**
7. Sao lưu D1, áp dụng migration đã kiểm thử nếu cần; deploy Workers nếu BE thay đổi, deploy Pages cho FE từ mã nguồn đã push. Kiểm soát deploy tự động để không phát hành bản chưa kiểm thử. Không phát sinh chi phí hoặc xóa tài nguyên nếu chưa được phép.
8. Kiểm tra lại website và API sau deploy, xác minh đủ 5 yêu cầu. Nếu thiếu quyền GitHub/Cloudflare hoặc gặp lỗi, báo rõ và yêu cầu hỗ trợ; không tuyên bố thành công khi chưa xác minh.

## 8. Báo cáo bàn giao

Báo cáo theo từng mục: thay đổi đã thực hiện, file FE/BE đã sửa, migration/API thay đổi, kết quả kiểm thử thực tế, lỗi hoặc hạn chế còn lại, quyết định kỹ thuật bổ sung, commit và trạng thái push, URL Pages/Workers và trạng thái triển khai. Không đánh dấu hoàn thành nếu chưa kiểm thử.

**Bắt đầu thực hiện trực tiếp trên mã nguồn hiện tại. Không chỉ phân tích, lập kế hoạch hoặc tạo giao diện minh họa.**
