CREATE TABLE ton_kho_lo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  san_pham_id INTEGER NOT NULL,
  phieu_nhap_id INTEGER,
  chi_tiet_phieu_nhap_id INTEGER,
  so_luong_nhap INTEGER NOT NULL CHECK(so_luong_nhap > 0),
  so_luong_con_lai INTEGER NOT NULL CHECK(so_luong_con_lai >= 0),
  gia_von INTEGER NOT NULL CHECK(gia_von >= 0),
  bao_hanh_thang INTEGER NOT NULL DEFAULT 0 CHECK(bao_hanh_thang >= 0),
  tinh_trang TEXT NOT NULL CHECK(tinh_trang IN ('moi','cu')),
  ngay_nhap TEXT NOT NULL,
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id),
  FOREIGN KEY (phieu_nhap_id) REFERENCES phieu_nhap(id),
  FOREIGN KEY (chi_tiet_phieu_nhap_id) REFERENCES chi_tiet_phieu_nhap(id)
);

ALTER TABLE chi_tiet_phieu_nhap ADD COLUMN bao_hanh_thang INTEGER NOT NULL DEFAULT 0;
ALTER TABLE chi_tiet_phieu_nhap ADD COLUMN khoa_dong TEXT;
ALTER TABLE linh_kien ADD COLUMN bao_hanh_thang INTEGER NOT NULL DEFAULT 0;
ALTER TABLE chi_tiet_don_hang ADD COLUMN lo_san_pham_id INTEGER REFERENCES ton_kho_lo(id);
ALTER TABLE don_hang ADD COLUMN ten_khach TEXT;
ALTER TABLE don_hang ADD COLUMN dien_thoai TEXT;

UPDATE chi_tiet_phieu_nhap
SET bao_hanh_thang=COALESCE((SELECT bao_hanh_thang FROM san_pham WHERE san_pham.id=chi_tiet_phieu_nhap.san_pham_id),0);

UPDATE linh_kien
SET bao_hanh_thang=COALESCE((SELECT bao_hanh_thang FROM san_pham WHERE san_pham.id=linh_kien.san_pham_id),0);

INSERT INTO ton_kho_lo(san_pham_id,so_luong_nhap,so_luong_con_lai,gia_von,bao_hanh_thang,tinh_trang,ngay_nhap)
SELECT s.id,s.ton_kho-COALESCE(l.so_luong,0),s.ton_kho-COALESCE(l.so_luong,0),
       s.gia_nhap,s.bao_hanh_thang,s.tinh_trang,substr(s.ngay_tao,1,10)
FROM san_pham s
LEFT JOIN (
  SELECT san_pham_id,COUNT(*) AS so_luong
  FROM linh_kien
  WHERE trang_thai='san_sang'
  GROUP BY san_pham_id
) l ON l.san_pham_id=s.id
WHERE s.ton_kho>COALESCE(l.so_luong,0);

CREATE INDEX idx_ton_kho_lo_san_pham ON ton_kho_lo(san_pham_id,ngay_nhap,id);
CREATE INDEX idx_ton_kho_lo_phieu_nhap ON ton_kho_lo(phieu_nhap_id);
CREATE UNIQUE INDEX idx_chi_tiet_phieu_nhap_khoa_dong ON chi_tiet_phieu_nhap(khoa_dong) WHERE khoa_dong IS NOT NULL;

CREATE TRIGGER chan_ton_kho_lo_am
BEFORE UPDATE OF so_luong_con_lai ON ton_kho_lo
WHEN NEW.so_luong_con_lai < 0
BEGIN
  SELECT RAISE(ABORT, 'TON_LO_AM');
END;

CREATE TRIGGER chan_ban_vuot_ton_lo
BEFORE INSERT ON chi_tiet_don_hang
WHEN NEW.lo_san_pham_id IS NOT NULL
  AND COALESCE((SELECT so_luong_con_lai FROM ton_kho_lo WHERE id=NEW.lo_san_pham_id),0) < NEW.so_luong
BEGIN
  SELECT RAISE(ABORT, 'TON_LO_KHONG_DU');
END;

CREATE TABLE bo_dem_ma (
  khoa TEXT PRIMARY KEY,
  gia_tri INTEGER NOT NULL CHECK(gia_tri >= 0)
);

INSERT INTO bo_dem_ma(khoa,gia_tri)
SELECT 'san_pham',COALESCE(MAX(CASE WHEN ma GLOB 'SP[0-9]*' THEN CAST(substr(ma,3) AS INTEGER) END),0)
FROM san_pham;

INSERT INTO danh_muc(ten,thu_tu)
SELECT 'FAN',COALESCE((SELECT MAX(thu_tu) FROM danh_muc),0)+1
WHERE NOT EXISTS(SELECT 1 FROM danh_muc WHERE lower(trim(ten))='fan');
