PRAGMA defer_foreign_keys=ON;

ALTER TABLE tai_khoan
ADD COLUMN vai_tro TEXT NOT NULL DEFAULT 'nhan_vien'
CHECK(vai_tro IN ('quan_tri','nhan_vien'));

UPDATE tai_khoan SET vai_tro='quan_tri';

CREATE TABLE anh_r2_can_don (
  object_key TEXT PRIMARY KEY,
  so_lan_thu INTEGER NOT NULL DEFAULT 0,
  loi_cuoi TEXT,
  ngay_cap_nhat TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE chi_tiet_phieu_nhap_moi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phieu_nhap_id INTEGER NOT NULL,
  san_pham_id INTEGER,
  linh_kien_id INTEGER,
  so_luong INTEGER NOT NULL CHECK(so_luong > 0),
  don_gia INTEGER NOT NULL CHECK(don_gia >= 0),
  thanh_tien INTEGER NOT NULL CHECK(thanh_tien >= 0),
  bao_hanh_thang INTEGER NOT NULL DEFAULT 0,
  khoa_dong TEXT,
  san_pham_ma_snapshot TEXT,
  san_pham_ten_snapshot TEXT,
  san_pham_danh_muc_snapshot TEXT,
  san_pham_tinh_trang_snapshot TEXT,
  FOREIGN KEY (phieu_nhap_id) REFERENCES phieu_nhap(id),
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id)
);

INSERT INTO chi_tiet_phieu_nhap_moi(
  id,phieu_nhap_id,san_pham_id,linh_kien_id,so_luong,don_gia,thanh_tien,
  bao_hanh_thang,khoa_dong,san_pham_ma_snapshot,san_pham_ten_snapshot,
  san_pham_danh_muc_snapshot,san_pham_tinh_trang_snapshot
)
SELECT c.id,c.phieu_nhap_id,c.san_pham_id,c.linh_kien_id,c.so_luong,c.don_gia,c.thanh_tien,
  c.bao_hanh_thang,c.khoa_dong,s.ma,s.ten,d.ten,s.tinh_trang
FROM chi_tiet_phieu_nhap c
LEFT JOIN san_pham s ON s.id=c.san_pham_id
LEFT JOIN danh_muc d ON d.id=s.danh_muc_id;

DROP TABLE chi_tiet_phieu_nhap;
ALTER TABLE chi_tiet_phieu_nhap_moi RENAME TO chi_tiet_phieu_nhap;

CREATE TABLE linh_kien_moi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  san_pham_id INTEGER,
  ma_ca_the TEXT NOT NULL UNIQUE,
  so_seri TEXT,
  ngoai_hinh TEXT,
  gia_von INTEGER NOT NULL CHECK(gia_von >= 0),
  trang_thai TEXT NOT NULL DEFAULT 'san_sang',
  bao_hanh_thang INTEGER NOT NULL DEFAULT 0,
  san_pham_ma_snapshot TEXT,
  san_pham_ten_snapshot TEXT,
  san_pham_danh_muc_snapshot TEXT,
  san_pham_tinh_trang_snapshot TEXT,
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id)
);

INSERT INTO linh_kien_moi(
  id,san_pham_id,ma_ca_the,so_seri,ngoai_hinh,gia_von,trang_thai,bao_hanh_thang,
  san_pham_ma_snapshot,san_pham_ten_snapshot,san_pham_danh_muc_snapshot,san_pham_tinh_trang_snapshot
)
SELECT l.id,l.san_pham_id,l.ma_ca_the,l.so_seri,l.ngoai_hinh,l.gia_von,l.trang_thai,l.bao_hanh_thang,
  s.ma,s.ten,d.ten,s.tinh_trang
FROM linh_kien l
LEFT JOIN san_pham s ON s.id=l.san_pham_id
LEFT JOIN danh_muc d ON d.id=s.danh_muc_id;

DROP TABLE linh_kien;
ALTER TABLE linh_kien_moi RENAME TO linh_kien;
CREATE UNIQUE INDEX idx_linh_kien_seri ON linh_kien(so_seri) WHERE so_seri IS NOT NULL;
CREATE TRIGGER chan_ban_lap_ca_the
BEFORE UPDATE OF trang_thai ON linh_kien
WHEN NEW.trang_thai='da_ban' AND OLD.trang_thai<>'san_sang'
BEGIN
  SELECT RAISE(ABORT,'LINH_KIEN_KHONG_SAN_SANG');
END;

CREATE TABLE ton_kho_lo_moi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  san_pham_id INTEGER,
  phieu_nhap_id INTEGER,
  chi_tiet_phieu_nhap_id INTEGER,
  so_luong_nhap INTEGER NOT NULL CHECK(so_luong_nhap > 0),
  so_luong_con_lai INTEGER NOT NULL CHECK(so_luong_con_lai >= 0),
  gia_von INTEGER NOT NULL CHECK(gia_von >= 0),
  bao_hanh_thang INTEGER NOT NULL DEFAULT 0 CHECK(bao_hanh_thang >= 0),
  tinh_trang TEXT NOT NULL CHECK(tinh_trang IN ('moi','cu')),
  ngay_nhap TEXT NOT NULL,
  san_pham_ma_snapshot TEXT,
  san_pham_ten_snapshot TEXT,
  san_pham_danh_muc_snapshot TEXT,
  san_pham_tinh_trang_snapshot TEXT,
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id),
  FOREIGN KEY (phieu_nhap_id) REFERENCES phieu_nhap(id),
  FOREIGN KEY (chi_tiet_phieu_nhap_id) REFERENCES chi_tiet_phieu_nhap(id)
);

