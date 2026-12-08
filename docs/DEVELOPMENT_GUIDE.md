# Hướng dẫn phát triển

## Mục lục

- [Bắt đầu từ repository hiện hữu](#bắt-đầu-từ-repository-hiện-hữu)
- [Quy chuẩn mã nguồn](#quy-chuẩn-mã-nguồn)
- [API và lỗi](#api-và-lỗi)
- [Dữ liệu và file](#dữ-liệu-và-file)
- [Git và review](#git-và-review)
- [Kiểm tra trước khi bàn giao](#kiểm-tra-trước-khi-bàn-giao)

## Bắt đầu từ repository hiện hữu

1. Đọc [AGENTS.md](../AGENTS.md), yêu cầu dự án và phần phù hợp của [MASTER_WORKFLOW.md](./MASTER_WORKFLOW.md).
2. Kiểm tra `git status`, branch, log gần đây, cấu hình và test.
3. Tìm prior art bằng tìm kiếm hẹp theo symbol/route; theo luồng gọi qua FE, API, schema và test.
4. Ghi rõ tiêu chí chấp nhận, giả định và phạm vi; không tạo ứng dụng mới để thay ứng dụng hiện tại.
5. Xác định các file sẽ thay đổi, migration/backup và thứ tự test trước khi sửa.

## Quy chuẩn mã nguồn

### JavaScript và tên

- Giữ mã UTF-8; UI và thông báo cho người dùng bằng tiếng Việt; thuật ngữ kỹ thuật có thể giữ tiếng Anh khi cần.
- Dùng tên biến/hàm phản ánh domain, theo quy ước hiện tại của thư mục; không đổi tên hàng loạt hoặc trộn style.
- Giữ hàm nhỏ quanh trách nhiệm cụ thể; tái sử dụng helper hiện có trước khi thêm abstraction.
- Không thêm comment cho điều hiển nhiên. Comment chỉ giải thích ràng buộc hoặc quyết định khó suy ra từ mã.
- Không dùng `as any`/ép kiểu không an toàn nếu dự án có kiểu; tại JavaScript cần validate dữ liệu runtime rõ.

### Frontend

- Trang nghiệp vụ tại `HVDComputer/frontend/*.html`, style chung tại `css/`, script dùng chung tại `js/`.
- Dùng `HVD_API` cho request để thống nhất cookie, JSON, `Idempotency-Key` và xử lý lỗi.
- Không dựng HTML bằng cách nối dữ liệu người dùng chưa escape; dùng text node hoặc helper `HVD_CHUNG.esc`.
- Trạng thái loading, empty, error, success phải khác nhau; không im lặng nuốt lỗi hay hiển thị thành công giả.
- Dùng request token/AbortController khi response cũ có thể ghi đè kết quả mới.
- Khi UI thay đổi, kiểm tra các tám trang chính theo [TEST_CHECKLIST.md](./TEST_CHECKLIST.md), kể cả trang không chỉnh trực tiếp vì dùng chung layout/script.

### Worker/API

- Worker route điều phối trong `backend/src/index.js`; helper thuần/logic tái sử dụng để module `src/tien-ich/` hoặc `src/bao-mat/` khi phù hợp.
- Bảo vệ API nghiệp vụ bằng session và quyền phía server; không dựa vào ẩn/hiện nút ở UI.
- Validate type, enum, length, range, ngày, số tiền, ownership và trạng thái hiện hành trước khi ghi.
- Dùng D1 prepared statements với `.bind(...)`; không nội suy input vào SQL hoặc identifier không được allowlist.
- Dùng `DB.batch` cho thao tác cần nguyên tử; dùng `Idempotency-Key` khi request retry có thể lặp giao dịch.
- Định dạng lỗi nhất quán, có status phù hợp và thông báo hữu ích; không trả stack, SQL, token hay PII.
- CORS chỉ cho phép origin cấu hình; CORS không thay thế xác thực hoặc CSRF defense.

### Quy tắc nghiệp vụ HVDComputer cần giữ

- Cấp mã sản phẩm qua bộ đếm D1 `bo_dem_ma`; xóa không giảm bộ đếm hoặc tái sử dụng mã.
- Nhập/bán cập nhật tổng tồn, lô/cá thể, lịch sử và chứng từ trong cùng giao dịch logic.
- Lịch sử dùng snapshot khi thuộc tính sản phẩm/khách có thể đổi hoặc record chính bị xóa.
- Chỉ dùng Preview resources để thử dữ liệu; không lấy giao dịch Production làm fixture.
- Ảnh sản phẩm: kiểm tra file gốc tối đa 10 MiB, nén WebP tối đa 1200×1200 và 500 KiB trước upload; Worker vẫn phải xác minh dữ liệu nhận được.
- Không đổi tên hai migration `0010_gioi_han_ma_san_pham.sql` và `0010_hard_delete_products.sql`; mỗi tên đã áp dụng là một phần lịch sử ledger.

## API và lỗi

- Bảng API chi tiết ở [API.md](./API.md); bổ sung request/response khi route thay đổi.
- Kiểm tra status code, shape phản hồi và quyền trên cả thành công lẫn lỗi.
- Với upload, xác định rõ thứ tự R2/D1 và quy tắc cleanup/retry nếu một bước thất bại.
- Hành vi idempotency, conflict/409 và stale data phải có test riêng.
- Không mở rộng API công khai hoặc thay cấu trúc response mà không rà call sites.

## Dữ liệu và file

- Mọi thay đổi schema đi qua file migration mới; không chỉnh sửa migration đã áp dụng.
- Thử migration từ database rỗng **và** từ schema/dữ liệu gần production trên bản sao cục bộ.
- Bảo toàn ID, transaction, warranty, serial, snapshot, FK và history; thêm index dựa trên query thực tế.
- R2 là side effect ngoài D1 transaction: dùng queue bền vững hoặc cleanup có thể thử lại; không xóa object trước khi biết không còn tham chiếu.
- Backup production phải nằm ngoài repository, được kiểm tra tồn tại/kích thước và có bước restore verification.

## Git và review

- Tạo branch theo loại việc nếu phù hợp (`feature/...`, `fix/...`, `docs/...`); không force-push hoặc ghi đè repository.
- Chỉ stage file thuộc task; trước commit đọc `git diff --cached --stat`, `git diff --cached --check` và trạng thái.
- Commit message mô tả thay đổi, không tuyên bố test/deploy không thực hiện.
- Không commit `.dev.vars`, credential, token, database local, ảnh test, logs hoặc `final.txt` trừ khi chủ dự án yêu cầu.
- Push thành công phải được xác minh bằng remote ref. Ghi commit SHA và deployment SHA riêng.

## Kiểm tra trước khi bàn giao

```powershell
Set-Location .\HVDComputer\backend
npm test
node --check .\src\index.js
git -C ..\.. diff --check
```

Chạy thêm migration local, kiểm tra inline scripts/browser/API tùy phạm vi. Xem checklist và kết quả hiện tại tại [KIEM_THU.md](./KIEM_THU.md); không diễn giải các mục chưa chạy thành đạt.
