# Chạy và triển khai

## Chạy cục bộ

### Backend

```powershell
cd HVDComputer\backend
npm install
npm run db:migrate:local
```

Tạo `backend\.dev.vars` với giá trị `SETUP_SECRET` riêng cho máy local, sau đó chạy:

```powershell
npm run dev
```

Worker mặc định lắng nghe tại `http://127.0.0.1:8787`. Tạo tài khoản quản trị một lần bằng `POST /api/cai-dat/khoi-tao-quan-tri`; xem định dạng request tại [API.md](./API.md).

### Frontend

Phục vụ nội dung trong `HVDComputer\frontend` bằng static server ở cổng 8080, ví dụ:

```powershell
npx http-server -p 8080
```

Trên localhost, frontend gọi Worker tại cổng 8787. Khi chạy qua Pages, `frontend/functions/api/[[path]].js` chuyển tiếp `/api/*` đến Worker qua HTTPS. Đặt `API_BASE_URL` trong `frontend/wrangler.toml` thành URL Worker thực tế trước khi deploy.

## Cloudflare

Tài nguyên HVDComputer được tạo trong tài khoản Cloudflare đã xác thực:

1. D1 `hvdcomputer-db` (ID cấu hình trong `backend/wrangler.toml`), migrations: `npm run db:migrate` (lệnh này dùng `--remote`).
2. R2 bucket `hvdcomputer-images`.
3. Worker `hvdcomputer-api`: `npm run deploy` từ `HVDComputer/backend`.
4. Pages `hdvcomputer`: `npx wrangler pages deploy . --project-name hdvcomputer` từ `HVDComputer/frontend`.
5. API proxy Pages trỏ tới URL HTTPS Worker trong `frontend/wrangler.toml`.

### Preview khôi phục parity Production

Preview dùng tài nguyên riêng, không dùng D1/R2 Production:

- D1: `hvdcomputer-preview-db` (ID cấu hình trong `HVDComputer/backend/wrangler.toml`).
- R2: `hvdcomputer-preview-images`.
- Worker: `hvdcomputer-api-preview`.
- Pages branch URL: `https://fix-production-regression-pa.hdvcomputer.pages.dev` (Cloudflare rút ngắn alias từ tên branch); biến Preview `API_BASE_URL` trỏ Worker Preview.

Tại lần kiểm tra ngày 2026-12-09, các migration `0010_*.sql`, `0011_xoa_thong_so_ky_thuat.sql`, `0012_con_bhh_product_condition.sql` và `0013_sua_so_seri_audit.sql` đã áp dụng trên Production và Preview; Wrangler xác nhận không còn migration chờ. Giữ nguyên tên các migration đã áp dụng; không sửa hai migration `0010`:

Trước đợt cập nhật Còn BHH, Preview đã kiểm tra `/api/health`, các trang chính, schema D1 và trạng thái migration. Worker Preview version `c5cc64e1-8656-4a47-a2b7-fb81d45a358f`; Pages Preview `https://fix-production-regression-pa.hdvcomputer.pages.dev`.

Production đã kiểm tra `/api/health`, các trang chính, schema D1 và `PRAGMA foreign_key_check`. Worker version `e56b6a1a-cbe8-41f8-bcc1-b936ae50dad9`; Pages deployment `https://dffe597b.hdvcomputer.pages.dev`, alias `https://hdvcomputer.pages.dev`.

Không áp dụng migration hoặc deploy Worker/Pages lên Production nếu chưa có duyệt rõ ràng. Không dùng dữ liệu Production làm dữ liệu thử.

#### Bổ sung tình trạng Còn BHH trên Preview (2026-12-09)

