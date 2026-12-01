# Cơ sở dữ liệu

Database: `hvdcomputer-db`. Migration tại `backend/migrations/0001_khoi_tao.sql`.

Bảng chính: tai_khoan, phien_dang_nhap, danh_muc, san_pham, linh_kien, hinh_anh, khach_hang, phieu_nhap, chi_tiet_phieu_nhap, don_hang, chi_tiet_don_hang, bao_gia, chi_tiet_bao_gia, bao_hanh, lich_su_bao_hanh, lich_su_ton, doi_tra, cai_dat.

Các ràng buộc chính: tồn kho không âm, giá không âm, số lượng dương, duy nhất mã sản phẩm/khách hàng/seri, khóa ngoại đối với giao dịch.
