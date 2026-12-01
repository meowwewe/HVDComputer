ALTER TABLE danh_muc ADD COLUMN thuoc_tinh TEXT NOT NULL DEFAULT '[]';
ALTER TABLE hinh_anh ADD COLUMN bao_hanh_id INTEGER REFERENCES bao_hanh(id);
ALTER TABLE doi_tra ADD COLUMN ma TEXT;
CREATE UNIQUE INDEX idx_doi_tra_ma ON doi_tra(ma) WHERE ma IS NOT NULL;
CREATE INDEX idx_hinh_anh_bao_hanh ON hinh_anh(bao_hanh_id);

CREATE TRIGGER chan_tien_hoan_am
BEFORE UPDATE OF tong_thanh_toan, tong_von ON don_hang
WHEN NEW.tong_thanh_toan < 0 OR NEW.tong_von < 0
BEGIN
  SELECT RAISE(ABORT, 'SO_TIEN_HOAN_VUOT_GIOI_HAN');
END;
