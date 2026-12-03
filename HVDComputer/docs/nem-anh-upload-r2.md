# Nén ảnh sản phẩm trước khi tải lên R2

## Luồng xử lý

- Ảnh đầu vào JPEG, PNG hoặc WebP được kiểm tra chữ ký và giới hạn tối đa 10 MiB, tối đa 40 megapixel.
- Trình duyệt giải mã ảnh theo hướng EXIF, xuất WebP với cạnh dài tối đa 1200 px và chất lượng bắt đầu ở 0.8. Nếu cần, chất lượng giảm theo các mức 0.75, 0.7, 0.65, 0.6; sau đó giảm kích thước ở chất lượng 0.6.
- Chỉ chấp nhận kết quả WebP tối đa 500 KiB. Trình duyệt không hỗ trợ mã hóa WebP hoặc không thể đạt giới hạn sẽ báo lỗi; không gửi ảnh gốc và không fallback sang JPEG/PNG.
- Ảnh PNG có độ trong suốt được chuyển sang WebP có alpha. Ảnh WebP hợp lệ vốn đã nằm trong giới hạn được giữ nguyên.
- Nhập hàng và sửa sản phẩm xử lý từng ảnh tuần tự, hiển thị preview cùng dung lượng trước/sau và chặn lưu trong khi xử lý.
- Worker chỉ nhận WebP tối đa 500 KiB cho ảnh sản phẩm, kiểm tra MIME và chữ ký byte, giới hạn byte thực tế trong khi đọc request và kiểm tra số ảnh tối đa 5. Luồng ảnh bảo hành vẫn nhận JPEG/PNG/WebP theo cấu hình giới hạn ảnh chung (mặc định 5 MiB).
- Ảnh thay thế được tải tạm lên R2 và tạo metadata D1 chưa gắn sản phẩm. Worker gắn ảnh mới, gỡ ảnh cũ và cập nhật sản phẩm trong một batch D1; chỉ sau khi batch thành công mới xóa object ảnh cũ khỏi R2. Nếu batch lỗi, ảnh cũ vẫn còn nguyên.
- Không có thay đổi schema hoặc xử lý hàng loạt ảnh lịch sử.

## Kiểm thử

- Backend: `npm test` đạt 34/34 bài kiểm thử, gồm giới hạn byte thực, xác thực MIME/chữ ký, dọn R2 khi D1 lỗi, giữ luồng ảnh bảo hành và thay ảnh khi sản phẩm đã có đủ 5 ảnh.
- Frontend: các bài test dùng Node kiểm tra đầu vào 5 MiB, 10 MiB, vượt 10 MiB, giới hạn pixel, không fallback định dạng và thứ tự giảm chất lượng/kích thước.
- Canvas Chromium thực tế trên ảnh tổng hợp:

| Ảnh thử | Đầu vào | WebP | Kích thước đầu ra | Còn lại |
| --- | ---: | ---: | ---: | ---: |
| PNG có alpha, mẫu hình tổng hợp | 123,675 B | 76,064 B | 1200 × 800 | 61.5% |
| JPEG, mẫu hình tổng hợp | 292,443 B | 46,040 B | 1200 × 800 | 15.7% |
| JPEG nhiễu tổng hợp, 4000 × 3000 | 7,342,799 B | 424,058 B | 1200 × 900 | 5.8% |

Các số liệu trên đo từ ảnh tổng hợp tạo trong trình duyệt để kiểm thử, không đại diện cho ảnh sản phẩm thực tế.

## Xác minh Preview

- Pages Preview: `https://feature-product-intake-optim.hdvcomputer.pages.dev`; deployment `https://f13b186a.hdvcomputer.pages.dev`.
- Worker Preview: `https://hvdcomputer-api-preview.havandungismeo.workers.dev`; version `cc06d054-9f50-446d-b967-fd3bf8489f08`.
- `/api/health`, trang Nhập hàng và helper tải ảnh đều trả HTTP 200.
- Trên giao diện Preview, chọn ảnh PNG tổng hợp cho thấy trạng thái hoàn tất và dung lượng `43.8 KB → 15.9 KB`; bỏ ảnh xóa preview và lựa chọn, không gửi phiếu nhập.
- Kiểm tra chọn đủ 5 ảnh: cả 5 ảnh được xử lý tuần tự, hiển thị dung lượng riêng; thêm vào bản nháp hiển thị đủ 5 ảnh. Bỏ dòng nháp dọn lựa chọn về 0; không gửi phiếu nhập.
- Đã tải thử WebP tổng hợp 1,610 B lên Worker Preview; R2 trả lại `image/webp` cùng 1,610 B. Xóa ảnh tạm thành công; request GET không dùng cache trả 404 sau khi xóa. Không tạo/cập nhật sản phẩm thử.

## Production

- Pages: `https://hdvcomputer.pages.dev`; deployment `https://fce4a648.hdvcomputer.pages.dev`.
- Worker `hvdcomputer-api`: version `68b60372-bc87-4a30-aa22-d3ecbabe0d82`.
- `/api/health`, trang Nhập hàng và helper ảnh đều trả HTTP 200; helper Production chứa giới hạn đầu vào 10 MiB và đầu ra 500 KiB.
- Không chạy migration, không tạo dữ liệu thử Production và không sửa ảnh lịch sử.
