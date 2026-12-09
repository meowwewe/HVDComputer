export function loaiTongHopNhap(tinhTrangSanPham) {
  const tinhTrang = new Set(tinhTrangSanPham);
  if (!tinhTrang.size || [...tinhTrang].some(value => !["moi", "con_bhh", "cu"].includes(value))) {
    return null;
  }
  return tinhTrang.size === 1 ? tinhTrang.values().next().value : "hon_hop";
}
