import test from "node:test";
import assert from "node:assert/strict";
import {
  docNoiDungAnhGioiHan,
  loiSoLuongAnhSanPham,
  loaiAnhSanPhamTuBytes,
  MAX_PRODUCT_IMAGE_BYTES
} from "../src/tien-ich/anh-san-pham.js";

test("chỉ chấp nhận từ 1 đến 5 ảnh sản phẩm", () => {
  assert.equal(loiSoLuongAnhSanPham([]), "Vui lòng chọn ít nhất 1 ảnh sản phẩm");
  assert.equal(loiSoLuongAnhSanPham(undefined), "Vui lòng chọn ít nhất 1 ảnh sản phẩm");
  for (let count = 1; count <= 5; count++) {
    assert.equal(loiSoLuongAnhSanPham(Array(count).fill("san-pham/test.jpg")), null);
  }
  assert.equal(loiSoLuongAnhSanPham(Array(6).fill("san-pham/test.jpg")), "Chỉ được chọn tối đa 5 ảnh sản phẩm.");
});

test("nhận diện MIME ảnh từ chữ ký byte đầy đủ", () => {
  assert.equal(loaiAnhSanPhamTuBytes(new Uint8Array([0xff,0xd8,0xff,0xe0])), "image/jpeg");
  assert.equal(loaiAnhSanPhamTuBytes(new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])), "image/png");
  assert.equal(loaiAnhSanPhamTuBytes(new TextEncoder().encode("RIFFxxxxWEBP")), "image/webp");
  assert.equal(loaiAnhSanPhamTuBytes(new Uint8Array([0x89,0x50,0x4e,0x47])), null);
  assert.equal(loaiAnhSanPhamTuBytes(new Uint8Array([0xff,0xd8,0xff,0x00])), null);
  assert.equal(loaiAnhSanPhamTuBytes(new TextEncoder().encode("RIFFxxxxJPEG")), null);
});

test("đọc nội dung ảnh có giới hạn byte thực tế", async () => {
  const exactLimit = new Uint8Array(MAX_PRODUCT_IMAGE_BYTES);
  const accepted = await docNoiDungAnhGioiHan(
    new Request("https://worker.test/upload", { method: "POST", body: exactLimit }),
    MAX_PRODUCT_IMAGE_BYTES
  );
  assert.equal(accepted.byteLength, MAX_PRODUCT_IMAGE_BYTES);

  const rejected = await docNoiDungAnhGioiHan(
    new Request("https://worker.test/upload", {
      method: "POST",
      body: new Uint8Array(MAX_PRODUCT_IMAGE_BYTES + 1)
    }),
    MAX_PRODUCT_IMAGE_BYTES
  );
  assert.equal(rejected, null);
});
