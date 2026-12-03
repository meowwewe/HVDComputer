export function loiSoLuongAnhSanPham(anhKeys) {
  if (!Array.isArray(anhKeys) || anhKeys.length === 0) {
    return "Vui lòng chọn ít nhất 1 ảnh sản phẩm";
  }
  if (anhKeys.length > 5) {
    return "Chỉ được chọn tối đa 5 ảnh sản phẩm.";
  }
  return null;
}

export function loaiAnhSanPhamTuBytes(data) {
  if (!(data instanceof Uint8Array)) return null;
  if (data.length >= 4 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff &&
      data[3] !== 0x00 && data[3] !== 0xff) {
    return "image/jpeg";
  }
  if (data.length >= 8 &&
      data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47 &&
      data[4] === 0x0d && data[5] === 0x0a && data[6] === 0x1a && data[7] === 0x0a) {
    return "image/png";
  }
  if (data.length >= 12 &&
      String.fromCharCode(...data.subarray(0, 4)) === "RIFF" &&
      String.fromCharCode(...data.subarray(8, 12)) === "WEBP") {
    return "image/webp";
  }
  return null;
}
