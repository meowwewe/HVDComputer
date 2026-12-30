# Cơ sở dữ liệu

Database: `hvdcomputer-db`. Các migration nằm tại `HVDComputer/backend/migrations/`. Giữ nguyên đúng tên hai migration `0010_gioi_han_ma_san_pham.sql` và `0010_hard_delete_products.sql`: cả hai đã được áp dụng trên Production và Preview.

Bảng chính: tai_khoan, phien_dang_nhap, danh_muc, san_pham, linh_kien, ton_kho_lo, hang_dang_ve, bo_dem_ma, hinh_anh, khach_hang, phieu_nhap, chi_tiet_phieu_nhap, don_hang, chi_tiet_don_hang, bao_gia, chi_tiet_bao_gia, bao_hanh, lich_su_bao_hanh, lich_su_ton, lich_su_sua_so_seri, doi_tra, cai_dat, anh_r2_can_don.

Migration 0007 bổ sung bảo hành theo dòng nhập/cá thể, liên kết dòng bán với lô, snapshot tên/điện thoại khách trên đơn và bộ đếm cấp mã sản phẩm. Bảng `ton_kho_lo` theo dõi số lượng còn lại, giá vốn, bảo hành, tình trạng và phiếu nhập nguồn. Tồn không sê-ri hiện có được backfill thành lô mở đầu; tồn cá thể sẵn sàng được trừ khỏi số lượng lô để tránh đếm hai lần. Bảo hành lịch sử được khởi tạo từ thời hạn bảo hành sản phẩm hiện có. Migration không xóa dữ liệu giao dịch.

Migration 0008 thêm `phieu_nhap.loai_tong_hop` (`moi`, `cu`, `hon_hop`) và backfill từ tình trạng của từng lô/dòng nhập, dùng tình trạng sản phẩm cho dòng không gắn lô. Cột `phieu_nhap.loai` cũ cùng dữ liệu lịch sử được giữ nguyên để tương thích. Migration `0012_con_bhh_product_condition.sql` mở rộng enum này để phân biệt phiếu chỉ có Còn BHH.

Migration 0009 lưu snapshot sê-ri trên từng dòng bán để hóa đơn và tra cứu lịch sử không đổi khi thông tin cá thể được sửa; lưu thời hạn bảo hành tại thời điểm bán, thêm chỉ mục tra cứu và FTS5 tìm tên khách hàng không dấu. Migration backfill dữ liệu lịch sử và không thay đổi tồn kho.

Migration `0010_gioi_han_ma_san_pham.sql` đồng bộ `bo_dem_ma` lên ít nhất mã số `SP` lớn nhất còn trong `san_pham` và thêm trigger chặn bộ đếm sản phẩm vượt 99999. Mã dự kiến không được lưu giữ; cấp mã chính thức và ghi nhận phiếu nhập/tồn kho diễn ra nguyên tử trong D1 batch. Xóa sản phẩm không giảm bộ đếm nên mã cũ không được cấp lại.

Migration `0010_hard_delete_products.sql` bổ sung vai trò tài khoản và snapshot mã/tên/danh mục/tình trạng trên lịch sử nhập, bán, tồn, cá thể, lô và bảo hành. Các tham chiếu lịch sử tới `san_pham` được chuyển nullable để xóa cứng sản phẩm mà vẫn giữ nguyên dòng giao dịch, giá vốn, sê-ri, phiếu đổi trả và báo giá. Khi xóa, tồn lô được đưa về 0, cá thể sẵn sàng không còn bán được; bộ đếm mã không giảm. `anh_r2_can_don` lưu các object R2 cần thử xóa lại sau khi sản phẩm đã được xóa khỏi D1. Các bảng được dựng lại với `PRAGMA defer_foreign_keys` trong transaction, giữ ID, dữ liệu và các ràng buộc khóa ngoại; migration kết thúc bằng kiểm tra lại ràng buộc.

Migration `0011_xoa_thong_so_ky_thuat.sql` xóa cột `thong_so` khỏi `san_pham` và `chi_tiet_bao_gia` trên Preview và Production. Dữ liệu trong hai cột bị loại bỏ theo yêu cầu; API và giao diện mới không còn đọc hoặc ghi trường này. Giữ nguyên migration khởi tạo `0001`; migration `0011` đưa schema mới về cùng trạng thái không có hai cột.

