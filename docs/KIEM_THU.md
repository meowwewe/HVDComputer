# Kết quả kiểm thử

## Đã kiểm tra cục bộ

- `npm test`: đạt, 10/10 kiểm thử helper, CORS và băm mật khẩu.
- `npm audit --omit=dev`: không phát hiện lỗ hổng phụ thuộc production.
- `node --check` cho Worker và Pages Function: đạt; cú pháp inline JavaScript của 11 trang HTML: đạt.
- `npm run db:migrate:local`: thành công, không còn migration chưa áp dụng (đã có 0001–0006).
- Worker `/api/health`: trả 200; CORS cho `https://hdvcomputer.pages.dev`: cho phép; origin ngoài allowlist: trả 403.
- Đã kiểm thử trước đó luồng nhập/bán, idempotency, bán sê-ri trùng, đổi trả, báo giá và chuyển báo giá thành đơn trên D1/Worker local.
- Đã mở trang đăng nhập trong trình duyệt và xác nhận form hiển thị; `git diff --check`: đạt.

## Kiểm thử bổ sung cho tra cứu và nhập sản phẩm

- Áp dụng migrations 0001–0006 trên một D1 local cô lập; không dùng dữ liệu production.
- `npm test`: đạt, 10/10; `node --check backend/src/index.js`, cú pháp inline JavaScript 11 trang HTML, `git diff --check` và `wrangler deploy --dry-run`: đạt.
- Worker/D1/R2 local: tạo sản phẩm mới qua phiếu nhập, upload ảnh thử và liên kết ảnh, tăng tồn lô, kiểm tra thống kê/chi tiết/lịch sử; tạo sản phẩm hàng cũ có sê-ri và phân bổ chi phí phát sinh vào giá vốn cá thể.
- Nhập thêm cá thể sê-ri vào sản phẩm có sẵn; xác nhận tồn cá thể/lô và giá vốn bình quân; gửi lại cùng `Idempotency-Key` không tăng tồn lần hai.
- Phiếu nhập có sê-ri trùng trả 409 và D1 batch rollback sản phẩm mới; bộ lọc còn hàng/sắp hết/hết hàng trả đúng nhóm dữ liệu.
- Mô phỏng menu trên tám URL clean của Pages và trang chi tiết; chỉ mục tương ứng active. Kiểm tra riêng lỗi đăng nhập 401, chuyển hướng phiên hết hạn và giữ bộ lọc khi quay lại danh sách.
- Không tạo hoặc sửa dữ liệu kiểm thử trên D1/R2 production.

## Đã xác minh production

- D1 production `hvdcomputer-db`: migrations 0001–0006 và 13 danh mục mặc định; chưa tạo đơn/sản phẩm kiểm thử production.
- Worker `https://hvdcomputer-api.havandungismeo.workers.dev/api/health`: HTTP 200.
- Pages `https://hdvcomputer.pages.dev/`: HTTP 200; `/api/health` qua proxy Pages: HTTP 200.
- Tài khoản quản trị được tạo và đăng nhập qua Pages API thành công; `GET /api/tai-khoan` trả đúng hồ sơ; đăng xuất thành công.
- Secret khởi tạo `SETUP_SECRET` đã xóa sau khi tạo tài khoản.
- Sau cập nhật: Worker deploy từ commit `97e2e78` (version `b73002df-ddbd-4ae7-81e8-d3ba97d6edf5`); Pages production deploy từ commit `74f8801`.
- Trang `/san-pham`, `/chi-tiet-san-pham?id=1`, Worker `/api/health` và Pages `/api/health` đều trả HTTP 200. Pages chuyển `.html` thành URL sạch bằng 308; đường dẫn sạch tiếp tục trả 200.
- Không tạo giao dịch thử trên D1/R2 production.

## Cập nhật 5 nhóm yêu cầu (kiểm thử local trước production)

- `npm test`: đạt 10/10; `node --check backend/src/index.js`, cú pháp 11 khối inline JavaScript và `git diff --check`: đạt.
- Áp dụng migrations 0001–0007 trên D1 local biệt lập: thành công. Mô phỏng nâng cấp dữ liệu legacy từ 0001–0006 rồi chạy 0007: tồn sản phẩm 5 được giữ nguyên, backfill 4 chiếc theo lô và 1 cá thể sẵn sàng không bị đếm trùng; dữ liệu phiếu nhập, dòng bán, hai cá thể và thời hạn bảo hành được giữ/khởi tạo đúng.
- Worker/D1 local: kiểm thử xem trước mã sản phẩm, nhập hàng và retry idempotency, bán theo lô/cá thể, giá bán cũ, hết tồn, trùng sê-ri, xác nhận liên kết khách cùng số điện thoại nhưng khác tên, snapshot bảo hành, lịch sử khách hàng, lịch sử nhập và số liệu Tổng quan; đạt.
- Trình duyệt local: đăng nhập và tải Tổng quan; màn hình Nhập hàng hiển thị mã tự sinh, bộ lọc/lịch sử; Bán hàng chọn cá thể và hiển thị gợi ý/confirmation khách; Build PC hiển thị đủ 13 danh mục và lọc sản phẩm theo danh mục; chi tiết khách mở được lịch sử đơn/báo giá/bảo hành.
- CORS được kiểm tra trên response thành công, lỗi 404 và nguồn không được phép; giao diện khách hàng xác nhận chi tiết đã hoạt động sau khi chuẩn hóa header CORS.
- Tại thời điểm kiểm thử local, chưa có thay đổi nào được áp dụng lên D1/R2 production; migration 0007 chỉ được triển khai sau khi push và sao lưu D1 thành công.

