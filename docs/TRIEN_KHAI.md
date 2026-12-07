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

Migration ledger đã được kiểm tra chỉ đọc: Production có cả `0010_gioi_han_ma_san_pham.sql` và `0010_hard_delete_products.sql`; Preview có migration giới hạn mã và còn thiếu migration xóa sản phẩm. Giữ nguyên tên migration đã áp dụng; chỉ áp dụng migration còn thiếu trên D1 Preview rồi deploy Worker Preview trước Pages Preview:

```powershell
cd HVDComputer\backend
npx wrangler d1 migrations apply hvdcomputer-preview-db --remote --env preview
npx wrangler deploy --env preview
cd ..\frontend
npx wrangler pages deploy . --project-name hdvcomputer --branch fix/production-regression-parity
```

Kiểm tra `/api/health`, xác thực phiên đăng nhập Preview, mã dự kiến/cấp mã, retry idempotency, tồn kho/sê-ri, upload byte ảnh nén và metadata R2/D1. Không áp dụng migration hoặc deploy Worker/Pages lên Production và không dùng dữ liệu Production làm dữ liệu thử cho đến khi chủ dự án duyệt Preview.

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
