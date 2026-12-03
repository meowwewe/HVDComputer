# Tiến độ yêu cầu chỉnh sửa lần 4

## Thay đổi

- Gộp thông tin sản phẩm và giao dịch vào một biểu mẫu; bỏ trường Thao tác và hai khung thông tin cũ.
- Tìm sản phẩm có sẵn ngay trong ô Tên sản phẩm, hiển thị danh mục, thương hiệu, tình trạng, tồn kho và thông số; chọn gợi ý sẽ điền ID và thông tin sản phẩm.
- Backend phân biệt sản phẩm có sẵn và sản phẩm mới bằng ID hoặc dữ liệu sản phẩm mới đã xác thực. Kiểm tra trùng theo danh mục, tình trạng, tên, thương hiệu và thông số; chuẩn hóa Unicode/không dấu đồng nhất với gợi ý Frontend.
- Khi thêm dòng, giữ ngày, nhà cung cấp, điện thoại, thanh toán, chi phí và ghi chú phiếu. Chi phí chỉ cộng một lần vào tổng phiếu.
- Giữ ngày hiển thị dd/MM/yyyy, ảnh xem trước và bỏ/chọn lại ảnh; sản phẩm mới nhận 1–5 ảnh, sản phẩm có sẵn không cần tải lại ảnh.
- Duy trì nhập hỗn hợp hàng mới/cũ, sê-ri, giao dịch D1 dạng batch và khóa chống gửi trùng. Không cần migration.

## Kiểm thử

- Backend: `npm test` đạt 14/14; `node --check` và `git diff --check` đạt.
- Worker/D1/R2 local: nhập nhiều dòng hàng mới/cũ, ảnh sản phẩm, sê-ri, tổng tiền và chi phí; thử tải 1, 2 và 5 ảnh; 0 và 6 ảnh bị từ chối; retry cùng khóa không tạo giao dịch/tồn kho lần hai; nhập thêm sản phẩm có ảnh không cần tải lại; tên có dấu và không dấu được nhận diện trùng.
- Frontend trình duyệt: thử gợi ý/chọn sản phẩm có sẵn, giữ trường giao dịch khi thêm dòng, thêm/bỏ ảnh xem trước, nhập hai dòng, tổng tiền, gửi một lần tải ảnh mới và chuyển ngày dd/MM/yyyy sang ISO. Ở viewport 390px không tràn ngang; biểu mẫu về một cột.
- Trình duyệt tự động không cho lưu cookie trong phiên kiểm thử, nên tương tác Frontend dùng API giả lập; kiểm thử nghiệp vụ API được chạy riêng trên Worker/D1/R2 local với session thử. Đã xóa session, ảnh và dữ liệu thử cục bộ; không ghi dữ liệu thử lên production.
- Không có thay đổi schema hoặc migration.

## GitHub và triển khai

- Commit `21d23d9` đã được push lên `main` trước khi triển khai.
- Worker `hvdcomputer-api` đã triển khai, version `20cf6862-f502-4ba2-9663-9535123bd3f3`; `/api/health` trả trạng thái `tot`.
- Pages `hdvcomputer` triển khai Production trên `main` từ commit `21d23d9`, deployment `6e76679e-ef08-4c30-8f33-9677a2de217a`. Trang Nhập hàng đã được tải qua URL deployment và xác nhận form mới, nút ảnh Việt hóa, định dạng ngày và không còn selector Thao tác.
- Không có migration cần áp dụng.