## Triển khai production 5 nhóm yêu cầu (2026-12-03)

- Đã export và xác minh backup D1 production trước khi migration; file backup được giữ ngoài repository.
- Migration 0007 đã áp dụng thành công; Wrangler xác nhận không còn migration chờ. Lần chạy đầu gặp danh mục `FAN` đã tồn tại và được rollback; sửa migration để bỏ qua danh mục trùng, kiểm thử trên SQLite cô lập, push commit `09ed5df`, rồi chạy lại thành công.
- Worker `hvdcomputer-api` deploy thành công, version `31bb5c6b-32fc-449d-9b51-77edc46f6b18`.
- Pages deployment ở môi trường Production, nhánh `main`, source commit `09ed5df`; deployment `179b0536-bb4f-4c01-99ee-1e342faf49c1`.
- Worker và Pages `/api/health` đều HTTP 200. Các trang `/`, `/tong-quan`, `/nhap-hang`, `/ban-hang`, `/bao-gia`, `/khach-hang` đều HTTP 200 sau redirect chuẩn hóa URL.
- Không tạo giao dịch hoặc dữ liệu kiểm thử trên D1/R2 production.

## Sửa số lượng ảnh khi nhập hàng (kiểm thử local)

- `npm test`: đạt 11/11; kiểm thử giới hạn backend từ 0 đến 6 ảnh xác nhận chỉ nhận 1–5.
- Trình duyệt local: chọn 1, 2, 3, 4 và 5 ảnh hiển thị đúng số ảnh xem trước; chọn 6 ảnh bị từ chối và giữ nguyên bộ ảnh đã chọn; bỏ ảnh và thay bộ ảnh hoạt động. Chọn 0 ảnh khi thêm sản phẩm mới hiển thị đúng thông báo yêu cầu.
- Worker/D1/R2 local cô lập: API từ chối 0 và 6 ảnh; tải 1 ảnh, tạo sản phẩm và hoàn tất phiếu nhập thành công; D1 liên kết ảnh với sản phẩm và R2 trả ảnh đã lưu. Nhập thêm sản phẩm có ảnh hiện hữu không cần tải ảnh lại.
- Trình duyệt hoàn tất nhập sản phẩm mới với đúng 1 ảnh; thay ảnh trước khi xác nhận và kiểm tra dữ liệu sau nhập đều đạt. Không thay đổi dữ liệu D1/R2 production trong kiểm thử.

## Chưa kiểm thử

- Chưa upload/đọc ảnh thử trên R2 production để tránh lưu dữ liệu kiểm thử; bucket và binding đã xác minh khi deploy.
- Chưa kiểm thử đầy đủ các nghiệp vụ CRUD/giao dịch trên production, xuất/nhập Excel, in PDF/PNG trên các trình duyệt, kiểm thử tải hoặc đánh giá bảo mật toàn diện.
- Chưa xác nhận trực quan giao diện responsive trên thiết bị thật; menu được kiểm tra bằng mô phỏng JavaScript dùng chung cho tám trang và trang chi tiết.

## Sửa lỗi tình trạng và đơn giản hóa nhập hàng (kiểm thử local 2026-12-03)

- `npm test`: đạt 12/12; migration 0001–0008 chạy trên D1 local cô lập, kiểm tra backfill phiếu Mới/Cũ/Hỗn hợp và giữ nguyên dữ liệu lịch sử.
- Worker/D1/R2 local cô lập: nhập sản phẩm Mới, Cũ và phiếu hỗn hợp; xác nhận tình trạng lô, tự sinh mã cá thể, lưu người bán, từ chối sản phẩm mới thiếu ảnh và chống cộng tồn trùng khi retry.
- Trình duyệt local: xác nhận sáu trường nhập liệu không còn; gợi ý chọn đúng sản phẩm có sẵn; có thể thêm sản phẩm Mới và Cũ trong cùng phiếu. Tạo sản phẩm mới với 0 ảnh bị chặn đúng thông báo; chọn 1 ảnh hiện xem trước, bỏ ảnh và chọn lại được; chọn 6 ảnh bị từ chối. Một sản phẩm mới hàng Cũ với 1 ảnh được thêm đúng vào danh sách phiếu.
- Trong kiểm thử giao diện, phát hiện và sửa lỗi JavaScript khiến thao tác thêm dòng tham chiếu nhầm tên biến tình trạng; kiểm tra lại thao tác thêm các dòng hàng Mới/Cũ và sản phẩm mới sau khi sửa.
- Trước khi migrate, export D1 production ra SQL ngoài repository; import vào SQLite cô lập thành công, `integrity_check` trả `ok`, đủ 24 bảng.
- Migration 0008 áp dụng thành công trên D1 production; truy vấn xác nhận cột `loai_tong_hop` tồn tại và không còn migration chờ.
- Commit `b3c398a` đã push lên `main` trước khi triển khai. Worker production deploy version `2367337c-2824-4554-a49e-39e28a882b0d`; Pages Production deployment `3cd7563f-bb28-4403-b728-0981fa3a98cc` từ commit `b3c398a`.
- Worker `/api/health`, Pages `/`, `/nhap-hang` và Pages `/api/health` đều trả HTTP 200. Không tạo giao dịch hoặc dữ liệu kiểm thử trên D1/R2 production.

