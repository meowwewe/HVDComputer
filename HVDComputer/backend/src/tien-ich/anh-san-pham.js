export function loiSoLuongAnhSanPham(anhKeys) {
  if (!Array.isArray(anhKeys) || anhKeys.length === 0) {
    return "Vui lòng chọn ít nhất 1 ảnh sản phẩm";
  }
  if (anhKeys.length > 5) {
    return "Chỉ được chọn tối đa 5 ảnh sản phẩm.";
  }
  return null;
}
