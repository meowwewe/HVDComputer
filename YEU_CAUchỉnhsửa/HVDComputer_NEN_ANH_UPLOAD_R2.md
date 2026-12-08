# HVDCOMPUTER — Tối ưu nén ảnh sản phẩm trước khi upload R2

## 1. Nhiệm vụ

Agent hãy trực tiếp chỉnh sửa dự án HVDComputer hiện tại. Tăng giới hạn dung lượng ảnh đầu vào từ 5 MB lên 10 MB mỗi ảnh, đồng thời nén ảnh tại Frontend trước khi gửi đến Backend Cloudflare Workers và lưu vào R2. Không lưu ảnh gốc lên R2.

Giữ nguyên HTML, CSS, JavaScript, kiến trúc FE/BE riêng biệt, Cloudflare D1, R2, Pages và Workers. Áp dụng cho mọi luồng tải ảnh sản phẩm hiện có, bao gồm Nhập hàng và sửa sản phẩm. Không thay đổi nghiệp vụ khác.

## 2. Cấu hình đề xuất

| Thuộc tính | Yêu cầu |
|---|---|
| Dung lượng ảnh gốc tối đa | 10 MB/ảnh (10 × 1024 × 1024 byte) |
| Định dạng đầu vào | JPG, JPEG, PNG, WebP |
| Định dạng đầu ra | WebP |
| Kích thước tối đa | 1200 × 1200 px, giữ tỷ lệ, không phóng to |
| Chất lượng nén ban đầu | 0.8 |
| Dung lượng mục tiêu | 100–250 KB/ảnh |
| Giới hạn ảnh sau nén | 500 KiB/ảnh |
| Số lượng ảnh | 1–5 ảnh khi tạo sản phẩm mới; không bắt buộc tải lại ảnh đã có |

10 MB là giới hạn ảnh gốc được chọn, không phải dung lượng ảnh lưu trên R2. Dung lượng mục tiêu không phải cam kết mọi ảnh đều đạt được.

## 3. Frontend

- Rà soát toàn bộ giới hạn 5 MB cũ trong các luồng ảnh sản phẩm và cập nhật giới hạn đầu vào thành 10 MB.
- Tạo hàm nén ảnh dùng chung bằng JavaScript và Canvas API (hoặc thư viện miễn phí tương thích kiến trúc hiện tại).
- Kiểm tra dung lượng và định dạng trước khi giải mã; xử lý lỗi ảnh hỏng, giới hạn số pixel hợp lý để tránh quá tải bộ nhớ.
- Giữ đúng hướng ảnh, tỷ lệ và độ rõ của linh kiện; không cắt ảnh. Xử lý ảnh trong suốt phù hợp.
- Resize theo cạnh dài tối đa 1200 px. Xuất WebP bằng Blob; kiểm tra MIME thực tế, không chỉ đổi đuôi tệp.
- Nếu ảnh vượt 500 KiB, giảm dần chất lượng (ví dụ đến 0.6), sau đó giảm kích thước nếu cần. Nếu vẫn không đạt hoặc không thể mã hóa WebP, thông báo lỗi rõ ràng và cho chọn lại; không tự gửi ảnh gốc.
- Không nén lại nhiều lần ảnh đã đạt cấu hình. Có thể giữ nguyên ảnh WebP đã phù hợp nếu đã xác thực.
- Hiển thị ảnh xem trước, dung lượng trước/sau nén, trạng thái đang xử lý và lỗi bằng tiếng Việt. Cho phép bỏ hoặc thay ảnh. Giải phóng object URL và bộ nhớ sau xử lý.
- Chỉ gửi Blob/File đã tối ưu trong FormData hoặc luồng upload hiện tại. Chặn xác nhận khi còn ảnh đang xử lý; tránh gửi trùng khi bấm nhiều lần.
- Hiển thị hướng dẫn: “Chọn từ 1 đến 5 ảnh, tối đa 10 MB mỗi ảnh. Ảnh sẽ được tự động nén trước khi tải lên.”

## 4. Backend và R2

- Kiểm tra lại giới hạn request, multipart và từng tệp tại Workers; phân biệt giới hạn đầu vào ở FE (10 MB) với giới hạn tệp đã nén ở BE (500 KiB). Cho phép tối đa 5 ảnh đã nén và phần dữ liệu biểu mẫu hợp lệ.
- Xác thực quyền upload, số lượng, kích thước thực tế, MIME và chữ ký tệp WebP; không tin tên tệp hoặc Content-Type do client khai báo. Từ chối ảnh không hợp lệ trước khi ghi R2.
- Lưu duy nhất ảnh đã tối ưu vào R2, đặt khóa đối tượng duy nhất, đuôi .webp và Content-Type image/webp đúng thực tế.
- D1 chỉ lưu khóa/đường dẫn và metadata cần thiết theo cấu trúc hiện có; không lưu Base64 ảnh vào D1.
- Nếu ghi R2 thành công nhưng cập nhật D1 thất bại, xử lý dọn ảnh mới không được tham chiếu an toàn. Khi thay ảnh, chỉ xóa ảnh cũ không còn tham chiếu sau khi cập nhật thành công.
- Không xóa, nén hàng loạt hoặc thay đổi ảnh lịch sử trong R2 ở nhiệm vụ này.

## 5. Kiểm thử và nghiệm thu

- Ảnh 5 MB, trên 5 MB và đúng 10 MB: được chọn và nén nếu hợp lệ. Ảnh vượt 10 MB: bị từ chối với thông báo tiếng Việt.
- Kiểm thử JPG, PNG, WebP, ảnh dọc/ngang, ảnh trong suốt, ảnh hỏng, ảnh dung lượng nhỏ và ảnh có độ phân giải lớn.
- Kiểm thử chọn 1 và 5 ảnh; từ chối trên 5 ảnh; nhập thêm hàng có ảnh sẵn không bắt buộc tải lại.
- Kiểm tra ảnh hiển thị đúng trong danh sách, chi tiết sản phẩm và sau khi tải lại trang.
- Dùng Network và metadata R2 để xác minh chỉ ảnh đã tối ưu được truyền và lưu; mỗi ảnh mới không vượt 500 KiB.
- Kiểm thử API trực tiếp với ảnh quá giới hạn hoặc sai định dạng; không được ghi R2.
- Kiểm thử lỗi mạng, lỗi upload, lỗi D1, thao tác thay ảnh và gửi lại; không mất dữ liệu hoặc tạo ảnh rác ngoài ý muốn.
- Báo cáo dung lượng thực tế trước/sau nén và tỷ lệ tiết kiệm trên một số ảnh thử nghiệm, không dùng số liệu giả.

## 6. GitHub và triển khai

Thực hiện trực tiếp trên mã nguồn, không chỉ lập kế hoạch. Báo cáo nguyên nhân giới hạn 5 MB cũ, các file đã sửa, cấu hình thực tế, kết quả kiểm thử và các hạn chế còn tồn tại. Không đưa secrets lên GitHub.

Commit và push lên repository HVDComputer trước khi triển khai Cloudflare Preview (FE và BE nếu thay đổi). Kiểm tra Preview và chờ chủ dự án duyệt trước khi deploy Production.

Commit đề xuất: `Tang gioi han anh 10MB va nen anh truoc khi upload R2`.
