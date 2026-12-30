# Hướng dẫn thiết kế và vận hành cơ sở dữ liệu

## Mục lục

- [Nguyên tắc thiết kế](#nguyên-tắc-thiết-kế)
- [D1 trong HVDComputer](#d1-trong-hvdcomputer)
- [Migration và transaction](#migration-và-transaction)
- [Toàn vẹn lịch sử](#toàn-vẹn-lịch-sử)
- [Backup, restore và vận hành](#backup-restore-và-vận-hành)

## Nguyên tắc thiết kế

1. Xác định entity, ownership, vòng đời dữ liệu, cardinality và consistency trước khi lập bảng.
2. Dùng Primary Key ổn định; Foreign Key cho quan hệ; `UNIQUE` cho định danh nghiệp vụ; `CHECK` cho range/enum có kiểm soát.
3. Giá tiền lưu số nguyên theo đơn vị nhỏ nhất thống nhất; không lưu tiền dưới dạng float. Quantity, precision và rounding phải được định nghĩa.
4. Thêm index dựa trên filter/join/order thực tế; cân nhắc chi phí ghi và index trùng.
5. Snapshot thuộc tính dùng trong giao dịch (tên, giá, serial, warranty, danh mục) khi dữ liệu nguồn có thể thay đổi/xóa.
6. Ghi rõ retention, soft/hard delete, audit, backup và khôi phục trước khi triển khai.

## D1 trong HVDComputer

- D1 là SQLite managed database. Migration nằm tại `HVDComputer/backend/migrations/`; bindings và tên database nằm trong `wrangler.toml`.
- Các nhóm bảng hiện có gồm tài khoản/phiên/giới hạn đăng nhập; danh mục/sản phẩm/ảnh; cá thể/lô và bộ đếm mã; khách hàng; phiếu nhập/chi tiết; đơn bán/chi tiết; bảo hành/lịch sử; báo giá/chi tiết; đổi trả/chi tiết; lịch sử tồn; settings; hàng đợi cleanup R2.
- Xem cột và quan hệ chi tiết tại [CO_SO_DU_LIEU.md](./CO_SO_DU_LIEU.md); danh sách route đọc/ghi tại [API.md](./API.md).
- Migration hiện trạng: `0001_khoi_tao.sql` đến `0009_serial_snapshot_warranty_search.sql`, hai file `0010_gioi_han_ma_san_pham.sql` và `0010_hard_delete_products.sql`, `0011_xoa_thong_so_ky_thuat.sql`, `0012_con_bhh_product_condition.sql`, `0013_sua_so_seri_audit.sql`, `0014_hang_dang_ve.sql`, `0015_hang_dang_ve_bao_gia.sql`, rồi `0016_hang_dang_ve_nhap.sql`. Hai migration mang prefix `0010` là tên lịch sử có thật và phải giữ nguyên; dùng migration ledger, không tự suy diễn thứ tự từ prefix số.
- `0011_xoa_thong_so_ky_thuat.sql` được tạo theo yêu cầu loại bỏ các cột `thong_so`; không coi migration đó là ví dụ migration không mất dữ liệu.
- `0012_con_bhh_product_condition.sql` mở rộng các CHECK enum tình trạng, dựng lại bảng có ràng buộc mà không đổi ID/dữ liệu và thêm snapshot tình trạng cho dòng báo giá; trước khi apply cần kiểm thử với dữ liệu đại diện và kiểm tra FK/index/trigger.
- `0013_sua_so_seri_audit.sql` thêm audit thay đổi sê-ri gắn với cá thể và tài khoản; không thay dữ liệu giao dịch hoặc chính sách bảo hành.
- `0014_hang_dang_ve.sql` thêm bảng đợt hàng đang về với CHECK số lượng/giá/trạng thái và khóa idempotency.
- `0015_hang_dang_ve_bao_gia.sql` lưu snapshot nguồn tồn/đợt/giá/ngày trong dòng báo giá.
- `0016_hang_dang_ve_nhap.sql` liên kết dòng phiếu nhập với đợt và số lượng nhận.
- `0017_bao_gia_idempotency.sql` thêm key chống gửi trùng cho báo giá, unique partial index và không thay dữ liệu cũ.
- Đợt chỉnh sửa danh mục/sản phẩm không cần migration. `danh_muc.thuoc_tinh` được giữ nguyên trong D1 nhưng API/form không còn sử dụng. Điều chỉnh tồn kho thủ công dùng `san_pham.ton_kho`, `ton_kho_lo` và `lich_su_ton` trong cùng batch; sản phẩm theo cá thể không được tạo/xóa sê-ri giả.

### ERD mức domain

```mermaid
erDiagram
  TAI_KHOAN ||--o{ PHIEN_DANG_NHAP : mo
  DANH_MUC ||--o{ SAN_PHAM : phan_loai
  SAN_PHAM ||--o{ LINH_KIEN : gom
  SAN_PHAM ||--o{ TON_KHO_LO : ton
  SAN_PHAM ||--o{ HINH_ANH : co
  KHACH_HANG ||--o{ DON_HANG : mua
  PHIEU_NHAP ||--o{ CHI_TIET_PHIEU_NHAP : gom
  CHI_TIET_PHIEU_NHAP ||--o{ TON_KHO_LO : tao_lo
  DON_HANG ||--o{ CHI_TIET_DON_HANG : gom
  CHI_TIET_DON_HANG ||--o{ CHI_TIET_DOI_TRA : co_the_tra
  DON_HANG ||--o{ BAO_HANH : phat_sinh
  BAO_GIA ||--o{ CHI_TIET_BAO_GIA : gom
```

Sơ đồ thể hiện quan hệ khái niệm, không thay thế DDL hiện hành; nullable FK/snapshot sau xóa có thể làm quan hệ khác với mô hình đơn giản ở trên.

## Migration và transaction

- Mỗi thay đổi schema là migration SQL mới, đặt tên duy nhất và không chỉnh sửa file đã apply.
- Trước migration: đọc DDL/index/trigger/FK thực tế; kiểm tra dữ liệu cũ; kiểm thử trên database rỗng và bản sao dữ liệu đại diện.
- Migration phải giữ ID/giá trị/lịch sử, có backfill xác định, ràng buộc cuối và kiểm tra `PRAGMA foreign_key_check`/integrity tương ứng.
- Khi rebuild bảng SQLite có nhiều quan hệ, xác định chính xác thứ tự tạo/bỏ trigger/index và deferred FK; test cả bảng rỗng lẫn fixture có giao dịch.
- D1 `batch` dùng cho nhóm statement cần atomicity; test rollback khi statement giữa batch lỗi. Xác thực hiện trạng và tránh race ngay trong luồng ghi, không chỉ đọc tồn rồi ghi riêng.
- Không dựa vào mã dự kiến hoặc trạng thái FE làm cơ chế khóa. Cấp mã chính thức trong transaction qua bộ đếm.
- Không dùng seed/test data Production. Preview phải dùng D1/R2 riêng.

## Toàn vẹn lịch sử

- Không xóa cứng chứng từ nhập/bán đã hoàn thành để sửa sai; tạo sự kiện điều chỉnh/đổi trả theo nghiệp vụ.
- Điều chỉnh tồn thủ công không thay doanh thu/lợi nhuận; ghi delta và tồn sau, cập nhật lô/cá thể tương ứng, kiểm tra `ton_kho` và tổng `ton_kho_lo` trước ghi.
- Nếu xóa sản phẩm, giữ snapshot và nullable references theo migration hiện hành; không tái cấp mã; đưa lô/cá thể không còn bán được về trạng thái phù hợp; giữ lịch sử gốc.
- Trả hàng chỉ thay đổi tồn khi đủ điều kiện; D1 ràng buộc và Backend cần nhất quán.
- D1 và R2 không cùng một transaction. Ghi queue bền vững rồi retry cleanup; không xóa R2 object còn được record khác tham chiếu.
- Kiểm tra tổng hợp sau transaction: lượng tồn, tồn lô, cá thể khả dụng, doanh thu, giá vốn, bảo hành và snapshot.

## Backup, restore và vận hành

1. Xác nhận đúng tài khoản, database ID/tên, môi trường và thời điểm.
2. Export vào vùng ngoài repository; không đưa dump có PII vào Git/artifact công khai.
3. Xác minh file backup tồn tại, dung lượng hợp lý và định dạng; thử import/restore trên SQLite cô lập.
4. Ghi lại migration ledger, `integrity_check`, `foreign_key_check`, bảng/row counts đã làm ẩn danh.
5. Chỉ apply Production sau khi có approval và backup kiểm tra được.
6. Nếu export mặc định không hỗ trợ database có FTS virtual table, Wrangler có thể báo lỗi. Đã từng cần thử `--compatibility sqlite3_cli_only`; định dạng này hữu ích cho SQLite CLI nhưng không tương thích nhập trực tiếp lại vào D1. Chọn quy trình backup/restore theo mục tiêu và diễn tập trước.
7. Không ghi đè backup cũ; đặt tên phiên bản/thời gian và xác định thời hạn lưu giữ.

Lệnh minh họa **chỉ để tham khảo, phải xác nhận target trước khi chạy**:

```powershell
Set-Location .\HVDComputer\backend
$backup = Join-Path $env:USERPROFILE ("hvdcomputer-db-{0}.sql" -f (Get-Date -Format "yyyyMMdd-HHmmss"))
npx wrangler d1 export hvdcomputer-db --remote --output $backup
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $backup)) {
  throw "Backup thất bại; không chạy migration."
}
```

Lệnh `npm run db:migrate` hiện trỏ `--remote`; không chạy theo thói quen. Xác nhận cấu hình Wrangler và database Production trước khi dùng.

## Đổi trả, bảo hành và khách hàng

Trước 0018, lưu bản sao SQLite ngoài Git, bảo toàn schema, sequence và dữ liệu, dựng lại FTS5, kiểm tra số dòng, integrity_check, foreign_key_check và thử migration trên bản sao. So sánh tổng tồn, đơn, doanh thu, bảo hành trước/sau. Nếu lỗi sau phát hành, tạm dừng ghi, đối soát giao dịch mới trước khi khôi phục checkpoint D1 cùng phiên bản Worker/Pages cũ. Không khôi phục chỉ mục cũ khi có cá thể đã bán lại.
