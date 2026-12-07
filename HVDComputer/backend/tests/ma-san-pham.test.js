import test from "node:test";
import assert from "node:assert/strict";
import {
  GIOI_HAN_MA_SAN_PHAM,
  laySoThuTuMaSanPham,
  taoMaSanPham,
  thongBaoHetMaSanPham
} from "../src/tien-ich/ma-san-pham.js";

test("mã sản phẩm giữ định dạng 5 chữ số và giới hạn 99999", () => {
  assert.equal(taoMaSanPham(1), "SP00001");
  assert.equal(taoMaSanPham(GIOI_HAN_MA_SAN_PHAM), "SP99999");
  assert.throws(() => taoMaSanPham(0), RangeError);
  assert.throws(() => taoMaSanPham(100000), RangeError);
  assert.throws(() => taoMaSanPham(1.5), RangeError);
});

test("đọc hậu tố mã số và nhận diện lỗi giới hạn từ D1", () => {
  assert.equal(laySoThuTuMaSanPham("SP00042"), 42);
  assert.equal(laySoThuTuMaSanPham("sp42"), 42);
  assert.equal(laySoThuTuMaSanPham("SP42-old"), null);
  assert.equal(thongBaoHetMaSanPham(new Error("MA_SAN_PHAM_VUOT_GIOI_HAN")), true);
  assert.equal(thongBaoHetMaSanPham(new Error("UNIQUE constraint failed")), false);
});