Migration `0012_con_bhh_product_condition.sql` mở rộng CHECK của `san_pham.tinh_trang`, `phieu_nhap.loai_tong_hop` và `ton_kho_lo.tinh_trang` để chấp nhận `con_bhh` mà vẫn giữ `moi`/`cu`. Các bảng có ràng buộc được dựng lại với ID, giá trị, chỉ mục và trigger tương ứng được bảo toàn; `chi_tiet_bao_gia.tinh_trang` là cột snapshot nullable có CHECK riêng, chỉ backfill từ `ngoai_hinh` khi giá trị khớp chính xác `moi`, `con_bhh` hoặc `cu`. Không suy đoán lại tình trạng lịch sử null.

Migration `0013_sua_so_seri_audit.sql` thêm bảng `lich_su_sua_so_seri`, tham chiếu ID cá thể và tài khoản, lưu sê-ri cũ/mới cùng thời điểm; CHECK ngăn ghi nhật ký cho thay đổi không thực sự đổi giá trị.

Migration `0014_hang_dang_ve.sql` thêm bảng `hang_dang_ve`: sản phẩm, số lượng dự kiến/đã nhận, giá nhập/bán dự kiến, ngày dự kiến, trạng thái, ghi chú, khóa idempotency và thời gian. CHECK bảo đảm số nhận không vượt số dự kiến; index theo sản phẩm/trạng thái.

Migration `0015_hang_dang_ve_bao_gia.sql` thêm snapshot nguồn tồn và đợt hàng đang về vào `chi_tiet_bao_gia`; migration `0016_hang_dang_ve_nhap.sql` liên kết dòng phiếu nhập với đợt hàng đang về và số lượng nhận. Các migration này không đổi dữ liệu giao dịch cũ.

Migration `0017_bao_gia_idempotency.sql` thêm `bao_gia.khoa_yeu_cau` và unique partial index để chống tạo báo giá trùng theo key; dữ liệu báo giá cũ giữ nguyên, key null không bị chặn.

Đợt chỉnh sửa danh mục/sản phẩm không thêm migration. Cột `danh_muc.thuoc_tinh` hiện có được giữ nguyên; API và form mới không đọc/ghi trường này. Điều chỉnh tồn kho trực tiếp dùng `san_pham.ton_kho`, `ton_kho_lo` và `lich_su_ton` trong cùng D1 batch: tăng tồn tạo lô điều chỉnh với giá vốn hiện tại, giảm tồn trừ theo FIFO, và ghi `loai='dieu_chinh'` với delta cùng tồn sau. Sản phẩm quản lý theo cá thể chỉ được đồng bộ tồn với số lượng `linh_kien` thực tế.

Giá trị tình trạng sản phẩm hợp lệ là `moi`, `con_bhh`, `cu`; giao diện hiển thị lần lượt Hàng mới, Hàng lướt, Hàng cũ. Tình trạng được snapshot riêng trên dòng bán, bảo hành, lô/tồn và lịch sử liên quan; nhãn Hàng lướt không quy định thời hạn hoặc chính sách bảo hành. Snapshot lịch sử null vẫn là chưa xác định, không thay bằng tình trạng sản phẩm hiện tại.

Các ràng buộc chính: tồn kho và tồn lô không âm, giá không âm, số lượng dương, duy nhất mã sản phẩm/khách hàng/sê-ri, mã dòng nhập và mã cá thể, khóa ngoại đối với giao dịch. Nhập/bán và điều chỉnh tồn thủ công cập nhật sản phẩm, lô/cá thể, lịch sử và giao dịch trong D1 batch; không cập nhật tồn trực tiếp nếu không đồng thời điều chỉnh bản ghi tồn tương ứng.

Báo giá bị xóa có `bao_gia.trang_thai='da_xoa'`. Giữ nguyên khóa yêu cầu, chi tiết và liên kết đơn hàng. Danh sách, hồ sơ khách, đọc, sửa và chuyển đơn loại trạng thái này. Không cần migration.

## Đổi trả, bảo hành và khách hàng

0018_doi_tra_bao_hanh_khach_hang.sql cho phép điện thoại NULL, giữ UNIQUE số chuẩn. Giữ ID và liên kết cũ, mỗi đơn có tên thiếu SĐT chưa liên kết nhận một mã KH-DH riêng. Bảo hành liên kết dòng bán và dòng trả, chỉ backfill khi khớp duy nhất. Chỉ mục duy nhất theo cá thể áp dụng khi số lượng trả chưa đủ. Trigger kiểm tra phiên bản số lượng, đóng đúng số phiếu và ghi lịch sử. Với lô trả một phần, chọn phiếu chưa xử lý theo ID. Nếu không đủ phiếu phù hợp thì rollback. Dữ liệu cũ không tự cộng lại tồn hay hoàn tiền.