- Commit `6cb4d7f0cf1c5f776405cd8785a045602883fc6a` đã được push lên `main`.
- D1 Preview `hvdcomputer-preview-db`: migration `0012_con_bhh_product_condition.sql` đã áp dụng; không còn migration chờ và `PRAGMA foreign_key_check` trả rỗng.
- Trước migration Preview, bản export `sqlite3_cli_only` được khôi phục thử trong SQLite cô lập; `integrity_check=ok`, không có lỗi khóa ngoại.
- Worker `hvdcomputer-api-preview` version `dcdcdd96-bdcb-4b08-8b12-8456d5cefd19`.
- Pages deployment `f9d5293f-3a85-4c8b-a60d-fa895a1f0184`, môi trường Preview, nhánh `fix-production-regression-pa`, source `6cb4d7f`. Branch URL chính thức: https://fix-production-regression-pa.hdvcomputer.pages.dev.
- Worker và Pages `/api/health` trả HTTP 200; CORS cho branch URL trả đúng `Access-Control-Allow-Origin`. Alias deployment tự sinh chưa được cho phép trong CORS; dùng branch URL chính thức cho Preview.
- Preview chưa được kiểm thử nghiệp vụ có đăng nhập.

#### Bổ sung tình trạng Còn BHH trên Production (2026-12-09)

- Chủ dự án đã yêu cầu deploy Production trong yêu cầu tính năng.
- Trước thay đổi, đã export D1 Production ra ngoài repository: `hvdcomputer-db-before-0012-20261209.sql`, 33.914 bytes, SHA-256 `F7DC1A0DC4FB2736E60611C2721B0C76BB4BA2687FDF67F05C8682B874DACE49`.
- Khôi phục backup trong SQLite cô lập đạt `integrity_check=ok`, `foreign_key_check` rỗng. Chỉ mục FTS5 dẫn xuất được dựng lại từ bảng khách hàng; sau đó migration `0012` được chạy trên bản sao, integrity/FK và CHECK đạt, các số dòng chính được giữ nguyên.
- Production D1 `hvdcomputer-db`: migration `0012_con_bhh_product_condition.sql` đã áp dụng; Wrangler xác nhận không còn migration chờ. `PRAGMA foreign_key_check` rỗng trước và sau migration. Các bảng `san_pham`, `phieu_nhap`, `ton_kho_lo`, `chi_tiet_bao_gia` vẫn lần lượt có 8, 10, 2, 0 dòng như bản sao lưu.
- Worker Production version `63d069eb-1e6a-45ad-8dc0-d8b4522ad7c0`.
- Pages deployment `dd52ebf4-bce8-4d0d-b888-0eb9cb2f29b5`, môi trường Production, nhánh `main`, source commit `2efdb5f7a250064bc5f68d3721b411995626c25b`; URL deployment `https://dd52ebf4.hdvcomputer.pages.dev`, alias chính `https://hdvcomputer.pages.dev`.
- Worker và Pages `/api/health` HTTP 200; CORS preflight từ Pages chính HTTP 204 với origin được phép. Tám trang chính và trang chi tiết sản phẩm HTTP 200; trang Sản phẩm có bộ lọc/nhãn `Còn BHH`.
- Không đăng nhập hoặc tạo giao dịch thử trên Production. Luồng nghiệp vụ có xác thực chưa được kiểm thử sau deploy. Wrangler Pages cảnh báo worktree có các file yêu cầu untracked; deployment được gắn source commit `2efdb5f` và chỉ tải thư mục frontend.

Production đã deploy và kiểm tra:

- Trang: https://hdvcomputer.pages.dev
- API: https://hvdcomputer-api.havandungismeo.workers.dev

Tài khoản quản trị đã khởi tạo và xác minh đăng nhập. Đặc tả trong repository chứa mật khẩu mặc định dạng rõ; mật khẩu đó không được dùng cho production. Mật khẩu production được cấp riêng khi bàn giao, không lưu trong Git. Secret `SETUP_SECRET` đã xóa sau khi khởi tạo.

### Cập nhật tra cứu sản phẩm

