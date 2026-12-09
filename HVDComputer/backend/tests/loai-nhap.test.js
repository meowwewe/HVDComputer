import test from "node:test";
import assert from "node:assert/strict";
import { loaiTongHopNhap } from "../src/tien-ich/loai-nhap.js";

test("tổng hợp tình trạng phiếu nhập từ tình trạng từng sản phẩm", () => {
  assert.equal(loaiTongHopNhap(["moi"]), "moi");
  assert.equal(loaiTongHopNhap(["con_bhh"]), "con_bhh");
  assert.equal(loaiTongHopNhap(["cu"]), "cu");
  assert.equal(loaiTongHopNhap(["moi", "cu"]), "hon_hop");
  assert.equal(loaiTongHopNhap(["con_bhh", "cu"]), "hon_hop");
  assert.equal(loaiTongHopNhap(["cu", "moi", "cu"]), "hon_hop");
  assert.equal(loaiTongHopNhap([]), null);
  assert.equal(loaiTongHopNhap(["moi", "khac"]), null);
});
