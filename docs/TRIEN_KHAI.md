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

Chưa có tài nguyên production nào được tạo hoặc deploy. Cần đăng nhập Wrangler, xác nhận quyền và xem chi phí Cloudflare trước khi tạo tài nguyên:

1. Đăng nhập bằng `npx wrangler login`.
2. Tạo D1 `hvdcomputer-db`, cập nhật `database_id` trong `backend/wrangler.toml`, rồi chạy `npm run db:migrate`.
3. Tạo bucket R2 `hvdcomputer-images`.
4. Đặt secret `SETUP_SECRET` bằng `npx wrangler secret put SETUP_SECRET` trong thư mục backend và deploy Worker bằng `npm run deploy`.
5. Cập nhật `API_BASE_URL` trong `frontend/wrangler.toml` thành URL HTTPS của Worker.
6. Deploy Pages từ thư mục frontend: `npx wrangler pages deploy . --project-name hvdcomputer`.
7. Gọi endpoint khởi tạo quản trị một lần với secret vừa đặt và mật khẩu mạnh. Không đưa secret hay mật khẩu vào Git.

Giá trị D1 ID và Worker URL hiện là placeholder; không deploy với các giá trị này. Pages project được đặt tên `hdvcomputer` để tạo URL `https://hdvcomputer.pages.dev`, URL này được cho phép trong CORS.