Bản cập nhật giao diện sản phẩm không yêu cầu migration D1 mới. Sau khi commit/push, triển khai Worker trước khi Pages:

```powershell
cd HVDComputer\backend
npm run deploy
cd ..\frontend
npx wrangler pages deploy . --project-name hdvcomputer
```

Sau deploy, kiểm tra `/api/health` trên Worker và Pages, tải trang Sản phẩm/Chi tiết sản phẩm, rồi kiểm tra đăng nhập và tra cứu. Không dùng phiếu nhập thử trên D1 production.

Triển khai hoàn tất: Worker version `b73002df-ddbd-4ae7-81e8-d3ba97d6edf5`; Pages production source `74f8801` tại https://hdvcomputer.pages.dev. Các URL sạch `/san-pham` và `/chi-tiet-san-pham?id=...` cùng API health đã trả HTTP 200.

#### Sửa nhập hàng, sê-ri và nhãn Hàng lướt trên Preview (2026-12-09)

- Nhánh `fix/intake-serial-like-new`; commit implementation `2c71ca2`, commit allowlist Preview `9551484`.
- Trước migration, backup D1 Preview được lưu ngoài repository: `hvdcomputer-preview-before-0013-20261209.sql` (26.082 bytes, SHA-256 `3C202E72B5E8E94B33FE95582611057ADEAAF2B3C8D74C45BCDB76253A95F1FA`). Restore thử trong SQLite cô lập đạt integrity/FK.
- Migration `0013_sua_so_seri_audit.sql` đã áp dụng; Wrangler xác nhận không còn migration chờ. `PRAGMA foreign_key_check` từ D1 Preview trả rỗng. D1 từ chối remote `PRAGMA integrity_check` với `SQLITE_AUTH`; bản export sau migration khôi phục cô lập đạt `integrity_check=ok`, `foreign_key_check` rỗng và không đổi row count các bảng dữ liệu cũ.
- Worker Preview version `9b1b5674-f0b2-4a18-baf0-8eded874d9ba`; Pages Preview deployment `122b0744`, branch URL `https://fix-intake-serial-like-new.hdvcomputer.pages.dev`.
- Worker và Pages proxy `/api/health` HTTP 200; CORS preflight cho URL branch HTTP 204 và cho phép đúng origin.
- Pages project không có Git Provider; Pages được deploy bằng Wrangler CLI từ commit local `9551484`. Wrangler cảnh báo có ba file yêu cầu untracked ở root; các file đó không nằm trong thư mục Pages được upload và không được stage.
- Chưa có tài khoản Preview để kiểm thử authenticated workflows. Tại thời điểm triển khai Preview, Production chưa được thay đổi; đợt Production rollout sau đó được ghi ở cuối tài liệu.

### Cập nhật các nhóm giao dịch và Build PC

Trước khi cập nhật production, hoàn tất kiểm thử local rồi commit và push mã nguồn. Migration 0007 cần được áp dụng sau khi có bản sao lưu D1 thành công; không chạy migration nếu lệnh export lỗi hoặc file backup không tồn tại.

```powershell
cd HVDComputer\backend
$backup = Join-Path $env:USERPROFILE ("hvdcomputer-db-before-0007-{0}.sql" -f (Get-Date -Format "yyyyMMdd-HHmmss"))
npx wrangler d1 export hvdcomputer-db --remote --output $backup
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $backup)) { throw "D1 backup thất bại; dừng triển khai." }

npm run db:migrate
if ($LASTEXITCODE -ne 0) { throw "Migration D1 thất bại; dừng triển khai." }
npm run deploy
if ($LASTEXITCODE -ne 0) { throw "Worker deploy thất bại." }

cd ..\frontend
npx wrangler pages deploy . --project-name hdvcomputer
if ($LASTEXITCODE -ne 0) { throw "Pages deploy thất bại." }
```

