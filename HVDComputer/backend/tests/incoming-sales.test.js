import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import worker from "../src/index.js";

class MockStatement {
  constructor(db, sql) {
    this.db = db;
    this.sql = sql;
    this.values = [];
  }
  bind(...values) {
    this.values = values;
    return this;
  }
  async first() {
    if (this.sql.includes("FROM phien_dang_nhap p JOIN tai_khoan")) {
      return { id:"session",tai_khoan_id:1,trang_thai:"hoat_dong",vai_tro:"nhan_vien" };
    }
    if (this.sql.includes("SELECT * FROM san_pham WHERE id=? AND trang_thai='dang_ban'")) {
      return {
        id:7,ma:"SP00007",ten:"CPU",tinh_trang:"moi",ton_kho:0,
        gia_nhap:100,gia_ban:150,bao_hanh_thang:12
      };
    }
    return null;
  }
  async all() {
    return { results: [] };
  }
}

class MockDB {
  prepare(sql) {
    return new MockStatement(this, sql);
  }
}

function env(db) {
  return { DB: db, COOKIE_NAME:"hvd_session" };
}

test("sales reject incoming-only stock because backend checks real stock", async () => {
  const response = await worker.fetch(new Request("https://worker.test/api/ban-hang", {
    method:"POST",
    headers: { Cookie:"hvd_session=session", "Content-Type":"application/json" },
    body:JSON.stringify({
      san_pham:[{
        san_pham_id:7,
        so_luong:1,
        gia_von_luc_ban:100,
        gia_ban_luc_ban:150,
        tinh_trang_luc_ban:"moi"
      }]
    })
  }), env(new MockDB()));

  assert.equal(response.status, 409);
  assert.match(await response.text(), /Không đủ tồn kho/);
});

test("overview and category UI expose incoming stock separately", () => {
  const overview = fs.readFileSync(new URL("../../frontend/tong-quan.html", import.meta.url), "utf8");
  const categories = fs.readFileSync(new URL("../../frontend/danh-muc.html", import.meta.url), "utf8");
  assert.match(overview, /id="dangVe"/);
  assert.match(overview, /d\.hang_dang_ve/);
  assert.match(categories, /so_luong_dang_ve/);
});
