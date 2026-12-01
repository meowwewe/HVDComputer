# Chạy cục bộ

## Backend
```powershell
cd HVDComputer/backend
npm install
npm run db:migrate:local
npm run dev
```

Thiết lập tài khoản quản trị một lần bằng `/api/cai-dat/khoi-tao-quan-tri`, cần `SETUP_SECRET` trong `.dev.vars`/Cloudflare Secret.

## Frontend
Mở thư mục frontend bằng máy chủ tĩnh, ví dụ:
```powershell
npx http-server -p 8080
```
Cập nhật `frontend/js/cau-hinh.js` bằng URL Worker thực tế trước deploy Pages.
