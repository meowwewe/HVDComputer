import test from "node:test";
import assert from "node:assert/strict";
import { loiSoLuongAnhSanPham } from "../src/tien-ich/anh-san-pham.js";

test("chỉ chấp nhận từ 1 đến 5 ảnh sản phẩm", () => {
  assert.equal(loiSoLuongAnhSanPham([]), "Vui lòng chọn ít nhất 1 ảnh sản phẩm");
  assert.equal(loiSoLuongAnhSanPham(undefined), "Vui lòng chọn ít nhất 1 ảnh sản phẩm");
  for (let count = 1; count <= 5; count++) {
    assert.equal(loiSoLuongAnhSanPham(Array(count).fill("san-pham/test.jpg")), null);
  }
  assert.equal(loiSoLuongAnhSanPham(Array(6).fill("san-pham/test.jpg")), "Chỉ được chọn tối đa 5 ảnh sản phẩm.");
});
