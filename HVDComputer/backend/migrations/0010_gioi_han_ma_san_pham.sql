CREATE TRIGGER chan_bo_dem_ma_san_pham_them
BEFORE INSERT ON bo_dem_ma
WHEN NEW.khoa = 'san_pham' AND NEW.gia_tri > 99999
BEGIN
  SELECT RAISE(ABORT, 'MA_SAN_PHAM_VUOT_GIOI_HAN');
END;

CREATE TRIGGER chan_bo_dem_ma_san_pham_sua
BEFORE UPDATE OF gia_tri ON bo_dem_ma
WHEN NEW.khoa = 'san_pham' AND NEW.gia_tri > 99999
BEGIN
  SELECT RAISE(ABORT, 'MA_SAN_PHAM_VUOT_GIOI_HAN');
END;

INSERT INTO bo_dem_ma(khoa, gia_tri)
SELECT 'san_pham', COALESCE(MAX(CASE
  WHEN substr(ma, 1, 2) = 'SP'
    AND length(substr(ma, 3)) > 0
    AND substr(ma, 3) NOT GLOB '*[^0-9]*'
  THEN CAST(substr(ma, 3) AS INTEGER)
  ELSE 0
END), 0)
FROM san_pham
WHERE 1
ON CONFLICT(khoa) DO UPDATE SET gia_tri = MAX(bo_dem_ma.gia_tri, excluded.gia_tri);