## Báo giá PDF và logo HVDComputer (kiểm thử Preview 2026-12-03)

- Preview `feature-product-intake-optim.hdvcomputer.pages.dev`: cả 8 trang ứng dụng đều tải logo chung thành công, có `alt="HVDComputer"`; ảnh gốc 1254×1254 px, hiển thị trong sidebar ở kích thước 40×40 px. Đã kiểm tra sidebar mở/thu gọn, Light/Dark và ngăn điều hướng mobile.
- Báo giá nháp dùng sản phẩm Preview `SP00001` (Hàng mới, bảo hành 0 tháng), số lượng 2, đơn giá 30.000 đ; phí lắp ráp 1.000 đ, vận chuyển 2.000 đ, giảm giá 500 đ. Giao diện tính đúng tổng linh kiện 60.000 đ và thanh toán 62.500 đ; ảnh sản phẩm và logo tải thành công.
- Luồng PDF trên trình duyệt tạo blob `application/pdf` hợp lệ (`%PDF-1.3`), 1 trang, có ánh xạ Unicode nhúng và tên file `Bao-gia-HVDComputer-20261203-155026.pdf`. Một phép thử bố cục với 36 dòng QA tạm thời tạo PDF hợp lệ 3 trang; không có URL ảnh sản phẩm cũng tạo được PDF nhờ ô thay thế. Dữ liệu QA không được lưu.
- Bộ tự động hóa trình duyệt không phát sự kiện download kể cả với nút thử nghiệm tải đồng bộ; do đó không thể xác nhận tệp đã được ghi vào thư mục tải xuống bằng công cụ này. Chưa kiểm tra trực quan từng trang PDF nhiều trang hoặc in thực tế trên giấy A4.
- Reload trang báo giá không tái hiện HTTP 409 đã thấy ở phiên kiểm tra trước. Không lưu báo giá, không tạo/sửa dữ liệu D1 hoặc R2 production.

## Triển khai Production PDF báo giá và logo (2026-12-03)

- Chủ dự án đã duyệt triển khai Production.
- Pages Production deployment `7988e7e1-f09c-4c69-be10-84a509917499`, source commit `40db4a6`, môi trường Production, nhánh Pages `main`: https://hdvcomputer.pages.dev.
- Chỉ triển khai frontend Pages; không thay đổi Worker, không chạy migration và không ghi dữ liệu D1/R2.
- `npm test`: đạt 19/19. Pages `/`, `/bao-gia`, `/api/health`, Worker `/api/health`, logo PNG, PDFMake, VFS fonts và helper PDF đều trả HTTP 200; các tài nguyên tĩnh trả đúng MIME type.

## Mốc kiểm tra repository cho playbook (2026-12-08)

- `npm test` trong `HVDComputer/backend`: đạt 37/37 test trên source ở commit `467de34`; hai dòng `Error: simulated ... failure` trong output là failure injection có chủ đích của tests R2/D1 cleanup, không làm test thất bại.
- Đã rà `AGENTS.md`, README, docs, cấu hình Pages/Worker, migration list, commit/branch history, test inventory và checkpoint history để tổng hợp playbook.
- Wrangler Pages project được liệt kê `Git Provider: No`; `.github/workflows/deploy.yml` chạy `npm ci` và backend tests trên push `main`, không deploy Cloudflare.
- Đây là kiểm tra backend/repository cho thay đổi tài liệu, không phải chạy lại test UI, migration, Preview, Production, security audit hoặc performance benchmark. Các giới hạn và khoảng trống được ghi trong [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md) và [LESSONS_LEARNED.md](./LESSONS_LEARNED.md).

## Bổ sung tình trạng Còn BHH (local và Preview, 2026-12-09)

