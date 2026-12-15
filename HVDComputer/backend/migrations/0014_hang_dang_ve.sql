CREATE TABLE hang_dang_ve (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  san_pham_id INTEGER NOT NULL,
  so_luong_du_kien INTEGER NOT NULL CHECK(so_luong_du_kien > 0),
  so_luong_da_nhan INTEGER NOT NULL DEFAULT 0 CHECK(so_luong_da_nhan >= 0),
  gia_nhap_du_kien INTEGER NOT NULL CHECK(gia_nhap_du_kien >= 0),
  gia_ban_du_kien INTEGER NOT NULL CHECK(gia_ban_du_kien >= 0),
  ngay_du_kien TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'dang_ve'
    CHECK(trang_thai IN ('dang_ve','da_nhan_mot_phan','da_nhap_du','da_huy')),
  ghi_chu TEXT,
  khoa_yeu_cau TEXT,
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  ngay_cap_nhat TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK(so_luong_da_nhan <= so_luong_du_kien),
  FOREIGN KEY (san_pham_id) REFERENCES san_pham(id)
);

CREATE UNIQUE INDEX idx_hang_dang_ve_khoa_yeu_cau
ON hang_dang_ve(khoa_yeu_cau)
WHERE khoa_yeu_cau IS NOT NULL;

CREATE INDEX idx_hang_dang_ve_san_pham_trang_thai
ON hang_dang_ve(san_pham_id,trang_thai,id);

CREATE INDEX idx_hang_dang_ve_trang_thai
ON hang_dang_ve(trang_thai,id);
