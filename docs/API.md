# REST API

Tất cả API nội bộ yêu cầu phiên cookie trừ đăng nhập, đăng xuất, health và thiết lập quản trị một lần.

## Nhóm chính
- `POST /api/dang-nhap`
- `POST /api/dang-xuat`
- `GET /api/tai-khoan`
- `POST /api/tai-khoan/doi-mat-khau`
- `GET /api/tong-quan`
- `/api/danh-muc`
- `/api/san-pham`
- `/api/khach-hang`
- `/api/nhap-hang`
- `/api/ban-hang`
- `/api/bao-gia`
- `/api/bao-hanh`
- `POST /api/hinh-anh`
- `/api/cai-dat`
- `GET /api/health`

Phản hồi thành công: `{ "thanh_cong": true, "du_lieu": ... }`. Phản hồi lỗi: `{ "thanh_cong": false, "du_lieu": "Thông báo", "thong_bao": "Thông báo" }`.
