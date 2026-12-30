-- Keep the original customer IDs and FTS content. NULL is not a phone identity.
-- Preserve the two nullable FK sets during the atomic rebuild. FK checks stay on.
CREATE TABLE refs_khach_0018 AS
SELECT id,khach_hang_id,'don' AS loai FROM don_hang WHERE khach_hang_id IS NOT NULL
UNION ALL SELECT id,khach_hang_id,'gia' FROM bao_gia WHERE khach_hang_id IS NOT NULL;
UPDATE don_hang SET khach_hang_id=NULL WHERE khach_hang_id IS NOT NULL;
UPDATE bao_gia SET khach_hang_id=NULL WHERE khach_hang_id IS NOT NULL;
CREATE TABLE seq_khach_0018 AS SELECT seq FROM sqlite_sequence WHERE name='khach_hang';
CREATE TABLE khach_hang_moi (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ma TEXT NOT NULL UNIQUE, ho_ten TEXT NOT NULL,
  dien_thoai TEXT, dien_thoai_chuan TEXT UNIQUE, dia_chi TEXT, zalo TEXT, ghi_chu TEXT,
  ngay_tao TEXT NOT NULL DEFAULT (datetime('now')), ngay_cap_nhat TEXT NOT NULL DEFAULT (datetime('now')),
  ho_ten_tim_kiem TEXT NOT NULL DEFAULT ''
);
INSERT INTO khach_hang_moi
SELECT id,ma,ho_ten,dien_thoai,dien_thoai_chuan,dia_chi,zalo,ghi_chu,ngay_tao,ngay_cap_nhat,ho_ten_tim_kiem FROM khach_hang;
DROP TABLE khach_hang;
ALTER TABLE khach_hang_moi RENAME TO khach_hang;
UPDATE sqlite_sequence SET seq=max(seq,coalesce((SELECT seq FROM seq_khach_0018),0)) WHERE name='khach_hang';
DROP TABLE seq_khach_0018;
UPDATE don_hang SET khach_hang_id=r.khach_hang_id FROM refs_khach_0018 r WHERE r.loai='don' AND r.id=don_hang.id;
UPDATE bao_gia SET khach_hang_id=r.khach_hang_id FROM refs_khach_0018 r WHERE r.loai='gia' AND r.id=bao_gia.id;
DROP TABLE refs_khach_0018;
CREATE INDEX idx_khach_hang_dien_thoai ON khach_hang(dien_thoai_chuan);
CREATE TRIGGER khach_hang_ten_fts_ai AFTER INSERT ON khach_hang BEGIN
  INSERT INTO khach_hang_ten_fts(rowid,ho_ten_tim_kiem)
  VALUES(new.id,new.ho_ten_tim_kiem);
END;

CREATE TRIGGER khach_hang_ten_fts_au AFTER UPDATE OF ho_ten_tim_kiem ON khach_hang BEGIN
  INSERT INTO khach_hang_ten_fts(khach_hang_ten_fts,rowid,ho_ten_tim_kiem)
  VALUES('delete',old.id,old.ho_ten_tim_kiem);
  INSERT INTO khach_hang_ten_fts(rowid,ho_ten_tim_kiem)
  VALUES(new.id,new.ho_ten_tim_kiem);
END;

CREATE TRIGGER khach_hang_ten_fts_ad AFTER DELETE ON khach_hang BEGIN
  INSERT INTO khach_hang_ten_fts(khach_hang_ten_fts,rowid,ho_ten_tim_kiem)
  VALUES('delete',old.id,old.ho_ten_tim_kiem);
END;

