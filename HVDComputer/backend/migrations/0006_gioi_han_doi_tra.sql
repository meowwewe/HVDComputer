CREATE TRIGGER chan_doi_tra_qua_so_luong
BEFORE INSERT ON chi_tiet_doi_tra
WHEN
  COALESCE((SELECT SUM(so_luong) FROM chi_tiet_doi_tra WHERE chi_tiet_don_hang_id=NEW.chi_tiet_don_hang_id),0)+NEW.so_luong
    > (SELECT so_luong FROM chi_tiet_don_hang WHERE id=NEW.chi_tiet_don_hang_id)
  OR COALESCE((SELECT SUM(so_tien_hoan) FROM chi_tiet_doi_tra WHERE chi_tiet_don_hang_id=NEW.chi_tiet_don_hang_id),0)+NEW.so_tien_hoan
    > (SELECT thanh_tien FROM chi_tiet_don_hang WHERE id=NEW.chi_tiet_don_hang_id)
BEGIN
  SELECT RAISE(ABORT, 'DOI_TRA_VUOT_GIOI_HAN');
END;
