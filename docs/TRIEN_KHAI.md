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

Khởi tạo quản trị bằng endpoint một lần sau khi đặt `SETUP_SECRET` bằng `npx wrangler secret put SETUP_SECRET` trong thư mục backend. Dùng mật khẩu mạnh, riêng tư; không sử dụng mật khẩu ghi trong đặc tả đã công khai trong repository. Có thể xóa secret khởi tạo sau khi tạo tài khoản. URL Pages dự kiến là `https://hdvcomputer.pages.dev`.