Giữ file backup ngoài repository. Sau deploy, xác nhận Worker và Pages `/api/health`, đăng nhập, Tổng quan, Nhập hàng, Bán hàng, Build PC và Khách hàng. Nếu backup hoặc migration không thành công, dừng trước khi deploy Worker/Pages và không thử chỉnh sửa trực tiếp dữ liệu production.

#### Lần triển khai production (2026-12-03)

- Backup D1 được export và xác minh trước migration, lưu ngoài repository.
- Migration `0007_lo_hang_va_khach_hang.sql` đã áp dụng; Wrangler xác nhận không còn migration chờ.
- Worker version: `31bb5c6b-32fc-449d-9b51-77edc46f6b18`.
- Pages deployment `179b0536-bb4f-4c01-99ee-1e342faf49c1`, môi trường Production, nhánh `main`, source commit `09ed5df`.
- Worker và Pages `/api/health` cùng trả HTTP 200; các trang Tổng quan, Nhập hàng, Bán hàng, Build PC và Khách hàng đã trả HTTP 200.

#### Đưa tối ưu sản phẩm/nhập hàng lên Production (2026-12-03)

- Chủ dự án đã duyệt đưa bản Preview lên Production.
- Trước migration, đã lưu snapshot JSON D1 bên ngoài repository, gồm dữ liệu các bảng ứng dụng và schema; khôi phục thử vào SQLite trong bộ nhớ và xác nhận `integrity_check` thành công. Chỉ bỏ chỉ mục FTS5 có thể dựng lại từ dữ liệu khách hàng.
- Trước migration, mã sản phẩm lớn nhất là `SP00002`, bộ đếm là `2`, không có mã vượt giới hạn hoặc hậu tố số trùng.
- Migration `0010_gioi_han_ma_san_pham.sql` đã áp dụng; hai trigger giới hạn bộ đếm được xác nhận và không còn migration chờ.
- Worker Production version: `271c56db-7e86-4c1a-a9ea-356935ae1795`.
- Pages deployment `9a728719-3e8c-4c25-869b-7bb60ad9a929`, môi trường Production, nhánh `main`, source commit `cae395f`.
- `https://hdvcomputer.pages.dev/nhap-hang` và API health qua Pages/Worker cùng trả HTTP 200.

#### Cập nhật PDF báo giá và logo (2026-12-03)

- Sau khi chủ dự án duyệt Preview, frontend Pages được triển khai vào Production deployment `7988e7e1-f09c-4c69-be10-84a509917499`, source commit `40db4a6`, môi trường Production, nhánh Pages `main`: https://hdvcomputer.pages.dev.
- Deploy thủ công từ nhánh `feature/product-intake-optimization`; không merge hoặc push vào GitHub `main`.
- Thay đổi này chỉ cập nhật frontend. Không deploy Worker, không chạy migration và không ghi dữ liệu D1/R2.
- Worker/Pages API health, trang `/bao-gia`, logo PNG, PDFMake, VFS fonts và helper PDF đã trả HTTP 200 sau deploy.

#### Sửa nhập hàng, sê-ri và nhãn Hàng lướt (Production, 2026-12-09)

