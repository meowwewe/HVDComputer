import test from "node:test";
import assert from "node:assert/strict";
import { bamMatKhau, taoMuoi } from "../src/bao-mat/mat-khau.js";

test("băm mật khẩu nhất quán với cùng muối", async () => {
  const muoi = await taoMuoi();
  const mot = await bamMatKhau("MatKhauKiemThu12@", muoi);
  const hai = await bamMatKhau("MatKhauKiemThu12@", muoi);
  assert.equal(mot, hai);
  assert.notEqual(mot, await bamMatKhau("MatKhauKhac12@", muoi));
});
