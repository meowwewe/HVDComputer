import test from "node:test";
import assert from "node:assert/strict";
import { khoangNgayTongQuan, laNgayISO, ngayVietNam } from "../src/tien-ich/ngay-thang.js";

test("múi giờ Việt Nam xác định đúng ngày qua nửa đêm UTC", () => {
  assert.equal(ngayVietNam(new Date("2025-12-31T17:00:00.000Z")), "2026-01-01");
});

test("khoảng tuần bắt đầu thứ Hai và kết thúc Chủ nhật", () => {
  assert.deepEqual(khoangNgayTongQuan("tuan", "", "", "2026-03-01"), {
    tu_ngay: "2026-02-23",
    den_ngay: "2026-03-01"
  });
});

test("khoảng tháng và năm bao gồm ngày cuối kỳ", () => {
  assert.deepEqual(khoangNgayTongQuan("thang", "", "", "2024-02-15"), {
    tu_ngay: "2024-02-01",
    den_ngay: "2024-02-29"
  });
  assert.deepEqual(khoangNgayTongQuan("nam", "", "", "2024-02-15"), {
    tu_ngay: "2024-01-01",
    den_ngay: "2024-12-31"
  });
});

test("khoảng tùy chọn từ chối ngày không hợp lệ hoặc đảo thứ tự", () => {
  assert.equal(laNgayISO("2025-02-29"), false);
  assert.equal(khoangNgayTongQuan("tuy_chon", "2026-03-02", "2026-03-01", "2026-03-01"), null);
});
