ALTER TABLE bao_gia ADD COLUMN don_hang_id INTEGER REFERENCES don_hang(id);
CREATE UNIQUE INDEX idx_bao_gia_don_hang ON bao_gia(don_hang_id) WHERE don_hang_id IS NOT NULL;
