# HVDComputer – Sửa lỗi và đơn giản hóa chức năng Nhập hàng

## 1. Phạm vi

Chỉnh sửa trực tiếp dự án HVDComputer hiện tại. Giữ nguyên HTML, CSS, JavaScript thuần, Frontend và Backend riêng biệt, Cloudflare D1, R2, Pages và Workers. Không tạo dự án mới, không thêm mục menu, không làm mất dữ liệu hiện có.

## 2. Sửa lỗi tình trạng sản phẩm

Hiện tại khi xác nhận nhập hàng, hệ thống báo: **“Tình trạng sản phẩm mới phải khớp với loại phiếu nhập.”**

- Tìm chính xác đoạn mã phát sinh lỗi ở Frontend, Backend và kiểm tra payload gửi lên API, giá trị mặc định, ràng buộc D1. Không chỉ ẩn thông báo lỗi.
- Phân biệt sản phẩm mới tạo trong hệ thống với hàng mới chưa qua sử dụng. Sản phẩm mới tạo có thể là hàng cũ hoặc hàng mới.
- Bỏ ràng buộc bắt buộc tình trạng từng sản phẩm phải khớp với loại phiếu nhập chung. Cho phép nhập chung hàng cũ và hàng mới trong một phiếu.
- Quản lý tình trạng Cũ/Mới theo từng dòng nhập, cá thể hoặc lô hàng phù hợp với mô hình dữ liệu hiện tại.
- Không yêu cầu người dùng chọn loại phiếu nhập cũ/mới. Nếu cần trường này để lưu lịch sử, Backend tự xác định Hàng cũ, Hàng mới hoặc Hỗn hợp dựa trên các dòng nhập. Kiểm tra và cập nhật ràng buộc, thống kê, bộ lọc liên quan nếu cần.
- Đổi nhãn “Sản phẩm mới” dùng để chỉ bản ghi mới thành “Sản phẩm mới tạo”; hiển thị tình trạng Cũ/Mới riêng trong bảng các sản phẩm trong phiếu.

## 3. Xóa các trường nhập liệu không cần thiết

Loại bỏ hoàn toàn khỏi giao diện Nhập hàng sáu trường sau:

| STT | Trường cần bỏ | Cách xử lý |
|---|---|---|
| 1 | Mã cá thể (tùy chọn) | Backend tự sinh mã nội bộ duy nhất nếu nghiệp vụ cần; không yêu cầu nhập tay. |
| 2 | Ngoại hình | Không yêu cầu nhập, giữ dữ liệu lịch sử. |
| 3 | Ngoại hình từng chiếc | Không yêu cầu nhập, giữ dữ liệu lịch sử. |
| 4 | Nguồn nhập | Bỏ trường riêng này; giữ Người bán / nhà cung cấp và điện thoại. |
| 5 | Tìm sản phẩm | Bỏ ô tìm kiếm sản phẩm riêng. |
| 6 | Sản phẩm | Bỏ ô chọn sản phẩm riêng trong biểu mẫu, không bỏ trường Tên sản phẩm hoặc danh sách các sản phẩm trong phiếu. |

- Không để lại nhãn, khoảng trống, thông báo lỗi hoặc trường ẩn bắt buộc tương ứng.
- Gỡ các kiểm tra bắt buộc và xử lý payload phù hợp ở cả Frontend và Backend. Không gửi dữ liệu giả để vượt kiểm tra.
- Không xóa cột D1 hay dữ liệu lịch sử chỉ vì bỏ trường khỏi giao diện. Nếu cần, tạo migration tương thích để trường không còn nhập tay có thể nhận NULL hoặc giá trị mặc định hợp lệ.
- Đề xuất để vẫn nhập thêm hàng có sẵn mà không cần hai ô Tìm sản phẩm/Sản phẩm: dùng chính trường Tên sản phẩm với gợi ý bản ghi đã tồn tại. Khi chọn gợi ý, lưu ID thực tế; khi tạo mới, kiểm tra trùng và yêu cầu xác nhận nếu có bản ghi tương tự. Không tự gộp chỉ dựa vào tên, không tạo trùng ngoài ý muốn. Giữ khả năng phân biệt hàng cũ/mới và giá vốn từng lô/cá thể.

## 4. Bố cục và quy trình sau chỉnh sửa

Giữ các trường hiện có không thuộc danh sách cần bỏ, gồm tên sản phẩm, mã sản phẩm tự động, danh mục, thương hiệu, tình trạng Cũ/Mới, giá bán, bảo hành, thông số kỹ thuật, ghi chú sản phẩm, ảnh, số sê-ri nếu có, số lượng và đơn giá nhập; không tự bổ sung trường bắt buộc mới.

Thông tin giao dịch giữ ngày nhập, người bán/nhà cung cấp, điện thoại, phương thức thanh toán, chi phí phát sinh và ghi chú phiếu.