-- One profile per named order, never infer identity from a name.
CREATE TABLE lien_ket_khach_0018(don_id INTEGER PRIMARY KEY, ma TEXT UNIQUE NOT NULL);
INSERT INTO lien_ket_khach_0018
SELECT d.id,'KH-DH-'||d.id FROM don_hang d
WHERE d.khach_hang_id IS NULL AND trim(coalesce(d.dien_thoai,''))=''
  AND trim(coalesce(d.ten_khach,'')) NOT IN ('','Khách lẻ')
  AND NOT EXISTS(SELECT 1 FROM bao_hanh b WHERE b.don_hang_id=d.id AND b.khach_hang_id IS NOT NULL);
INSERT INTO khach_hang(ma,ho_ten,ho_ten_tim_kiem)
SELECT m.ma,trim(d.ten_khach),lower(replace(replace(trim(d.ten_khach),'Đ','D'),'đ','d'))
FROM lien_ket_khach_0018 m JOIN don_hang d ON d.id=m.don_id;
UPDATE don_hang SET khach_hang_id=(SELECT k.id FROM lien_ket_khach_0018 m JOIN khach_hang k ON k.ma=m.ma WHERE m.don_id=don_hang.id)
WHERE id IN (SELECT don_id FROM lien_ket_khach_0018);
UPDATE bao_hanh SET khach_hang_id=(SELECT khach_hang_id FROM don_hang WHERE id=bao_hanh.don_hang_id)
WHERE khach_hang_id IS NULL AND don_hang_id IN (SELECT don_id FROM lien_ket_khach_0018);
DROP TABLE lien_ket_khach_0018;

ALTER TABLE doi_tra ADD COLUMN tai_khoan_id INTEGER REFERENCES tai_khoan(id);
ALTER TABLE chi_tiet_don_hang ADD COLUMN so_luong_da_tra INTEGER NOT NULL DEFAULT 0 CHECK(so_luong_da_tra BETWEEN 0 AND so_luong);
ALTER TABLE chi_tiet_doi_tra ADD COLUMN da_tra_truoc INTEGER;
ALTER TABLE bao_hanh ADD COLUMN chi_tiet_don_hang_id INTEGER REFERENCES chi_tiet_don_hang(id);
ALTER TABLE bao_hanh ADD COLUMN chi_tiet_doi_tra_id INTEGER REFERENCES chi_tiet_doi_tra(id);
CREATE INDEX idx_bao_hanh_dong ON bao_hanh(chi_tiet_don_hang_id);
CREATE INDEX idx_tra_dong ON chi_tiet_doi_tra(chi_tiet_don_hang_id);
UPDATE chi_tiet_don_hang SET so_luong_da_tra=(
  SELECT coalesce(sum(t.so_luong),0) FROM chi_tiet_doi_tra t JOIN doi_tra r ON r.id=t.doi_tra_id
  WHERE t.chi_tiet_don_hang_id=chi_tiet_don_hang.id AND r.trang_thai='hoan_thanh'
);
DROP INDEX idx_chi_tiet_ban_linh_kien;
CREATE UNIQUE INDEX idx_chi_tiet_ban_linh_kien ON chi_tiet_don_hang(linh_kien_id)
WHERE linh_kien_id IS NOT NULL AND so_luong_da_tra<so_luong;

-- Link legacy warranties only when a single original sale line matches.
UPDATE bao_hanh SET chi_tiet_don_hang_id=(
  SELECT CASE WHEN count(*)=1 THEN min(c.id) END FROM chi_tiet_don_hang c
  WHERE c.don_hang_id=bao_hanh.don_hang_id AND c.linh_kien_id IS bao_hanh.linh_kien_id
    AND (c.linh_kien_id IS NOT NULL OR c.san_pham_id=bao_hanh.san_pham_id)
);
UPDATE bao_hanh SET chi_tiet_doi_tra_id=(
  SELECT CASE WHEN count(*)=1 THEN min(t.id) END
  FROM chi_tiet_doi_tra t JOIN doi_tra r ON r.id=t.doi_tra_id
  JOIN chi_tiet_don_hang c ON c.id=t.chi_tiet_don_hang_id
  WHERE c.id=bao_hanh.chi_tiet_don_hang_id AND r.don_hang_id=c.don_hang_id
    AND r.trang_thai='hoan_thanh' AND t.so_luong=c.so_luong
    AND c.so_luong=(SELECT count(*) FROM bao_hanh b WHERE b.chi_tiet_don_hang_id=c.id)
);
INSERT INTO lich_su_bao_hanh(bao_hanh_id,trang_thai,ghi_chu,ngay)
SELECT b.id,'Trả hàng',r.ma||' · '||coalesce(r.ly_do,''),r.ngay FROM bao_hanh b
JOIN chi_tiet_doi_tra t ON t.id=b.chi_tiet_doi_tra_id JOIN doi_tra r ON r.id=t.doi_tra_id;
UPDATE bao_hanh SET trang_thai='Trả hàng',ngay_cap_nhat=datetime('now') WHERE chi_tiet_doi_tra_id IS NOT NULL;

