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