- Sau khi Preview được triển khai và kiểm tra, nhánh `fix/intake-serial-like-new` được fast-forward lên `main`; remote và local `main` xác nhận cùng commit `02a925b983a547d9b711bf753dacbd374b52cf77`.
- Backup D1 Production được lưu ngoài repository: `hvdcomputer-prod-before-0013-20261209.sql` (52.332 bytes, SHA-256 `D1466F8253CBC83B39AA765E6A02CB62D39C7A502DE89D68F4A662B17BD2A57B`). Wrangler không export toàn DB do FTS5; backup dùng filter 24 bảng thường, giữ 26 index/8 trigger thường, dựng lại FTS5 dẫn xuất và ba trigger đồng bộ khách hàng. Restore fixture đạt `integrity_check=ok`, FTS integrity-check và `foreign_key_check` rỗng.
- Trên restore fixture, migration `0013_sua_so_seri_audit.sql` giữ nguyên row counts của 23 bảng hiện có, tăng migration ledger đúng một dòng và tạo audit table rỗng.
- D1 Production `hvdcomputer-db`: áp dụng `0013_sua_so_seri_audit.sql`; Wrangler xác nhận không còn migration chờ, bảng `lich_su_sua_so_seri` tồn tại và `PRAGMA foreign_key_check` rỗng. So sánh live Production với backup sau migration: row counts của 23 bảng hiện có không đổi; ledger +1, audit table 0 dòng.
- Worker Production version `a1e39c91-6d2d-4965-926d-31a5884463c5`. Wrangler cảnh báo có nhiều environment vì config có Preview; dry-run xác nhận binding đúng top-level Production D1 `hvdcomputer-db` và R2 `hvdcomputer-images`.
- Pages deployment `a7f0a3e5-5d22-4b40-9416-a7f729c0580a`, môi trường Production, nhánh `main`, source `02a925b`; alias chính `https://hdvcomputer.pages.dev`.
- Worker và Pages proxy `/api/health` trả HTTP 200; CORS preflight từ Pages chính trả HTTP 204 và đúng `Access-Control-Allow-Origin`. Tám route chính `/`, `/san-pham`, `/danh-muc`, `/nhap-hang`, `/ban-hang`, `/bao-gia`, `/bao-hanh`, `/khach-hang` đều trả HTTP 200. Shared script có nhãn “Hàng lướt”, không còn “Còn BHH”.
- Không đăng nhập hoặc tạo giao dịch thử trên Production; UAT nghiệp vụ cần xác thực chưa hoàn tất. Ba file yêu cầu `.md` untracked ở root được giữ nguyên, không stage; Pages chỉ tải thư mục `frontend`.

#### Phát triển hàng đang về (Preview/Production, 2026-12-15)

- Commit code `aa9e95978a7e07aa79ef373189f3ddfe0eb69d57` đã push lên `feat/incoming-stock`; commit CORS `4a2c5900778defae077e9fea8799e79b3ad02fd8` được fast-forward/push lên `main`.
- Preview D1 backup: `hvdcomputer-preview-before-incoming-20261215.sql`, 28.969 bytes, SHA-256 `9FC968F508C42088280807E2CBF54052BD82D9C4D35102755BDF9630B794ABFC`. Restore fixture rebuild FTS5 và apply 0014–0016; integrity/FK clean.
- Preview migrations 0014–0016 đã apply. Worker Preview version `c953842b-1708-41ba-b547-eea3a9e15a56`; Pages Preview deployment `1059af95-3746-4d6a-83d9-3fa6646edc21`, branch `feat-incoming-stock`, URL `https://feat-incoming-stock.hdvcomputer.pages.dev`.
- Preview Worker/Pages `/api/health`, CORS branch và tám trang chính HTTP 200. Không có tài khoản Preview để UAT cần đăng nhập.
- Production backup: `hvdcomputer-prod-before-incoming-20261215.sql`, 118.885 bytes, SHA-256 `980CCA789A45E57E317DA0CDA0358D6932D1F3CD6E8BD52E67393E12719B75BA`. Restore fixture giữ 25 bảng, rebuild FTS5, apply 0014–0016, row counts giữ nguyên, integrity/FK clean.
- Production migrations 0014–0016 đã apply; Wrangler xác nhận không còn migration chờ, `foreign_key_check` rỗng. Live row count 25 bảng cũ không đổi; ledger +3; `hang_dang_ve` rỗng.
- Production Worker version `0719ca6b-cec0-45a8-99fa-1aabc69ae873`; Pages deployment `0aa95fa8-bbe5-4155-9278-767facf06454`, source `4a2c590`, URL chính `https://hdvcomputer.pages.dev`.
- Production Worker/Pages `/api/health`, CORS chính và tám trang chính HTTP 200. Không tạo giao dịch giả hoặc dữ liệu kinh doanh Production.

