ALTER TABLE phieu_nhap ADD COLUMN khoa_yeu_cau TEXT;
ALTER TABLE don_hang ADD COLUMN khoa_yeu_cau TEXT;
CREATE UNIQUE INDEX idx_phieu_nhap_khoa_yeu_cau ON phieu_nhap(khoa_yeu_cau) WHERE khoa_yeu_cau IS NOT NULL;
CREATE UNIQUE INDEX idx_don_hang_khoa_yeu_cau ON don_hang(khoa_yeu_cau) WHERE khoa_yeu_cau IS NOT NULL;

ALTER TABLE doi_tra ADD COLUMN trang_thai TEXT NOT NULL DEFAULT 'hoan_thanh';
ALTER TABLE doi_tra ADD COLUMN khoa_yeu_cau TEXT;
CREATE UNIQUE INDEX idx_doi_tra_khoa_yeu_cau ON doi_tra(khoa_yeu_cau) WHERE khoa_yeu_cau IS NOT NULL;

CREATE TABLE chi_tiet_doi_tra (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doi_tra_id INTEGER NOT NULL,
  chi_tiet_don_hang_id INTEGER NOT NULL,
  so_luong INTEGER NOT NULL CHECK(so_luong > 0),
  so_tien_hoan INTEGER NOT NULL CHECK(so_tien_hoan >= 0),
  dua_vao_ton INTEGER NOT NULL DEFAULT 0 CHECK(dua_vao_ton IN (0,1)),
  FOREIGN KEY (doi_tra_id) REFERENCES doi_tra(id),
  FOREIGN KEY (chi_tiet_don_hang_id) REFERENCES chi_tiet_don_hang(id)
);

CREATE TABLE gioi_han_dang_nhap (
  dia_chi_ip TEXT PRIMARY KEY,
  so_lan_sai INTEGER NOT NULL DEFAULT 0,
  khoa_den TEXT,
  ngay_cap_nhat TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX idx_chi_tiet_ban_linh_kien ON chi_tiet_don_hang(linh_kien_id)
WHERE linh_kien_id IS NOT NULL;
CREATE INDEX idx_khach_hang_dien_thoai ON khach_hang(dien_thoai_chuan);
CREATE INDEX idx_bao_hanh_seri ON bao_hanh(linh_kien_id);

CREATE TRIGGER chan_ton_kho_am
BEFORE UPDATE OF ton_kho ON san_pham
WHEN NEW.ton_kho < 0
BEGIN
  SELECT RAISE(ABORT, 'TON_KHO_AM');
END;

CREATE TRIGGER chan_ban_lap_ca_the
BEFORE UPDATE OF trang_thai ON linh_kien
WHEN NEW.trang_thai = 'da_ban' AND OLD.trang_thai <> 'san_sang'
BEGIN
  SELECT RAISE(ABORT, 'LINH_KIEN_KHONG_SAN_SANG');
END;