CREATE TRIGGER dong_bao_hanh_khi_tra AFTER INSERT ON chi_tiet_doi_tra BEGIN
  SELECT CASE WHEN NOT EXISTS(
    SELECT 1 FROM chi_tiet_don_hang c JOIN doi_tra r ON r.don_hang_id=c.don_hang_id
    JOIN don_hang d ON d.id=c.don_hang_id
    WHERE c.id=NEW.chi_tiet_don_hang_id AND r.id=NEW.doi_tra_id AND r.trang_thai='hoan_thanh'
      AND d.trang_thai IN ('hoan_thanh','hoan_tien_mot_phan')
      AND c.so_luong_da_tra=NEW.da_tra_truoc AND c.so_luong_da_tra+NEW.so_luong<=c.so_luong
      AND (NEW.dua_vao_ton=0 OR (c.san_pham_id IS NOT NULL
        AND (c.linh_kien_id IS NULL OR EXISTS(SELECT 1 FROM linh_kien l WHERE l.id=c.linh_kien_id AND l.san_pham_id=c.san_pham_id AND l.trang_thai='da_ban'))
        AND (c.lo_san_pham_id IS NULL OR EXISTS(SELECT 1 FROM ton_kho_lo l WHERE l.id=c.lo_san_pham_id AND l.san_pham_id=c.san_pham_id AND l.so_luong_con_lai+NEW.so_luong<=l.so_luong_nhap))))
  ) THEN RAISE(ABORT,'DOI_TRA_VUOT_GIOI_HAN') END;
  UPDATE chi_tiet_don_hang SET so_luong_da_tra=so_luong_da_tra+NEW.so_luong WHERE id=NEW.chi_tiet_don_hang_id;
  UPDATE bao_hanh SET trang_thai='Trả hàng',chi_tiet_doi_tra_id=NEW.id,ngay_cap_nhat=datetime('now')
  WHERE id IN (SELECT b.id FROM bao_hanh b JOIN chi_tiet_don_hang c ON c.id=b.chi_tiet_don_hang_id
    WHERE c.id=NEW.chi_tiet_don_hang_id AND b.chi_tiet_doi_tra_id IS NULL
      AND (c.so_luong_da_tra=c.so_luong OR (b.trang_thai='Chờ tiếp nhận' AND NOT EXISTS(
        SELECT 1 FROM lich_su_bao_hanh h WHERE h.bao_hanh_id=b.id)))
    ORDER BY b.id LIMIT NEW.so_luong);
  SELECT CASE WHEN changes()<>NEW.so_luong THEN RAISE(ABORT,'BAO_HANH_KHONG_RO') END;
  INSERT INTO lich_su_bao_hanh(bao_hanh_id,trang_thai,ghi_chu)
    SELECT b.id,'Trả hàng',r.ma||' · '||coalesce(r.ly_do,'') FROM bao_hanh b
    JOIN doi_tra r ON r.id=NEW.doi_tra_id WHERE b.chi_tiet_doi_tra_id=NEW.id;
END;
