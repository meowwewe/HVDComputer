ALTER TABLE chi_tiet_bao_gia
ADD COLUMN nguon_ton TEXT CHECK(nguon_ton IS NULL OR nguon_ton IN ('ton_kho','hang_dang_ve'));

ALTER TABLE chi_tiet_bao_gia
ADD COLUMN hang_dang_ve_id INTEGER REFERENCES hang_dang_ve(id);

ALTER TABLE chi_tiet_bao_gia
ADD COLUMN ngay_du_kien_luc_bao_gia TEXT;

ALTER TABLE chi_tiet_bao_gia
ADD COLUMN gia_ban_du_kien_luc_bao_gia INTEGER
CHECK(gia_ban_du_kien_luc_bao_gia IS NULL OR gia_ban_du_kien_luc_bao_gia >= 0);

ALTER TABLE chi_tiet_bao_gia
ADD COLUMN so_luong_dang_ve_luc_bao_gia INTEGER
CHECK(so_luong_dang_ve_luc_bao_gia IS NULL OR so_luong_dang_ve_luc_bao_gia >= 0);

CREATE INDEX idx_chi_tiet_bao_gia_hang_dang_ve
ON chi_tiet_bao_gia(hang_dang_ve_id,id);
