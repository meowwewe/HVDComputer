PRAGMA defer_foreign_keys=ON;

CREATE TABLE san_pham_moi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma TEXT NOT NULL UNIQUE,
  ten TEXT NOT NULL,
  danh_muc_id INTEGER,
  thuong_hieu TEXT,
  tinh_trang TEXT NOT NULL CHECK(tinh_trang IN ('moi','con_bhh','cu')),
  ton_kho INTEGER NOT NULL DEFAULT 0 CHECK(ton_kho >= 0),
  ton_toi_thieu INTEGER NOT NULL DEFAULT 0 CHECK(ton_toi_thieu >= 0),
  gia_nhap INTEGER NOT NULL DEFAULT 0 CHECK(gia_nhap >= 0),
  gia_ban INTEGER NOT NULL DEFAULT 0 CHECK(gia_ban >= 0),
  bao_hanh_thang INTEGER NOT NULL DEFAULT 0,
  ngoai_hinh TEXT,
  ghi_chu TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'dang_ban',
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  ngay_cap_nhat TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (danh_muc_id) REFERENCES danh_muc(id)
);

INSERT INTO san_pham_moi(
  id,ma,ten,danh_muc_id,thuong_hieu,tinh_trang,ton_kho,ton_toi_thieu,gia_nhap,
  gia_ban,bao_hanh_thang,ngoai_hinh,ghi_chu,trang_thai,ngay_tao,ngay_cap_nhat
)
SELECT id,ma,ten,danh_muc_id,thuong_hieu,tinh_trang,ton_kho,ton_toi_thieu,gia_nhap,
  gia_ban,bao_hanh_thang,ngoai_hinh,ghi_chu,trang_thai,ngay_tao,ngay_cap_nhat
FROM san_pham;

DROP TRIGGER chan_ton_kho_am;
DROP TABLE san_pham;
ALTER TABLE san_pham_moi RENAME TO san_pham;
CREATE INDEX idx_san_pham_ma ON san_pham(ma);
CREATE INDEX idx_san_pham_ten ON san_pham(ten);
CREATE TRIGGER chan_ton_kho_am
BEFORE UPDATE OF ton_kho ON san_pham
WHEN NEW.ton_kho < 0
BEGIN
  SELECT RAISE(ABORT, 'TON_KHO_AM');
END;

CREATE TABLE phieu_nhap_moi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma TEXT NOT NULL UNIQUE,
  ngay TEXT NOT NULL,
  loai TEXT NOT NULL CHECK(loai IN ('moi','con_bhh','cu','hon_hop')),
  nguon_nhap TEXT,
  nguoi_ban TEXT,
  dien_thoai TEXT,
  chi_phi_phat_sinh INTEGER NOT NULL DEFAULT 0,
  tong_tien INTEGER NOT NULL DEFAULT 0,
  thanh_toan TEXT NOT NULL DEFAULT 'tien_mat',
  ghi_chu TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'hoan_thanh',
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  khoa_yeu_cau TEXT,
  loai_tong_hop TEXT NOT NULL DEFAULT 'moi'
    CHECK(loai_tong_hop IN ('moi','con_bhh','cu','hon_hop'))
);

INSERT INTO phieu_nhap_moi(
  id,ma,ngay,loai,nguon_nhap,nguoi_ban,dien_thoai,chi_phi_phat_sinh,tong_tien,
  thanh_toan,ghi_chu,trang_thai,ngay_tao,khoa_yeu_cau,loai_tong_hop
)
SELECT id,ma,ngay,loai,nguon_nhap,nguoi_ban,dien_thoai,chi_phi_phat_sinh,tong_tien,
  thanh_toan,ghi_chu,trang_thai,ngay_tao,khoa_yeu_cau,loai_tong_hop
FROM phieu_nhap;

DROP TABLE phieu_nhap;
ALTER TABLE phieu_nhap_moi RENAME TO phieu_nhap;
CREATE INDEX idx_phieu_nhap_khoa_yeu_cau ON phieu_nhap(khoa_yeu_cau)
WHERE khoa_yeu_cau IS NOT NULL;
CREATE INDEX idx_phieu_nhap_ngay ON phieu_nhap(ngay);

CREATE TABLE ton_kho_lo_moi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  san_pham_id INTEGER,
  phieu_nhap_id INTEGER,
  chi_tiet_phieu_nhap_id INTEGER,
  so_luong_nhap INTEGER NOT NULL CHECK(so_luong_nhap > 0),
  so_luong_con_lai INTEGER NOT NULL CHECK(so_luong_con_lai >= 0),
  gia_von INTEGER NOT NULL CHECK(gia_von >= 0),
  bao_hanh_thang INTEGER NOT NULL DEFAULT 0 CHECK(bao_hanh_thang >= 0),
  tinh_trang TEXT NOT NULL CHECK(tinh_trang IN ('moi','con_bhh','cu')),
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
  id,san_pham_id,phieu_nhap_id,chi_tiet_phieu_nhap_id,so_luong_nhap,
  so_luong_con_lai,gia_von,bao_hanh_thang,tinh_trang,ngay_nhap,
  san_pham_ma_snapshot,san_pham_ten_snapshot,san_pham_danh_muc_snapshot,
  san_pham_tinh_trang_snapshot
)
SELECT id,san_pham_id,phieu_nhap_id,chi_tiet_phieu_nhap_id,so_luong_nhap,
  so_luong_con_lai,gia_von,bao_hanh_thang,tinh_trang,ngay_nhap,
  san_pham_ma_snapshot,san_pham_ten_snapshot,san_pham_danh_muc_snapshot,
  san_pham_tinh_trang_snapshot
FROM ton_kho_lo;

DROP TRIGGER chan_ban_vuot_ton_lo;
DROP TRIGGER chan_ton_kho_lo_am;
DROP TABLE ton_kho_lo;
ALTER TABLE ton_kho_lo_moi RENAME TO ton_kho_lo;
CREATE INDEX idx_ton_kho_lo_san_pham ON ton_kho_lo(san_pham_id,ngay_nhap,id);
CREATE INDEX idx_ton_kho_lo_phieu_nhap ON ton_kho_lo(phieu_nhap_id);
CREATE INDEX idx_ton_kho_lo_chi_tiet_nhap ON ton_kho_lo(chi_tiet_phieu_nhap_id);
CREATE TRIGGER chan_ton_kho_lo_am
BEFORE UPDATE OF so_luong_con_lai ON ton_kho_lo
WHEN NEW.so_luong_con_lai<0
BEGIN
  SELECT RAISE(ABORT,'TON_LO_AM');
END;
CREATE TRIGGER chan_ban_vuot_ton_lo
BEFORE INSERT ON chi_tiet_don_hang
WHEN NEW.lo_san_pham_id IS NOT NULL
  AND COALESCE((SELECT so_luong_con_lai FROM ton_kho_lo WHERE id=NEW.lo_san_pham_id),0)<NEW.so_luong
BEGIN
  SELECT RAISE(ABORT,'TON_LO_KHONG_DU');
END;

ALTER TABLE chi_tiet_bao_gia ADD COLUMN tinh_trang TEXT
  CHECK(tinh_trang IS NULL OR tinh_trang IN ('moi','con_bhh','cu'));
UPDATE chi_tiet_bao_gia
SET tinh_trang=ngoai_hinh
WHERE tinh_trang IS NULL AND ngoai_hinh IN ('moi','con_bhh','cu');

PRAGMA defer_foreign_keys=OFF;
