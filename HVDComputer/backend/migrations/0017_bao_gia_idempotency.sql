ALTER TABLE bao_gia ADD COLUMN khoa_yeu_cau TEXT;

CREATE UNIQUE INDEX idx_bao_gia_khoa_yeu_cau
ON bao_gia(khoa_yeu_cau)
WHERE khoa_yeu_cau IS NOT NULL;