- `npm test` trong `HVDComputer/backend`: đạt 48/48. Hai thông báo `Error: simulated ... failure` là failure injection có chủ đích của kiểm thử dọn R2/D1; runner vẫn đạt. `node --check` Worker, test và JavaScript dùng chung; cú pháp inline script trên tám trang chính và trang chi tiết; `git diff --check`: đạt.
- Migration `0012_con_bhh_product_condition.sql` đã áp dụng trên D1 local. SQLite fixture chạy các migration 0001–0011, thêm dữ liệu liên kết sản phẩm/phiếu nhập/lô/đơn bán/bảo hành/báo giá/lịch sử rồi áp dụng 0012: ID và giá trị lịch sử được giữ, backfill báo giá hợp lệ, `PRAGMA foreign_key_check` rỗng; CHECK chấp nhận `con_bhh` và từ chối giá trị không hợp lệ.
- Wrangler xác nhận không còn migration local đang chờ; `wrangler deploy --dry-run --env preview` tạo bundle hợp lệ và chỉ liệt kê binding D1/R2 Preview, không triển khai.
- Trình duyệt local tĩnh: rà tám trang chính và chi tiết sản phẩm ở desktop 1365px, mobile 390px, light/dark; không có tràn chiều rộng trang sau khi stylesheet tải, các input/select/textarea hiển thị có cỡ chữ tối thiểu 16px. API tại localhost:8787 không chạy trong lượt rà này nên không xác minh thao tác UI với dữ liệu/API trực tiếp.
- Preview D1 đã được export bằng `sqlite3_cli_only` và khôi phục thử trong SQLite cô lập: `integrity_check=ok`, không có lỗi khóa ngoại, 29 bảng; FTS được phục hồi. Migration `0012` đã áp dụng trên Preview; Wrangler xác nhận không còn migration chờ và `PRAGMA foreign_key_check` trả rỗng.
- Worker Preview version `dcdcdd96-bdcb-4b08-8b12-8456d5cefd19`; Pages deployment `f9d5293f-3a85-4c8b-a60d-fa895a1f0184`, source `6cb4d7f`, nhánh `fix-production-regression-pa`. Worker và Pages `/api/health` trả HTTP 200. Branch URL `https://fix-production-regression-pa.hdvcomputer.pages.dev` trả CORS `Access-Control-Allow-Origin` khớp origin đã cấu hình.
- Wrangler cũng in một alias deployment tự sinh `https://fix-production-regression-pa-nkql.hdvcomputer.pages.dev`; origin alias này chưa nằm trong allowlist CORS và API trả 403 khi gửi origin đó. Không dùng alias tự sinh làm URL Preview chính thức.
- Trang sản phẩm Preview chuyển hướng đến đăng nhập; request phiên chưa xác thực trả 401. Không có tài khoản Preview được dùng để kiểm thử thao tác UI có dữ liệu, nên chưa hoàn tất UAT nghiệp vụ trên Preview.
- Backup D1 Production được export ngoài repository thành `hvdcomputer-db-before-0012-20261209.sql` (33.914 bytes, SHA-256 `F7DC1A0DC4FB2736E60611C2721B0C76BB4BA2687FDF67F05C8682B874DACE49`). Khôi phục cô lập đạt `integrity_check=ok`, `foreign_key_check` rỗng; dựng lại chỉ mục FTS5 dẫn xuất từ bảng khách hàng, kiểm tra FTS đạt, rồi chạy migration `0012` trên bản sao: integrity/FK đạt, cột snapshot có mặt, điều kiện không hợp lệ bị CHECK từ chối, số dòng sản phẩm/phiếu nhập/lô/báo giá được giữ nguyên.
- Production D1 đã áp dụng `0012_con_bhh_product_condition.sql`; Wrangler xác nhận không còn migration chờ. `PRAGMA foreign_key_check` rỗng trước và sau migration. Sau migration, số dòng trong `san_pham`, `phieu_nhap`, `ton_kho_lo`, `chi_tiet_bao_gia` lần lượt là 8, 10, 2, 0, khớp bản backup.
- Worker Production version `63d069eb-1e6a-45ad-8dc0-d8b4522ad7c0`; Pages Production deployment `dd52ebf4-bce8-4d0d-b888-0eb9cb2f29b5`, nhánh `main`, source `2efdb5f`, URL `https://dd52ebf4.hdvcomputer.pages.dev` (alias chính https://hdvcomputer.pages.dev).
- Worker và Pages `/api/health` trả HTTP 200; CORS preflight từ Pages chính trả HTTP 204 và cho phép đúng origin. Tám trang chính cùng trang chi tiết sản phẩm trả HTTP 200; HTML sản phẩm có lựa chọn và nhãn `Còn BHH`.
- Không đăng nhập hoặc tạo giao dịch thử trên Production. Luồng nghiệp vụ cần phiên đăng nhập chưa được kiểm thử sau deploy; xác minh Production ở đây bao gồm migration/dữ liệu, health, CORS và nội dung trang tĩnh.

## Sửa nhập hàng, sê-ri và nhãn Hàng lướt (local, 2026-12-09)

- Nguyên nhân lỗi xác nhận giá đã được tái hiện: sau khi thêm dòng, các ô giá `required` bị reset trong form; browser chặn submit bằng native constraint validation trước khi handler có thể dùng dữ liệu đã lưu trong giỏ hàng. Thêm `novalidate` và validation nghiệp vụ riêng để form chỉ kiểm tra dòng hàng đã thêm cùng thông tin chung.
- `npm test` trong `HVDComputer/backend`: đạt 55/55. Hai dòng `Error: simulated ... failure` là failure injection có chủ đích của test dọn R2/D1; runner hoàn tất thành công.
- `node --check` Worker, test sê-ri, JavaScript dùng chung và inline script trên tám trang chính cùng trang chi tiết sản phẩm: đạt. `git diff --check`: đạt.
- SQLite cô lập chạy toàn bộ migrations tới `0013_sua_so_seri_audit.sql`; integrity check `ok`, foreign-key check rỗng. Fixture kiểm tra D1-style update + audit: đổi sê-ri thành công có một bản ghi audit; update stale không ghi audit; CHECK từ chối audit no-op.
- Trình duyệt local rà tám trang ở desktop 1365px và mobile 390px, light/dark: không có page overflow; input/select/textarea trên mobile từ 16px; không phát sinh uncaught page error trong lần rà. Đây là kiểm tra bố cục với API local chưa chạy, không phải UAT nghiệp vụ có dữ liệu.
- Luồng nhập được kiểm tra trên trang local bằng trạng thái sản phẩm và API giả lập: thêm dòng giá nhập 1.000.000; các ô giá được reset và `form.checkValidity()` là false; bấm xác nhận vẫn gọi POST giả lập một lần với `don_gia: 1000000`, rồi dọn giỏ. Dòng đang soạn chưa thêm hiển thị cảnh báo và không gửi phiếu. Chưa xác minh retry, gửi lặp, nhiều dòng hoặc API Worker/D1 trực tiếp.
- Test backend hiệu chỉnh sê-ri dùng mock D1; fixture SQLite xác minh câu lệnh UPDATE/audit và FK trên schema mới. Chưa chạy Preview có đăng nhập.
- Nhãn giao diện `con_bhh` được kiểm tra là “Hàng lướt”; giữ nguyên giá trị kỹ thuật và màu xanh, không đổi snapshot, dữ liệu hay thời hạn/chính sách bảo hành.
- Tại thời điểm hoàn tất kiểm thử local, chưa backup/áp dụng migration `0013` hoặc deploy Production. Kết quả Preview/Production tiếp theo được ghi ở các mục bên dưới. Không sử dụng SKILL.

## Sửa nhập hàng, sê-ri và nhãn Hàng lướt (Preview, 2026-12-09)

- Commit `2c71ca2` (implementation) và `9551484` (Preview CORS allowlist) đã được push lên `fix/intake-serial-like-new`; `main` tại thời điểm triển khai Preview là `d93bb0a`.
- Trước migration, D1 Preview `hvdcomputer-preview-db` được export ngoài repository thành `hvdcomputer-preview-before-0013-20261209.sql` (26.082 bytes, SHA-256 `3C202E72B5E8E94B33FE95582611057ADEAAF2B3C8D74C45BCDB76253A95F1FA`). Restore thử đạt `integrity_check=ok`, `foreign_key_check` rỗng, 29 bảng.
- Migration `0013_sua_so_seri_audit.sql` đã áp dụng trên D1 Preview; Wrangler xác nhận không còn migration chờ và bảng audit tồn tại. `PRAGMA foreign_key_check` trên Preview trả rỗng. D1 từ chối lệnh remote `PRAGMA integrity_check` với `SQLITE_AUTH`; export sau migration được restore cô lập, `integrity_check=ok`, `foreign_key_check` rỗng. So sánh export trước/sau cho thấy không đổi row count của các bảng dữ liệu cũ; chỉ migration ledger tăng một dòng và bảng audit mới được thêm.
- Worker Preview `hvdcomputer-api-preview`, version `9b1b5674-f0b2-4a18-baf0-8eded874d9ba`; health HTTP 200.
- Pages Preview deployment `122b0744` tại `https://fix-intake-serial-like-new.hdvcomputer.pages.dev`, thực hiện từ commit local `9551484`; Pages `/api/health` HTTP 200 qua proxy. CORS preflight từ URL branch trả HTTP 204 và `Access-Control-Allow-Origin` khớp.
- Không có tài khoản Preview được dùng để kiểm thử thao tác cần đăng nhập; chưa hoàn tất UAT nghiệp vụ qua Worker/D1 trực tiếp. Các kiểm thử nhập hàng trên browser dùng API giả lập, test serial backend dùng D1 mock và SQLite fixture.
- Sau xác nhận Preview, ba commit đã được fast-forward/push lên `main`; Production rollout được ghi bên dưới. Không dùng Production làm dữ liệu thử.

## Sửa nhập hàng, sê-ri và nhãn Hàng lướt (Production, 2026-12-09)

- Commit `02a925b983a547d9b711bf753dacbd374b52cf77` đã được fast-forward lên `main` và xác minh trùng `origin/main`; nhánh Preview `fix/intake-serial-like-new` cũng trỏ tới commit này.
- Backup D1 Production lưu ngoài repository: `hvdcomputer-prod-before-0013-20261209.sql` (52.332 bytes, SHA-256 `D1466F8253CBC83B39AA765E6A02CB62D39C7A502DE89D68F4A662B17BD2A57B`). Wrangler export thường bị chặn bởi FTS5; bản backup dùng export chọn 24 bảng thường, kèm 26 index và 8 trigger thường từ schema D1, dựng lại FTS5 dẫn xuất cùng 3 trigger đồng bộ từ `khach_hang`.
- Restore thử của đúng file backup trong SQLite cô lập: `integrity_check=ok`, `foreign_key_check` rỗng, FTS5 `integrity-check` đạt; đủ 24 bảng dữ liệu thường. Migration `0013` chạy trên fixture, 23 bảng dữ liệu hiện có giữ nguyên số dòng, migration ledger tăng một dòng và bảng audit mới rỗng.
- Production D1 `hvdcomputer-db`: migration `0013_sua_so_seri_audit.sql` đã áp dụng; Wrangler xác nhận không còn migration chờ, bảng `lich_su_sua_so_seri` tồn tại và `PRAGMA foreign_key_check` rỗng. Đối chiếu trực tiếp số dòng sau migration với backup: 23 bảng dữ liệu cũ không đổi, ledger +1 và audit table có 0 dòng.
- Worker Production version `a1e39c91-6d2d-4965-926d-31a5884463c5`; dry-run xác nhận binding `hvdcomputer-db` và `hvdcomputer-images`. Wrangler báo cảnh báo cấu hình có nhiều environment khi deploy top-level, nhưng binding triển khai đúng Production.
- Pages Production deployment `a7f0a3e5-5d22-4b40-9416-a7f729c0580a`, nhánh `main`, source `02a925b`, URL chính `https://hdvcomputer.pages.dev`.
- Worker và Pages proxy `/api/health` HTTP 200; CORS preflight từ Pages chính HTTP 204 với origin chính xác. Tám route chính `/`, `/san-pham`, `/danh-muc`, `/nhap-hang`, `/ban-hang`, `/bao-gia`, `/bao-hanh`, `/khach-hang` đều HTTP 200. Shared script Production chứa nhãn “Hàng lướt”, không còn nhãn “Còn BHH”.
- Không đăng nhập hoặc tạo giao dịch thử trên Production; UAT các luồng cần xác thực chưa hoàn tất. Các kiểm thử UI/API trước release dùng browser local, API giả lập, D1 mock và SQLite cô lập.

## Đơn giản hóa danh mục và sửa tồn kho/sê-ri sản phẩm (local, 2026-12-12)

- `npm test` trong `HVDComputer/backend`: đạt 69/69. Hai dòng `Error: simulated ... failure` là failure injection có chủ đích của test dọn R2/D1; runner hoàn tất thành công.
- Test tập trung xác nhận: API danh mục không nhận/ghi `thuoc_tinh`, không trả trường này, nhưng dữ liệu D1 cũ không bị chạm; form danh mục không còn trường thuộc tính kỹ thuật.
- Test tồn kho xác nhận tăng, giảm, về 0, số âm/thập phân, mismatch tổng lô, sản phẩm theo sê-ri và số cá thể sẵn sàng; điều chỉnh ghi delta/tồn sau, cập nhật lô theo FIFO, không tạo đơn/phiếu nhập/bán hoặc thay doanh thu/lợi nhuận.
- Fixture SQLite cô lập chạy các câu lệnh stock update/product update/history/lot adjustment: giảm và tăng tồn, lịch sử trước/sau, tổng lô và dữ liệu Ngoại hình cũ đạt; `changes()=1` chỉ ghi history khi product update thành công.
- Test sê-ri xác nhận chuỗi trống thành `NULL`, không kiểm tra trùng khi trống, có thể bổ sung/sửa/xóa; lịch sử sửa sê-ri không đổi snapshot giao dịch/bảo hành.
- `node --check` Worker và test mới đạt; cú pháp inline JavaScript trên tám trang chính và trang chi tiết đạt; `git diff --check` đạt.
- Không cần migration D1 cho đợt này; không áp dụng thay đổi Production hoặc tạo dữ liệu test Production.

## Hàng đang về – giai đoạn 1–4 (local, 2026-12-15)

- Giai đoạn 1: migration `0014_hang_dang_ve.sql` áp dụng local; bảng/index, CHECK số lượng/giá/trạng thái và FK đạt. API tạo/sửa/hủy/list cho sản phẩm có sẵn hoặc mới, duplicate detection, edit below received và product delete protection có test.
- Giai đoạn 2: migration `0015_hang_dang_ve_bao_gia.sql` áp dụng local; snapshot nguồn tồn/đợt/giá/ngày đạt. Build PC có bộ lọc Có sẵn/Hàng đang về, chọn đợt, cảnh báo chờ hàng, giá dự kiến và ghi chú PDF. API báo giá kiểm tra remaining, price match và chặn chuyển đơn incoming.
- Giai đoạn 3: migration `0016_hang_dang_ve_nhap.sql` áp dụng local; dòng phiếu nhập liên kết đợt/số nhận. Test 3/10 rồi 7/10, chặn vượt remaining, idempotency và concurrent conflict đạt.
- Giai đoạn 4: Tổng quan hiển thị hàng đang về riêng, Danh mục thống kê số đang về, Bán hàng Backend vẫn chỉ bán tồn thực tế. Hồi quy toàn bộ backend đạt 90/90.
- `node --check` Worker/test/shared JS và cú pháp inline script trên tám trang chính + chi tiết đạt; `git diff --check` đạt.
- Chưa có UAT đăng nhập/Preview/Production; không tạo dữ liệu Production.

## Sửa lỗi lưu và đồng bộ giá hàng đang về (local, 2026-12-15)

- Nguyên nhân đã xác minh: API cập nhật đúng hai cột giá theo đợt, nhưng frontend sau khi lưu không tải lại danh sách đợt nên danh sách đang mở giữ giá cũ; API trực tiếp còn dùng `Number("")` nên chuỗi trống bị xem như giá 0.
- Backend phân biệt rỗng/null với số 0: giá trống/null, boolean, số thập phân hoặc âm bị từ chối; số nguyên không âm được lưu. PUT/PATCH chỉ cập nhật đúng batch id và kiểm tra xung đột trạng thái/số nhận.
- Test readback: PUT giá nhập 110, giá bán 170 rồi GET `/api/hang-dang-ve/9` trả đúng hai giá. Test blank/zero cho create và edit đạt.
- Build PC draft có cảnh báo giá đợt thay đổi, nút Cập nhật giá mới và không tự sửa báo giá đã lưu; save/PDF bị khóa khi còn giá pending.
- Full backend đạt 93/93; `node --check`, parse inline script và `git diff --check` đạt.

## Sửa lỗi lưu báo giá và upload ảnh Mobile (local, 2026-12-19)

- Kiểm thử bổ sung trong `quote-save.test.js` chạy hàm submit với API giả lập. Trước đây khóa lưu được mở trước khi tải xong danh sách. Khi tải lỗi, form vẫn ở chế độ tạo mới nên POST tiếp với khóa cũ có thể trả về báo giá cũ và bỏ qua chỉnh sửa. Nay form chuyển sang cập nhật bằng ID đã nhận. Bộ test đạt 101/101. Cần kiểm tra riêng việc đọc lại dữ liệu D1/R2 bằng tài khoản Preview.

- Nguyên nhân lưu báo giá: `event.currentTarget` trở thành null sau `await`; reset form sau save gây page error. Lỗi refresh danh sách sau save còn bị diễn giải như lỗi lưu. Sửa bằng form element được giữ trước await, idempotency key, success/error tách và reset chỉ sau refresh thành công.
- Browser test 390px: POST `/api/bao-gia` được mock 201; chỉ có toast “Đã lưu báo giá”, không có toast lỗi, nút trở lại “Lưu báo giá”, không có page error.
- Nguyên nhân upload: input file trong Nhập hàng dùng 1px/clip, helper chỉ nhận JPEG/PNG/WebP và `DataTransfer` không có fallback. Sửa vùng input full-size, accept HEIC/HEIF, decode browser-safe + WebP, DataTransfer fallback và cancel không xóa selection.
- Browser test 390px: input `anhSanPham` accept HEIC/HEIF, opacity 0, width 154px/height 44px/z-index 2; chọn PNG bằng DataTransfer, `anhDem` thành 1/5 và preview 1 ảnh.
- Full backend đạt 100/100; `node --check`, parse inline script và `git diff --check` đạt. Chưa kiểm thử thiết bị iPhone Safari/Android Chrome thật; browser test là Chromium mô phỏng viewport.

## Sửa lỗi lưu và đồng bộ giá hàng đang về (Preview/Production, 2026-12-15)

- Commit code `3b78cf6d4133f0e757fa825fe9a9f75c00c0ffeb`; commit CORS Preview `1b5650693103793b7bf7aa8ed9fac21a4b391ca4`; cả hai đã push lên `fix/incoming-stock-price` và fast-forward/push `main`.
- Preview Worker version `f5733e7d-6876-438d-9256-e3443e8938f0`; Pages Preview deployment `48bc929d-a03e-49a4-bde3-74cd390f86b8`, branch URL `https://fix-incoming-stock-price.hdvcomputer.pages.dev`.
- Preview API thật dùng session tạm trong D1 Preview: tạo đợt hàng đang về, PUT giá nhập/bán `234000/567000`, GET readback trả đúng hai giá; dữ liệu/session test đã dọn. Không dùng Production làm dữ liệu test.
- Preview Worker/Pages `/api/health` HTTP 200; CORS preflight branch HTTP 204; tám trang chính HTTP 200. Source Sản phẩm/Báo giá xác nhận refresh list và pending price update.
- Production Worker version `f0d1bd37-d131-4742-adbb-083e0473220f`; Pages Production deployment `e1c7fdca-5d8c-4511-857a-fd9b1f723ae0`, source `1b56506`, URL chính `https://hdvcomputer.pages.dev`.
- Production Worker/Pages `/api/health` HTTP 200; CORS preflight HTTP 204; tám trang chính HTTP 200. Source Sản phẩm/Báo giá xác nhận fix.
- Không có tài khoản Production được dùng để UAT giao dịch; không tạo dữ liệu kinh doanh Production.

## Hàng đang về – Preview và Production (2026-12-15)

- Commit `aa9e95978a7e07aa79ef373189f3ddfe0eb69d57` đã push lên `feat/incoming-stock`; commit CORS Preview `4a2c5900778defae077e9fea8799e79b3ad02fd8` được fast-forward/push lên `main`.
- Preview backup D1: `hvdcomputer-preview-before-incoming-20261215.sql`, 28.969 bytes, SHA-256 `9FC968F508C42088280807E2CBF54052BD82D9C4D35102755BDF9630B794ABFC`. Restore fixture giữ 25 bảng thường, rebuild FTS5, apply 0014–0016, integrity/FK clean.
- Preview D1 migrations 0014–0016 đã apply; Wrangler xác nhận không còn migration chờ. Worker Preview version `c953842b-1708-41ba-b547-eea3a9e15a56`; Pages Preview deployment `1059af95-3746-4d6a-83d9-3fa6646edc21`, branch `feat-incoming-stock`, URL `https://feat-incoming-stock.hdvcomputer.pages.dev`.
- Preview Worker/Pages `/api/health` HTTP 200; CORS preflight từ branch URL HTTP 204; tám trang chính HTTP 200. Source Sản phẩm/Báo giá/Nhập hàng xác nhận UI hàng đang về.
- Production backup D1: `hvdcomputer-prod-before-incoming-20261215.sql`, 118.885 bytes, SHA-256 `980CCA789A45E57E317DA0CDA0358D6932D1F3CD6E8BD52E67393E12719B75BA`. Restore fixture giữ 25 bảng, rebuild FTS5, apply 0014–0016, 25 bảng dữ liệu cũ giữ nguyên row count, ledger +3, integrity/FK clean.
- Production D1 migrations 0014–0016 đã apply; Wrangler xác nhận không còn migration chờ, `foreign_key_check` rỗng. So sánh live với backup: 25 bảng cũ không đổi, ledger +3, `hang_dang_ve` rỗng.
- Production Worker version `0719ca6b-cec0-45a8-99fa-1aabc69ae873`; Pages deployment `0aa95fa8-bbe5-4155-9278-767facf06454`, source `4a2c590`, URL chính `https://hdvcomputer.pages.dev`.
- Production Worker/Pages `/api/health` HTTP 200; CORS preflight HTTP 204; tám trang chính HTTP 200. Source Sản phẩm/Báo giá/Nhập hàng xác nhận UI hàng đang về.
- Không có tài khoản Preview/Production được dùng để UAT cần đăng nhập. Không tạo giao dịch giả hoặc dữ liệu kinh doanh Production; chỉ smoke test health/routes/source.

## Preview và Production danh mục/tồn kho/sê-ri (2026-12-12)

- Commit `320d041e0c8a1f40b78846383aa103a30bc2fe6a` đã được push lên `fix/category-product-edit` và fast-forward lên `main`.
- Preview Worker version `e04b89e6-bcaa-4d33-9735-c893d862555b`; Preview Pages deployment `8194940f-ee40-44d1-8db8-56396b12f58d`, source `320d041`, branch URL `https://fix-category-product-edit.hdvcomputer.pages.dev`.
- Preview D1 `hvdcomputer-preview-db`: Wrangler xác nhận không còn migration chờ. Worker và Pages `/api/health` HTTP 200; CORS preflight từ branch URL HTTP 204 và đúng origin. Tám trang chính HTTP 200; source trang Sản phẩm có trường tồn kho và không có Ngoại hình, source trang Danh mục không có thuộc tính kỹ thuật.
- Production Worker version `f5f0e232-993a-4fbe-941d-46a61ee5413e`; Production Pages deployment `b2fe2eb7-d47f-4a11-ae57-0b7f932510c9`, source `320d041`, URL chính `https://hdvcomputer.pages.dev`.
- Production D1 `hvdcomputer-db`: không có migration chờ nên không chạy backup/migrate. Worker và Pages `/api/health` HTTP 200; CORS preflight HTTP 204 với origin chính xác. Tám trang chính HTTP 200; source trang Sản phẩm/Danh mục xác nhận form mới.
- Không có tài khoản Preview/Production được dùng để tạo giao dịch test; UAT các luồng cần đăng nhập chưa hoàn tất. Không thay dữ liệu D1/R2 Production.

## Đặt phân trang trang Sản phẩm thành 10 (Production, 2026-12-09)

- Trang Sản phẩm đổi từ 20 xuống 10 sản phẩm mỗi trang; `npm test` backend không chạy lại vì không có thay đổi backend. Kiểm tra cú pháp inline script và xác nhận query API dùng `kich_thuoc=10`; xuất toàn bộ sản phẩm tiếp tục dùng 100 mỗi truy vấn.
- Commit `55473f4270364b4e15b62d375e89a31708ffeae0` đã được push lên `main` và `fix/intake-serial-like-new`.
- Pages Production deployment `4937fbc5-6cff-492b-993b-b5c1dd54ba2d`, source `55473f4`. URL chính `/san-pham` và URL deployment đều HTTP 200, HTML có `const kichThuoc=10` và không còn `const kichThuoc=20`.
- Không triển khai Worker, chạy migration hoặc thay đổi dữ liệu D1/R2.

## Đồng bộ trả hàng, bảo hành và khách hàng · 2026-12-30

- Bản ứng dụng `05b2341`, migration `0018_doi_tra_bao_hanh_khach_hang.sql`. Kiểm thử backend 107/107. Kiểm tra cú pháp JavaScript và build thử Worker đạt. Dự án không có script lint riêng.
- Preview Worker `dcae885f-2fdb-44e4-95b7-c79a994c564f`, Pages `c44cf830-3405-4d17-849f-716787217167` tại https://returns-warranty.hdvcomputer.pages.dev. Edge tự động 1366 và 390 px, tám trang, không tràn ngang, không lỗi console/API trong lượt cuối. Không dùng thiết bị di động thật.
- Đã thử bán lô và cá thể chung đơn, tháng bảo hành riêng, tên thiếu SĐT, hóa đơn, tra cứu khách và sê-ri, hủy trước xác nhận, trả theo dòng, gửi lặp, hoàn tất đơn, hàng không nhập kho, bảo hành chỉ đọc, bán lại mã mới, chuẩn hóa SĐT và đối chiếu tổng tiền, lợi nhuận, tồn. Đã dọn bộ dữ liệu thử riêng trên Preview.
- Production Worker `dec9a163-9b50-4edb-92a4-02ed9c0dd857`, Pages `bc6a3156-6937-46c4-9e98-885290be9a00` tại https://hdvcomputer.pages.dev. Kiểm tra chỉ đọc sau triển khai. Tám trang khớp, health tốt, D1 quick_check OK, không lỗi FK. Đã thử khôi phục ngoài Git và chạy thử migration. Giữ nguyên 12 đơn, 13 bảo hành, 4 phiếu trả, tổng tồn, doanh thu và lợi nhuận. Tạo 4 hồ sơ riêng từ đơn có tên thiếu SĐT, đóng 4 bảo hành theo phiếu trả hoàn tất, không còn bảo hành thiếu liên kết dòng.
