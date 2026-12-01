# REST API

Base path: `/api`. Mọi API nghiệp vụ yêu cầu cookie phiên đăng nhập, ngoại trừ health, đăng nhập, đăng xuất và khởi tạo quản trị một lần.

## Tài khoản

- `GET /health`
- `POST /dang-nhap`
- `POST /dang-xuat`
- `POST /cai-dat/khoi-tao-quan-tri` — chỉ hoạt động khi chưa có tài khoản và cần `SETUP_SECRET`.
- `GET /tai-khoan`
- `POST /tai-khoan/doi-mat-khau`

Request khởi tạo quản trị:

```json
{
  "khoa_thiet_lap": "<SETUP_SECRET>",
  "email": "admin@example.com",
  "mat_khau": "<mật khẩu mạnh, tối thiểu 12 ký tự>"
}
```

## Nghiệp vụ

- `GET/POST /danh-muc`; `PUT/PATCH/DELETE /danh-muc/{id}`
- `GET/POST /san-pham`; `GET/PUT/PATCH /san-pham/{id}`
- `GET/POST /khach-hang`; `GET/PUT/PATCH /khach-hang/{id}`
- `GET/POST /nhap-hang`; `GET /nhap-hang/{id}`
- `GET/POST /ban-hang`; `GET /ban-hang/{id}`
- `GET/POST /doi-tra`
- `GET/POST /bao-gia`; `GET/PUT /bao-gia/{id}`; `POST /bao-gia/{id}/chuyen-don`
- `GET /bao-hanh`; `GET/PATCH/PUT /bao-hanh/{id}`
- `GET /tong-quan`
- `GET/PUT /cai-dat`
- `POST /hinh-anh` — tải ảnh JPEG, PNG hoặc WebP thô (tối đa 5 MB); ảnh được lưu vào R2.
- `GET/DELETE /hinh-anh/{id-or-object-key}` — xóa nhận ID bản ghi; đọc nhận object key.

Request nhập hàng, bán hàng và đổi trả có thể gửi header `Idempotency-Key` để chống tạo giao dịch trùng khi retry. Mã phải có tối đa 128 ký tự, chỉ gồm chữ-số, dấu chấm, gạch dưới, hai chấm hoặc gạch ngang.

Phản hồi thành công: `{ "thanh_cong": true, "du_lieu": ... }`. Phản hồi lỗi: `{ "thanh_cong": false, "du_lieu": "Thông báo", "thong_bao": "Thông báo" }`.