#### Sửa lỗi lưu và đồng bộ giá hàng đang về (Preview/Production, 2026-12-15)

- Commit code `3b78cf6d4133f0e757fa825fe9a9f75c00c0ffeb` và commit CORS `1b5650693103793b7bf7aa8ed9fac21a4b391ca4` đã push lên `fix/incoming-stock-price`, fast-forward/push `main`.
- Preview Worker version `f5733e7d-6876-438d-9256-e3443e8938f0`; Pages Preview deployment `48bc929d-a03e-49a4-bde3-74cd390f86b8`, branch URL `https://fix-incoming-stock-price.hdvcomputer.pages.dev`.
- Preview API thật dùng session tạm trong D1 Preview: POST tạo đợt, PUT giá nhập/bán `234000/567000`, GET readback trả đúng; session và đợt test đã dọn.
- Preview Worker/Pages `/api/health`, CORS branch và tám trang chính HTTP 200. Source Sản phẩm/Báo giá xác nhận refresh list/pending price update.
- Production Worker version `f0d1bd37-d131-4742-adbb-083e0473220f`; Pages Production deployment `e1c7fdca-5d8c-4511-857a-fd9b1f723ae0`, source `1b56506`, URL chính `https://hdvcomputer.pages.dev`.
- Production Worker/Pages `/api/health`, CORS chính và tám trang chính HTTP 200. Không có migration mới; không backup/migrate Production trong đợt này.
- Không dùng tài khoản Production hoặc tạo giao dịch test. UAT đăng nhập cần tài khoản được cấp chưa hoàn tất.

#### Đơn giản hóa danh mục và sửa tồn kho/sê-ri sản phẩm (Preview/Production, 2026-12-12)

- Commit `320d041e0c8a1f40b78846383aa103a30bc2fe6a` đã được push lên `fix/category-product-edit`, fast-forward lên `main` và push `origin/main`.
- Preview Worker version `e04b89e6-bcaa-4d33-9735-c893d862555b`; Pages Preview deployment `8194940f-ee40-44d1-8db8-56396b12f58d`, source `320d041`, branch URL `https://fix-category-product-edit.hdvcomputer.pages.dev`.
- Preview D1 không có migration chờ. Worker/Pages `/api/health`, CORS branch và tám trang chính trả HTTP 200; form Sản phẩm/Danh mục có source mới.
- Production Worker version `f5f0e232-993a-4fbe-941d-46a61ee5413e`; Pages Production deployment `b2fe2eb7-d47f-4a11-ae57-0b7f932510c9`, source `320d041`, alias chính `https://hdvcomputer.pages.dev`.
- Production D1 không có migration chờ, không chạy backup/migrate. Worker/Pages `/api/health`, CORS chính và tám trang chính trả HTTP 200; form Sản phẩm/Danh mục xác nhận source mới.
- Không đăng nhập hoặc tạo dữ liệu test trên Production. UAT nghiệp vụ cần tài khoản được cấp chưa hoàn tất.

#### Đặt phân trang Sản phẩm thành 10 (Production, 2026-12-09)

- Commit `55473f4270364b4e15b62d375e89a31708ffeae0` đã được push lên `main` và nhánh `fix/intake-serial-like-new`.
- Pages Production deployment `4937fbc5-6cff-492b-993b-b5c1dd54ba2d`, nhánh `main`, source `55473f4`; URL chính `https://hdvcomputer.pages.dev`.
- Trang `/san-pham` và URL deployment đều HTTP 200, HTML đang phục vụ có `kichThuoc=10`. Không thay đổi Worker hoặc D1; xuất danh sách vẫn lấy 100 sản phẩm mỗi trang để ghép đầy đủ kết quả.
