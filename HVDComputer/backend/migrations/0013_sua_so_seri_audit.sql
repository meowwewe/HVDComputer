CREATE TABLE lich_su_sua_so_seri (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  linh_kien_id INTEGER NOT NULL,
  so_seri_cu TEXT,
  so_seri_moi TEXT,
  tai_khoan_id INTEGER NOT NULL,
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK(so_seri_cu IS NOT so_seri_moi),
  FOREIGN KEY (linh_kien_id) REFERENCES linh_kien(id),
  FOREIGN KEY (tai_khoan_id) REFERENCES tai_khoan(id)
);

CREATE INDEX idx_lich_su_sua_so_seri_linh_kien
ON lich_su_sua_so_seri(linh_kien_id,id);
