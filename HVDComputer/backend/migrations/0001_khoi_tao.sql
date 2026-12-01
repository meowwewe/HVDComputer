PRAGMA foreign_keys=ON;

CREATE TABLE tai_khoan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ho_ten TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  mat_khau_bam TEXT NOT NULL,
  muoi TEXT NOT NULL,
  trang_thai TEXT NOT NULL DEFAULT 'hoat_dong',
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  ngay_cap_nhat TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE phien_dang_nhap (
  id TEXT PRIMARY KEY,
  tai_khoan_id INTEGER NOT NULL,
  het_han TEXT NOT NULL,
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tai_khoan_id) REFERENCES tai_khoan(id)
);

CREATE TABLE danh_muc (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ten TEXT NOT NULL UNIQUE,
  thu_tu INTEGER NOT NULL DEFAULT 0,
  trang_thai TEXT NOT NULL DEFAULT 'dang_su_dung',
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  ngay_cap_nhat TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE san_pham (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma TEXT NOT NULL UNIQUE,
  ten TEXT NOT NULL,
  danh_muc_id INTEGER,
  thuong_hieu TEXT,
  tinh_trang TEXT NOT NULL CHECK(tinh_trang IN ('moi','cu')),
  ton_kho INTEGER NOT NULL DEFAULT 0 CHECK(ton_kho >= 0),
  ton_toi_thieu INTEGER NOT NULL DEFAULT 0 CHECK(ton_toi_thieu >= 0),
  gia_nhap INTEGER NOT NULL DEFAULT 0 CHECK(gia_nhap >= 0),
  gia_ban INTEGER NOT NULL DEFAULT 0 CHECK(gia_ban >= 0),
  bao_hanh_thang INTEGER NOT NULL DEFAULT 0,
  thong_so TEXT,
  ngoai_hinh TEXT,
  ghi_chu TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'dang_ban',
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  ngay_cap_nhat TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (danh_muc_id) REFERENCES danh_muc(id)
);

CREATE TABLE linh_kien (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  san_pham_id INTEGER NOT NULL,
  ma_ca_the TEXT NOT NULL UNIQUE,
  so_seri TEXT,
  ngoai_hinh TEXT,
  gia_von INTEGER NOT NULL CHECK(gia_von >= 0),
  trang_thai TEXT NOT NULL DEFAULT 'san_sang',
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id)
);
CREATE UNIQUE INDEX idx_linh_kien_seri ON linh_kien(so_seri) WHERE so_seri IS NOT NULL;

CREATE TABLE hinh_anh (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  san_pham_id INTEGER,
  object_key TEXT NOT NULL,
  loai TEXT NOT NULL,
  noi_luu TEXT,
  kich_thuoc INTEGER,
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id)
);

CREATE TABLE khach_hang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma TEXT NOT NULL UNIQUE,
  ho_ten TEXT NOT NULL,
  dien_thoai TEXT NOT NULL,
  dien_thoai_chuan TEXT NOT NULL UNIQUE,
  dia_chi TEXT,
  zalo TEXT,
  ghi_chu TEXT,
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  ngay_cap_nhat TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE phieu_nhap (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma TEXT NOT NULL UNIQUE,
  ngay TEXT NOT NULL,
  loai TEXT NOT NULL CHECK(loai IN ('moi','cu')),
  nguon_nhap TEXT,
  nguoi_ban TEXT,
  dien_thoai TEXT,
  chi_phi_phat_sinh INTEGER NOT NULL DEFAULT 0,
  tong_tien INTEGER NOT NULL DEFAULT 0,
  thanh_toan TEXT NOT NULL DEFAULT 'tien_mat',
  ghi_chu TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'hoan_thanh',
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE chi_tiet_phieu_nhap (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phieu_nhap_id INTEGER NOT NULL,
  san_pham_id INTEGER NOT NULL,
  linh_kien_id INTEGER,
  so_luong INTEGER NOT NULL CHECK(so_luong > 0),
  don_gia INTEGER NOT NULL CHECK(don_gia >= 0),
  thanh_tien INTEGER NOT NULL CHECK(thanh_tien >= 0),
  FOREIGN KEY (phieu_nhap_id) REFERENCES phieu_nhap(id),
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id)
);

CREATE TABLE don_hang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma TEXT NOT NULL UNIQUE,
  ngay TEXT NOT NULL,
  khach_hang_id INTEGER,
  giam_gia INTEGER NOT NULL DEFAULT 0 CHECK(giam_gia >= 0),
  tong_thanh_toan INTEGER NOT NULL DEFAULT 0,
  tong_von INTEGER NOT NULL DEFAULT 0,
  loi_nhuan_gop INTEGER NOT NULL DEFAULT 0,
  phuong_thuc TEXT NOT NULL DEFAULT 'tien_mat',
  ghi_chu TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'hoan_thanh',
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (khach_hang_id) REFERENCES khach_hang(id)
);

