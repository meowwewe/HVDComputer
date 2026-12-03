ALTER TABLE phieu_nhap
ADD COLUMN loai_tong_hop TEXT NOT NULL DEFAULT 'moi'
CHECK(loai_tong_hop IN ('moi','cu','hon_hop'));

UPDATE phieu_nhap
SET loai_tong_hop = COALESCE(
  (
    SELECT CASE
      WHEN COUNT(DISTINCT COALESCE(l.tinh_trang, s.tinh_trang)) = 1 THEN MIN(COALESCE(l.tinh_trang, s.tinh_trang))
      WHEN COUNT(DISTINCT COALESCE(l.tinh_trang, s.tinh_trang)) > 1 THEN 'hon_hop'
      ELSE NULL
    END
    FROM chi_tiet_phieu_nhap c
    JOIN san_pham s ON s.id = c.san_pham_id
    LEFT JOIN ton_kho_lo l ON l.chi_tiet_phieu_nhap_id = c.id
    WHERE c.phieu_nhap_id = phieu_nhap.id
  ),
  loai
);
