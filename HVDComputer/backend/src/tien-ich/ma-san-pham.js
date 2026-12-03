export const GIOI_HAN_MA_SAN_PHAM = 99999;

export function taoMaSanPham(soThuTu) {
  if (!Number.isSafeInteger(soThuTu) || soThuTu < 1 || soThuTu > GIOI_HAN_MA_SAN_PHAM) {
    throw new RangeError("Đã dùng hết mã SP99999. Cần thống nhất cách mở rộng định dạng trước khi tiếp tục.");
  }
  return `SP${String(soThuTu).padStart(5, "0")}`;
}

export function laySoThuTuMaSanPham(ma) {
  const match = /^SP(\d+)$/i.exec(String(ma || ""));
  return match ? Number(match[1]) : null;
}

export function thongBaoHetMaSanPham(error) {
  return String(error?.message || error).includes("MA_SAN_PHAM_VUOT_GIOI_HAN");
}