1. Nhập thông tin linh kiện hoặc chọn bản ghi có sẵn qua trường tên sản phẩm.
2. Chọn tình trạng thực tế Cũ/Mới, số lượng, giá nhập và các thông tin còn lại.
3. Nhấn Thêm dòng nhập; hiển thị sản phẩm, tình trạng, số lượng, đơn giá, bảo hành, sê-ri nếu có, thành tiền và nút bỏ dòng.
4. Có thể thêm nhiều dòng cũ/mới trong cùng phiếu. Tự động tính tổng tiền và chi phí phát sinh.
5. Nhấn Xác nhận nhập hàng; lưu dữ liệu, cập nhật tồn kho và lịch sử nhập hàng. Sản phẩm tự động xuất hiện tại trang Sản phẩm.

Số sê-ri vẫn là tùy chọn theo nghiệp vụ hiện tại. Với linh kiện có sê-ri, giữ kiểm tra trùng và quản lý từng chiếc; không yêu cầu người dùng nhập mã cá thể. Hàng không sê-ri được quản lý theo lô hoặc cá thể phù hợp, không làm mất khả năng truy xuất giá vốn.

## 5. Giữ quy tắc tải ảnh đã thống nhất

- Sản phẩm mới tạo: tối thiểu 1 ảnh, tối đa 5 ảnh; chỉ chọn 1 ảnh vẫn nhập hàng được.
- Ảnh đầu tiên là ảnh đại diện mặc định; cho phép xem trước, thay thế hoặc bỏ ảnh trước khi xác nhận.
- Nhập thêm sản phẩm đã có ảnh không bắt buộc tải lại ảnh.
- Kiểm tra đồng bộ Frontend, Backend và R2; không làm mất ảnh hiện có.

## 6. An toàn dữ liệu và kỹ thuật

- Rà soát API nhập hàng, truy vấn D1, logic tạo sản phẩm/cá thể/lô, các báo cáo và trang chi tiết liên quan.
- Giữ tính nguyên tử của thao tác ghi phiếu và tăng tồn kho; chống gửi trùng, tránh tạo phiếu hoặc sản phẩm trùng khi nhấn xác nhận nhiều lần.
- Giữ nguyên giá vốn lịch sử, giá bán, bảo hành, số sê-ri, liên kết ảnh và dữ liệu giao dịch.
- Sao lưu dữ liệu trước migration sản xuất nếu cần. Không reset D1 hoặc xóa bucket R2.
- Giao diện và thông báo bằng tiếng Việt; sắp xếp lại biểu mẫu gọn gàng, tương thích điện thoại.

## 7. Kiểm thử và tiêu chí nghiệm thu

- [ ] Không còn sáu trường bị yêu cầu xóa trên giao diện Nhập hàng.
- [ ] Không còn lỗi bắt buộc nhập các trường đã bỏ ở Frontend hoặc Backend.
- [ ] Tạo sản phẩm mới có tình trạng Cũ thành công.
- [ ] Tạo sản phẩm mới có tình trạng Mới thành công.
- [ ] Nhập thêm sản phẩm cũ/mới đã tồn tại mà không tạo trùng.
- [ ] Nhập chung hàng cũ và mới trong một phiếu thành công.
- [ ] Tình trạng từng dòng và loại phiếu tự xác định chính xác.
- [ ] Chỉ tải một ảnh vẫn nhập thành công; kiểm tra giới hạn 0, 1, 5 và trên 5 ảnh đối với sản phẩm mới.
- [ ] Sản phẩm đã có ảnh không cần tải lại.
- [ ] Không nhập mã cá thể vẫn lưu thành công; mã nội bộ tự sinh nếu cần.
- [ ] Kiểm tra số sê-ri trùng, hàng không sê-ri và số lượng nhập.
- [ ] Tổng tiền, tồn kho, giá vốn, bảo hành và lịch sử nhập chính xác.
- [ ] Gửi lại yêu cầu không làm tăng tồn kho hai lần.
- [ ] Dữ liệu cũ vẫn truy cập được; các trang Sản phẩm, Bán hàng, Bảo hành và Tổng quan không bị lỗi.

## 8. GitHub và triển khai

Thực hiện trực tiếp trên mã nguồn, không chỉ lập kế hoạch. Sau khi kiểm thử, cập nhật tài liệu tiến độ, commit và push lên repository GitHub HVDComputer trước khi deploy. Commit đề xuất: `Sua loi tinh trang va don gian hoa nhap hang`.

Chỉ sau khi push thành công mới áp dụng migration cần thiết và triển khai Backend Workers, Frontend Pages tương ứng. Kiểm tra lại website thực tế sau triển khai. Không đưa token hoặc mật khẩu lên GitHub, không tạo dữ liệu thử nghiệm trên môi trường sản xuất nếu chưa được phép.

Báo cáo nguyên nhân thực tế của lỗi, các file đã sửa, migration (nếu có), kết quả kiểm thử, mã commit, trạng thái push và deploy. Nếu thiếu quyền hoặc gặp lỗi, báo rõ, không tuyên bố hoàn thành khi chưa xác minh.