INSERT INTO ton_kho_lo_moi(
  id,san_pham_id,phieu_nhap_id,chi_tiet_phieu_nhap_id,so_luong_nhap,so_luong_con_lai,
  gia_von,bao_hanh_thang,tinh_trang,ngay_nhap,san_pham_ma_snapshot,san_pham_ten_snapshot,
  san_pham_danh_muc_snapshot,san_pham_tinh_trang_snapshot
)
SELECT l.id,l.san_pham_id,l.phieu_nhap_id,l.chi_tiet_phieu_nhap_id,l.so_luong_nhap,l.so_luong_con_lai,
  l.gia_von,l.bao_hanh_thang,l.tinh_trang,l.ngay_nhap,s.ma,s.ten,d.ten,s.tinh_trang
FROM ton_kho_lo l
LEFT JOIN san_pham s ON s.id=l.san_pham_id
LEFT JOIN danh_muc d ON d.id=s.danh_muc_id;

DROP TRIGGER chan_ban_vuot_ton_lo;
DROP TABLE ton_kho_lo;
ALTER TABLE ton_kho_lo_moi RENAME TO ton_kho_lo;
CREATE INDEX idx_ton_kho_lo_san_pham ON ton_kho_lo(san_pham_id,ngay_nhap,id);
CREATE INDEX idx_ton_kho_lo_phieu_nhap ON ton_kho_lo(phieu_nhap_id);
CREATE TRIGGER chan_ton_kho_lo_am
BEFORE UPDATE OF so_luong_con_lai ON ton_kho_lo
WHEN NEW.so_luong_con_lai<0
BEGIN
  SELECT RAISE(ABORT,'TON_LO_AM');
END;

CREATE TABLE chi_tiet_don_hang_moi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  don_hang_id INTEGER NOT NULL,
  san_pham_id INTEGER,
  linh_kien_id INTEGER,
  so_luong INTEGER NOT NULL CHECK(so_luong > 0),
  gia_von_luc_ban INTEGER NOT NULL CHECK(gia_von_luc_ban >= 0),
  gia_ban_luc_ban INTEGER NOT NULL CHECK(gia_ban_luc_ban >= 0),
  giam_gia INTEGER NOT NULL DEFAULT 0,
  thanh_tien INTEGER NOT NULL,
  bao_hanh_thang INTEGER NOT NULL DEFAULT 0,
  lo_san_pham_id INTEGER,
  so_seri_luc_ban TEXT,
  da_chup_snapshot_so_seri INTEGER NOT NULL DEFAULT 0 CHECK(da_chup_snapshot_so_seri IN (0,1)),
  san_pham_ma_snapshot TEXT,
  san_pham_ten_snapshot TEXT,
  san_pham_danh_muc_snapshot TEXT,
  san_pham_tinh_trang_snapshot TEXT,
  FOREIGN KEY (don_hang_id) REFERENCES don_hang(id),
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id),
  FOREIGN KEY (linh_kien_id) REFERENCES linh_kien(id),
  FOREIGN KEY (lo_san_pham_id) REFERENCES ton_kho_lo(id)
);

INSERT INTO chi_tiet_don_hang_moi(
  id,don_hang_id,san_pham_id,linh_kien_id,so_luong,gia_von_luc_ban,gia_ban_luc_ban,
  giam_gia,thanh_tien,bao_hanh_thang,lo_san_pham_id,so_seri_luc_ban,da_chup_snapshot_so_seri,
  san_pham_ma_snapshot,san_pham_ten_snapshot,san_pham_danh_muc_snapshot,san_pham_tinh_trang_snapshot
)
SELECT c.id,c.don_hang_id,c.san_pham_id,c.linh_kien_id,c.so_luong,c.gia_von_luc_ban,c.gia_ban_luc_ban,
  c.giam_gia,c.thanh_tien,c.bao_hanh_thang,c.lo_san_pham_id,c.so_seri_luc_ban,c.da_chup_snapshot_so_seri,
  s.ma,s.ten,d.ten,s.tinh_trang
FROM chi_tiet_don_hang c
LEFT JOIN san_pham s ON s.id=c.san_pham_id
LEFT JOIN danh_muc d ON d.id=s.danh_muc_id;

