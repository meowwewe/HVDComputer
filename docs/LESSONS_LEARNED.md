# Bài học rút ra từ quá trình HVDComputer

## Mục lục

- [Cách đọc bảng bằng chứng](#cách-đọc-bảng-bằng-chứng)
- [Sự cố và cách phòng tránh](#sự-cố-và-cách-phòng-tránh)
- [Điểm chưa xác minh](#điểm-chưa-xác-minh)

## Cách đọc bảng bằng chứng

- **Đã xác minh:** có test/log/commit/tài liệu trong repository hoặc checkpoint mô tả kết quả cụ thể.
- **Bằng chứng hạn chế:** commit cho thấy có sửa/chữa, nhưng nguyên nhân gốc hay phạm vi ảnh hưởng chưa được chứng minh.
- **Chưa xác minh:** chỉ là mối lo trong yêu cầu/checklist; không được trình bày như sự cố đã xảy ra.

Các tham chiếu commit là bằng chứng lịch sử trong repository; không nhất thiết đại diện mã đang chạy Production. Trạng thái release được ghi riêng trong [TRIEN_KHAI.md](./TRIEN_KHAI.md).

## Sự cố và cách phòng tránh

| Chủ đề | Bằng chứng và nguyên nhân | Cách khắc phục/kết quả đã ghi | Phòng tránh |
|---|---|---|---|
| URL `.html` và URL sạch trên Pages | **Đã xác minh.** Pages chuyển một số `.html` thành URL sạch qua 308; logic điều hướng/đăng nhập từng giả định URL có đuôi file. | Logic path được điều chỉnh; commit `74f8801` ghi nhận sửa menu/auth với clean URL. | Xử lý route canonical/redirect ngay trong router chung; test URL có/không `.html`, redirect và back link. |
| Migration category không idempotent | **Đã xác minh.** Migration `0007` ban đầu trùng danh mục `FAN` đã có và bị rollback. | Bổ sung kiểm tra trước khi thêm; test database đã có category; lần chạy sau thành công, ghi tại [KIEM_THU.md](./KIEM_THU.md). | Kiểm tra dữ liệu legacy và unique constraints; migration seed dùng `INSERT OR IGNORE`/guard phù hợp, không xóa dữ liệu để chạy lại. |
| Hai migration cùng prefix `0010` | **Đã xác minh.** `0010_gioi_han_ma_san_pham.sql` và `0010_hard_delete_products.sql` là hai tên khác nhau đã ghi trong ledger. | Giữ nguyên tên; Wrangler ledger xác nhận theo filename, không tự renumber. | Không tạo thứ tự từ prefix số; kiểm tra ledger Production/Preview, giữ nguyên mọi migration đã apply. |
| Rebuild SQLite tables và trigger sê-ri | **Đã xác minh trong kiểm thử local.** Rebuild với FK/triggers cần đúng thứ tự; một batch update trạng thái cá thể đã bán bị trigger chặn. | Tách cập nhật cá thể còn sẵn khỏi snapshot; migration giữ/kiểm tra FK và trigger, test fixture local. | Dùng fixture có dữ liệu lịch sử, kiểm tra `foreign_key_check`, trigger trước/sau, rollback batch và dòng đang bán. |
| Sai lệch tồn khi backfill lô | **Đã xác minh bằng fixture migration.** Tồn tổng gồm cả cá thể sẵn sàng; tạo lô bằng nguyên tổng rồi giữ cá thể sẽ đếm hai lần. | Trừ số cá thể khả dụng khỏi tồn cần backfill; fixture giữ tổng tồn gốc và không đếm đôi. | Viết invariant tổng trước/sau, dùng database legacy copy, kiểm thử nhiều tổ hợp serial/non-serial. |
| Điều chỉnh tồn thủ công | **Đã xác minh trong yêu cầu và test tập trung.** Tồn `san_pham` không được sửa riêng nếu lô/cá thể và lịch sử không cùng cập nhật; một API chỉ thay số lượng có thể làm sai giá vốn hoặc tạo dữ liệu giao dịch giả. | Điều chỉnh lô/cá thể, delta/tồn sau và lịch sử trong cùng D1 batch; sản phẩm theo sê-ri chỉ đồng bộ với số cá thể thực tế. | Test tăng, giảm, về 0, âm/thập phân, mismatch lô/cá thể, trước/sau và không phát sinh doanh thu/lợi nhuận. |
| Hàng đang về và nhập thực tế | **Đã xác minh qua tests cục bộ.** Tách trạng thái hàng đang về khỏi tồn thực tế nhưng dùng cùng luồng nhập cần cập nhật batch, receipt, stock, lot/serial và history nguyên tử. | Cập nhật `received` bằng guarded UPDATE, kiểm tra remaining/current status, tạo receipt line với batch reference và idempotency key. | Test 3/10, 7/10, vượt remaining, retry, concurrency và rollback giữa batch. |
| Báo giá lưu thành công nhưng giao diện báo lỗi | **Đã xác minh bằng browser test cục bộ.** `event.currentTarget` trở thành null sau `await`, nên reset form sau save gây page error; refresh sau save có thể bị nhầm thành lỗi lưu. | Giữ form element trước await, dùng idempotency key, tách save success khỏi refresh error và chỉ reset sau refresh thành công. | Test POST success, no error toast, button restored, no page error, retry same key. |
| Upload ảnh Mobile | **Đã xác minh bằng browser test 390px và source/test.** Input file 1px/clip có thể không có vùng nhấn đủ lớn; HEIC/HEIF bị reject vì helper chỉ nhận JPEG/PNG/WebP. | Dùng vùng input full-size trong wrapper, accept HEIC/HEIF, decode browser-safe then convert to WebP, preserve 5/10 MiB limits and cancel behavior. | Test Android Chrome/iPhone Safari thật, HEIC decode support, cancel, retry và upload readback. |
| Giá dự kiến hàng đang về không đọc lại | **Đã xác minh trong code/test cục bộ.** API update có thể ghi đúng D1 nhưng UI chỉ đóng form và không tải lại danh sách; chuỗi trống còn bị `Number("")` coi là 0. | Sau API thành công gọi lại danh sách đợt; backend dùng parser integer không âm phân biệt rỗng và 0; test readback/blank/zero. | Test edit/readback, F5, nhiều thiết bị, lỗi API không hiện thành công, Build PC draft price-change update. |
| Mã sản phẩm bị cấp trùng/tái sử dụng | **Đã xác minh ở thiết kế và tests.** Mã preview có thể cũ giữa lúc mở form và lúc xác nhận; xóa sản phẩm không được giải phóng mã. | Bộ đếm D1 `bo_dem_ma`, cấp mã trong batch, giới hạn 99999 và không giảm counter khi xóa. | Không cấp mã dựa riêng `MAX()+1` hoặc Frontend; thử đồng thời, retry/idempotency và xóa rồi tạo tiếp. |
| Kiểm tra sản phẩm trùng | **Đã xác minh trong code hiện tại; chưa thấy test tự động chuyên biệt cho nhánh này.** Backend chuẩn hóa tên/thương hiệu, giới hạn so sánh trong danh mục và tình trạng rồi trả 409 nếu sản phẩm tương ứng đã tồn tại. | UI hướng người dùng chọn sản phẩm sẵn có thay vì tạo thêm bản ghi. | Thêm tests cho khác dấu/Unicode, khoảng trắng, nhãn hiệu rỗng, khác danh mục/tình trạng và concurrency; không coi `lower()` SQL là Unicode normalization đầy đủ nếu chưa test. |
| Serial trùng hoặc retry tạo giao dịch đôi | **Đã xác minh trong test local.** Serial lặp/Idempotency-Key lặp từng là rủi ro cho tồn và chứng từ. | Unique/check/trigger, D1 batch, Idempotency-Key; test duplicate rollback và retry không cộng tồn lần hai. | Test trùng trong cùng request và giữa request; xác minh mọi bảng/lịch sử sau rollback. |
| Điều kiện ảnh 1–5 khi nhập | **Đã xác minh.** Giao diện ban đầu cần đủ năm ảnh trong khi nghiệp vụ chấp nhận ít hơn; kiểm tra Backend cũng cần ràng buộc số lượng. | UI cho chọn/xem trước/bỏ/thay 1–5; server từ chối 0 và >5 cho sản phẩm mới, sản phẩm cũ không cần tải ảnh lại. | Kiểm tra 0,1,2,3,4,5,6 ở UI/API; kiểm thử lại R2/D1 liên kết và cleanup. |
| Ảnh gốc lớn và WebP | **Đã xác minh bằng unit/API tests.** Upload không thể chỉ dựa vào MIME khai báo hoặc giới hạn ở UI. | Frontend giới hạn ảnh gốc 10 MiB/40 MP, mã hóa WebP tối đa 1200 px/500 KiB; Worker xác minh bytes, MIME và output. | Test chữ ký sai, MIME sai, size boundary, trình duyệt không hỗ trợ WebP, R2 write và D1 failure; không fallback âm thầm. |
| Bảo toàn lịch sử khi xóa sản phẩm | **Đã xác minh bằng migration và Worker local.** FK trực tiếp có thể chặn delete hoặc cascade làm mất chi tiết lịch sử; R2 không nằm trong D1 transaction. | Snapshot/nullable refs, vô hiệu hóa tồn/lô/cá thể, giữ mã counter; ảnh chờ dọn trong queue và bỏ qua object dùng chung. | Không test delete trên Production; test hết tồn/còn tồn, phiếu/đơn/warranty/quote/return, ảnh shared và retry cleanup. |
| Mobile tràn ngang trong form nhập | **Đã xác minh trong Browser QA.** Grid/sidebar có min-content width lớn hơn viewport nhỏ. | Thêm `min-width:0`/responsive rules và kiểm tra viewport 390px. | Kiểm tra `scrollWidth <= clientWidth`, cột dài, menu mở/đóng và form ở thiết bị hẹp. |
| Nội dung tiếng Việt hiển thị sai trong công cụ | **Đã xác minh ở output fixture PowerShell/Wrangler.** Có lần chuỗi tiếng Việt trong terminal bị mojibake dù dữ liệu fixture/response nguồn là Unicode. | Xác minh bytes/JSON và SQLite Unicode trực tiếp thay vì kết luận dựa riêng console. | UTF-8 đầu/cuối; phân biệt lỗi encoding hiển thị, file thật và response; test dấu/đ/Unicode normalization. |
| Báo giá PDF và thư viện | **Đã xác minh ở browser test local/Preview.** In trình duyệt khó kiểm soát font, trang và tải; export cần không phụ thuộc ảnh linh kiện. | Dùng PDFMake 0.2.20 và VFS font vendor local; kiểm tra blob `%PDF`, Unicode và fixture nhiều trang; giữ logo, bỏ mã/ảnh sản phẩm theo yêu cầu. | Test PDF metadata/font, trang dài, ảnh/logo lỗi và dữ liệu dấu; rà license và cập nhật; lưu ý test download/browser không đảm bảo bản in thực tế. |
| Khôi phục parity Production | **Bằng chứng hạn chế.** Commit `8776387` có tiêu đề “restore production feature parity”, nhưng commit title không xác minh nguyên nhân gốc hay chính xác feature nào lệch. | Bản sửa có trong history; không suy diễn thêm. | Ghi source commit và deployment ID; so sánh Production/Preview route và asset sau deploy; test feature quan trọng thay vì chỉ health. |
| Nhánh Git và artifact Cloudflare khác nhau | **Đã xác minh tình huống.** Tài liệu release ghi có lần Pages được deploy thủ công từ `feature/product-intake-optimization`, không merge/push `main`; Pages Git Provider hiện được Wrangler liệt kê là `No`. | Ghi commit nguồn và deployment ID ở [TRIEN_KHAI.md](./TRIEN_KHAI.md). | Trước deploy đối chiếu `git rev-parse`, branch, source commit, Worker version và Pages deployment; không suy ra deployment từ `origin/main`. |
| R2/D1 cập nhật ảnh không nguyên tử xuyên dịch vụ | **Đã xác minh qua tests.** Nếu ghi object thành công nhưng D1 batch thất bại, có thể orphan; nếu xóa object trước commit, ảnh cũ có thể mất. | Upload mới rồi ghi D1; dọn object tạm nếu insert fail; khi thay ảnh giữ ảnh cũ đến khi batch D1 thành công, rồi dọn. | Kiểm thử failure injection cho từng bước, shared reference, queue/retry và trạng thái cuối. |

## Điểm chưa xác minh

Các mục dưới đây từng được đặt ra làm rủi ro/acceptance criterion nhưng **không tìm thấy bằng chứng đủ để kết luận là đã xảy ra sự cố**:

- Nguyên nhân cụ thể của mọi lần sai phiên bản GitHub/Cloudflare; chỉ xác minh được một số deployment thủ công từ branch khác và cần đối chiếu hash.
- Có hay không từng có serial trùng trong dữ liệu Production trước khi các constraint/test hiện tại chạy.
- Có hay không từng có dữ liệu tồn kho bị sai ngoài fixture migration cục bộ.
- Root cause chi tiết phía sau commit khôi phục parity `8776387`.
- Mức độ chống XSS/CSRF toàn diện, kiểm thử tải, pentest độc lập và phục hồi Production theo RTO/RPO.
- Tính tương thích hoàn toàn của PDF trên mọi trình duyệt/máy in và tải Excel trên mọi spreadsheet app.
- Không có test được commit cho toàn bộ UI flows; session history ghi nhiều browser verification thủ công nhưng không thay bộ regression UI có thể chạy lặp.

Trước dự án mới, ghi lỗi chỉ khi có incident record/log/test tái hiện. Không tái sử dụng một giả thuyết như bài học thực tế.
