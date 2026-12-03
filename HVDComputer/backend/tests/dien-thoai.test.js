import test from "node:test";
import assert from "node:assert/strict";
import { chuanHoaDienThoai, trungTenKhach } from "../src/tien-ich/dien-thoai.js";

test("chuẩn hóa điện thoại Việt Nam về số 0 đầu", () => {
  assert.equal(chuanHoaDienThoai("+84 912-345-678"), "0912345678");
  assert.equal(chuanHoaDienThoai("0912 345 678"), "0912345678");
  assert.equal(chuanHoaDienThoai("123"), "");
});

test("so sánh tên sau khi chuẩn hóa khoảng trắng và Unicode", () => {
  assert.equal(trungTenKhach("  Nguyễn   An ", "nguyễn an"), true);
  assert.equal(trungTenKhach("Nguyễn An", "Nguyễn Bình"), false);
});
