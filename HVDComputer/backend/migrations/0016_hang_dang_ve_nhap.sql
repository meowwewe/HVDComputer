ALTER TABLE chi_tiet_phieu_nhap
ADD COLUMN hang_dang_ve_id INTEGER REFERENCES hang_dang_ve(id);

ALTER TABLE chi_tiet_phieu_nhap
ADD COLUMN so_luong_nhan_hang_dang_ve INTEGER
CHECK(so_luong_nhan_hang_dang_ve IS NULL OR so_luong_nhan_hang_dang_ve > 0);

CREATE INDEX idx_chi_tiet_phieu_nhap_hang_dang_ve
ON chi_tiet_phieu_nhap(hang_dang_ve_id,id);
