import test from "node:test";
import assert from "node:assert/strict";
import { laySo } from "../src/tien-ich/phan-hoi.js";

test("sử dụng giá trị mặc định khi tham số số bị thiếu", () => {
  assert.equal(laySo(null, 20), 20);
  assert.equal(laySo("", 20), 20);
  assert.equal(laySo("5", 20), 5);
});