CREATE TABLE chi_tiet_don_hang (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  don_hang_id INTEGER NOT NULL,
  san_pham_id INTEGER NOT NULL,
  linh_kien_id INTEGER,
  so_luong INTEGER NOT NULL CHECK(so_luong > 0),
  gia_von_luc_ban INTEGER NOT NULL CHECK(gia_von_luc_ban >= 0),
  gia_ban_luc_ban INTEGER NOT NULL CHECK(gia_ban_luc_ban >= 0),
  giam_gia INTEGER NOT NULL DEFAULT 0,
  thanh_tien INTEGER NOT NULL,
  bao_hanh_thang INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (don_hang_id) REFERENCES don_hang(id),
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id),
  FOREIGN KEY (linh_kien_id) REFERENCES linh_kien(id)
);

CREATE TABLE bao_gia (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma TEXT NOT NULL UNIQUE,
  ngay TEXT NOT NULL,
  khach_hang_id INTEGER,
  ten_khach TEXT,
  dien_thoai TEXT,
  phi_lap_rap INTEGER NOT NULL DEFAULT 0,
  phi_van_chuyen INTEGER NOT NULL DEFAULT 0,
  giam_gia INTEGER NOT NULL DEFAULT 0,
  tong_tien INTEGER NOT NULL DEFAULT 0,
  tong_von INTEGER NOT NULL DEFAULT 0,
  ghi_chu TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'luu',
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (khach_hang_id) REFERENCES khach_hang(id)
);

CREATE TABLE chi_tiet_bao_gia (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bao_gia_id INTEGER NOT NULL,
  san_pham_id INTEGER,
  ten_hang TEXT NOT NULL,
  so_luong INTEGER NOT NULL CHECK(so_luong > 0),
  gia_von INTEGER NOT NULL DEFAULT 0,
  gia_ban INTEGER NOT NULL DEFAULT 0,
  bao_hanh_thang INTEGER NOT NULL DEFAULT 0,
  danh_muc TEXT,
  ngoai_hinh TEXT,
  thong_so TEXT,
  FOREIGN KEY (bao_gia_id) REFERENCES bao_gia(id)
);

CREATE TABLE bao_hanh (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ma TEXT NOT NULL UNIQUE,
  don_hang_id INTEGER,
  san_pham_id INTEGER,
  linh_kien_id INTEGER,
  khach_hang_id INTEGER,
  ngay_bat_dau TEXT NOT NULL,
  ngay_het_han TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'Cho tiep nhan',
  loi TEXT,
  ket_qua TEXT,
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  ngay_cap_nhat TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE lich_su_bao_hanh (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bao_hanh_id INTEGER NOT NULL,
  trang_thai TEXT NOT NULL,
  ghi_chu TEXT,
  ngay TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (bao_hanh_id) REFERENCES bao_hanh(id)
);

CREATE TABLE lich_su_ton (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  san_pham_id INTEGER NOT NULL,
  linh_kien_id INTEGER,
  loai TEXT NOT NULL,
  so_luong INTEGER NOT NULL,
  ton_sau INTEGER NOT NULL,
  ma_chung_tu TEXT,
  ghi_chu TEXT,
  ngay TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id)
);

CREATE TABLE doi_tra (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  don_hang_id INTEGER NOT NULL,
  loai TEXT NOT NULL,
  ly_do TEXT,
  so_tien INTEGER NOT NULL DEFAULT 0,
  ngay TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (don_hang_id) REFERENCES don_hang(id)
);

CREATE TABLE cai_dat (
  khoa TEXT PRIMARY KEY,
  gia_tri TEXT NOT NULL,
  ngay_cap_nhat TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO danh_muc (ten,thu_tu) VALUES
 ('CPU',1),('Mainboard',2),('VGA',3),('RAM',4),('SSD',5),('HDD',6),
 ('PSU',7),('Case',8),('Tản nhiệt',9),('Màn hình',10),('Bàn phím',11),
 ('Chuột',12),('Phụ kiện khác',13);

CREATE INDEX idx_san_pham_ma ON san_pham(ma);
CREATE INDEX idx_san_pham_ten ON san_pham(ten);
CREATE INDEX idx_don_hang_ngay ON don_hang(ngay);
CREATE INDEX idx_phieu_nhap_ngay ON phieu_nhap(ngay);
CREATE INDEX idx_bao_hanh_ma ON bao_hanh(ma);
