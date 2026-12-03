# Tiến độ yêu cầu chỉnh sửa lần 5

## Thay đổi

- PDF báo giá Build PC và bản in chỉ hiển thị sáu cột: STT, tên sản phẩm, bảo hành, số lượng, đơn giá và thành tiền.
- Bỏ mã SKU và ảnh sản phẩm khỏi PDF/bản in; giữ logo HVDComputer, thông tin báo giá, ghi chú, bảng tổng kết, kiểm tra tổng tiền và đánh số trang.
- Giữ nguyên bảng tám cột trên màn hình và luồng xuất PNG/Excel; không đổi bộ chọn sản phẩm, API, dữ liệu, hóa đơn hay các loại tài liệu khác.
- Không có migration, thay đổi Worker hoặc ghi dữ liệu production.

## Kiểm thử

- Backend: `npm test` đạt 19/19; `node --check` cho helper PDF và JavaScript inline, cùng `git diff --check`, đều đạt.
- Preview: bản in giữ đúng sáu cột; chỉ ẩn cột mã và ảnh, logo còn hiển thị. Bảng trên màn hình vẫn có đủ tám cột, mã và ảnh.
- Tạo PDF từ giao diện Preview: PDF hợp lệ một trang, sáu cột, logo hiện diện, không có SKU hoặc ảnh sản phẩm; tổng thanh toán kiểm tra đúng 62.500 đ. Không phát sinh request ảnh sản phẩm.
- Kiểm tra PDF nhiều trang với 36 dòng và tên/thông số tiếng Việt dài: tạo thành công ba trang; lặp tiêu đề bảng, không ngắt dòng sản phẩm, giữ chân trang đánh số và logo; mọi dòng có sáu cột, không có SKU/ảnh.
- PDF mẫu QA được tạo bằng dữ liệu giả lập, không phải báo giá thật: `Bao-gia-HVDComputer-QA-mau.pdf`.
- Không lưu báo giá hoặc ghi dữ liệu thử lên production.

## Preview và triển khai

- Mã nguồn `177b920` đã được push lên nhánh `feature/product-intake-optimization`.
- Preview: `https://feature-product-intake-optim.hdvcomputer.pages.dev`; deployment `b0899939.hdvcomputer.pages.dev`.
- Production Pages: deployment `9400009f-c192-4465-8651-8f8577905372`, nhánh `main`, source `177b920`; URL deployment `https://9400009f.hdvcomputer.pages.dev`, tên miền production `https://hdvcomputer.pages.dev`.
- Xác minh production: HTML trang báo giá, helper PDF, PDFMake và logo tải được; SHA-256 của helper và logo trùng khớp tệp trong workspace. `/api/health` trả `thanh_cong: true`, trạng thái `tot`.
- Trang báo giá yêu cầu đăng nhập; truy cập ẩn danh chuyển về trang đăng nhập, vì vậy không thao tác báo giá thật trên Production. Luồng tạo PDF đã được kiểm thử đầy đủ trên Preview bằng dữ liệu giả lập.
- Chỉ triển khai Pages; Worker và D1 không thay đổi, không có migration.