DROP TRIGGER chan_doi_tra_qua_so_luong;
DROP TABLE chi_tiet_don_hang;
ALTER TABLE chi_tiet_don_hang_moi RENAME TO chi_tiet_don_hang;
CREATE UNIQUE INDEX idx_chi_tiet_ban_linh_kien ON chi_tiet_don_hang(linh_kien_id)
WHERE linh_kien_id IS NOT NULL;
CREATE INDEX idx_chi_tiet_don_hang_linh_kien ON chi_tiet_don_hang(linh_kien_id);
CREATE INDEX idx_chi_tiet_don_hang_san_pham ON chi_tiet_don_hang(san_pham_id);

CREATE TRIGGER chan_doi_tra_qua_so_luong
BEFORE INSERT ON chi_tiet_doi_tra
WHEN
  COALESCE((SELECT SUM(so_luong) FROM chi_tiet_doi_tra WHERE chi_tiet_don_hang_id=NEW.chi_tiet_don_hang_id),0)+NEW.so_luong
    > (SELECT so_luong FROM chi_tiet_don_hang WHERE id=NEW.chi_tiet_don_hang_id)
  OR COALESCE((SELECT SUM(so_tien_hoan) FROM chi_tiet_doi_tra WHERE chi_tiet_don_hang_id=NEW.chi_tiet_don_hang_id),0)+NEW.so_tien_hoan
    > (SELECT thanh_tien FROM chi_tiet_don_hang WHERE id=NEW.chi_tiet_don_hang_id)
BEGIN
  SELECT RAISE(ABORT,'DOI_TRA_VUOT_GIOI_HAN');
END;

CREATE TABLE lich_su_ton_moi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  san_pham_id INTEGER,
  linh_kien_id INTEGER,
  loai TEXT NOT NULL,
  so_luong INTEGER NOT NULL,
  ton_sau INTEGER NOT NULL,
  ma_chung_tu TEXT,
  ghi_chu TEXT,
  ngay TEXT NOT NULL DEFAULT (datetime('now')),
  san_pham_ma_snapshot TEXT,
  san_pham_ten_snapshot TEXT,
  san_pham_danh_muc_snapshot TEXT,
  san_pham_tinh_trang_snapshot TEXT,
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id)
);

INSERT INTO lich_su_ton_moi(
  id,san_pham_id,linh_kien_id,loai,so_luong,ton_sau,ma_chung_tu,ghi_chu,ngay,
  san_pham_ma_snapshot,san_pham_ten_snapshot,san_pham_danh_muc_snapshot,san_pham_tinh_trang_snapshot
)
SELECT h.id,h.san_pham_id,h.linh_kien_id,h.loai,h.so_luong,h.ton_sau,h.ma_chung_tu,h.ghi_chu,h.ngay,
  s.ma,s.ten,d.ten,s.tinh_trang
FROM lich_su_ton h
LEFT JOIN san_pham s ON s.id=h.san_pham_id
LEFT JOIN danh_muc d ON d.id=s.danh_muc_id;

DROP TABLE lich_su_ton;
ALTER TABLE lich_su_ton_moi RENAME TO lich_su_ton;
CREATE INDEX idx_lich_su_ton_san_pham ON lich_su_ton(san_pham_id,id);

ALTER TABLE bao_hanh ADD COLUMN san_pham_ma_snapshot TEXT;
ALTER TABLE bao_hanh ADD COLUMN san_pham_ten_snapshot TEXT;
ALTER TABLE bao_hanh ADD COLUMN san_pham_danh_muc_snapshot TEXT;
ALTER TABLE bao_hanh ADD COLUMN san_pham_tinh_trang_snapshot TEXT;

UPDATE bao_hanh
SET san_pham_ma_snapshot=(SELECT ma FROM san_pham WHERE id=bao_hanh.san_pham_id),
    san_pham_ten_snapshot=(SELECT ten FROM san_pham WHERE id=bao_hanh.san_pham_id),
    san_pham_danh_muc_snapshot=(SELECT d.ten FROM san_pham s LEFT JOIN danh_muc d ON d.id=s.danh_muc_id WHERE s.id=bao_hanh.san_pham_id),
    san_pham_tinh_trang_snapshot=(SELECT tinh_trang FROM san_pham WHERE id=bao_hanh.san_pham_id)
WHERE san_pham_id IS NOT NULL;

CREATE INDEX idx_chi_tiet_phieu_nhap_san_pham ON chi_tiet_phieu_nhap(san_pham_id);
CREATE UNIQUE INDEX idx_chi_tiet_phieu_nhap_khoa_dong ON chi_tiet_phieu_nhap(khoa_dong)
WHERE khoa_dong IS NOT NULL;
CREATE INDEX idx_ton_kho_lo_chi_tiet_nhap ON ton_kho_lo(chi_tiet_phieu_nhap_id);

CREATE TRIGGER chan_ban_vuot_ton_lo
BEFORE INSERT ON chi_tiet_don_hang
WHEN NEW.lo_san_pham_id IS NOT NULL
  AND COALESCE((SELECT so_luong_con_lai FROM ton_kho_lo WHERE id=NEW.lo_san_pham_id),0)<NEW.so_luong
BEGIN
  SELECT RAISE(ABORT,'TON_LO_KHONG_DU');
END;

PRAGMA defer_foreign_keys=OFF;
