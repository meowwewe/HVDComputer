import test from "node:test";
import assert from "node:assert/strict";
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
    this.db.statements.push(this);
    if (this.sql.includes("FROM phien_dang_nhap p JOIN tai_khoan")) {
      return { id:"session-test",tai_khoan_id:1,trang_thai:"hoat_dong",vai_tro:"quan_tri" };
    }
    return { tong:0 };
  }
  async all() {
    this.db.statements.push(this);
    return this.sql.includes("WITH returned_units")
      ? { results:this.db.categoryRows }
      : { results:[] };
  }
}

class MockDB {
  constructor(categoryRows) {
    this.categoryRows = categoryRows;
    this.statements = [];
  }
  prepare(sql) {
    return new MockStatement(this,sql);
  }
}

async function loadOverview(categoryRows) {
  const db = new MockDB(categoryRows);
  const response = await worker.fetch(new Request(
    "https://worker.test/api/tong-quan?khoang=tuy_chon&tu_ngay=2026-03-01&den_ngay=2026-03-31",
    { headers:{ Cookie:"hvd_session=session-test" } }
  ), {
    DB:db,
    COOKIE_NAME:"hvd_session",
    CORS_ORIGINS:"https://admin.test"
  });
  return { response,db };
}

test("tổng quan trả danh mục theo khoảng ngày và dùng snapshot, không tính tồn kho", async () => {
  const rows = [
    { danh_muc:"CPU",so_luong:12,tong_linh_kien_ban:20,tong_linh_kien_theo_danh_muc:18,is_summary:0 },
    { danh_muc:"RAM",so_luong:6,tong_linh_kien_ban:20,tong_linh_kien_theo_danh_muc:18,is_summary:0 }
  ];
  const { response,db } = await loadOverview(rows);
  const { du_lieu:body } = await response.json();
  const query = db.statements.find(statement => statement.sql.includes("WITH returned_units"));

  assert.equal(response.status,200);
  assert.deepEqual(body.danh_muc_ban_chay,rows);
  assert.equal(body.tong_linh_kien_ban,20);
  assert.equal(body.tong_linh_kien_theo_danh_muc,18);
  assert.deepEqual(query.values,["2026-03-01","2026-03-31"]);
  assert.match(query.sql,/san_pham_danh_muc_snapshot/);
  assert.match(query.sql,/chi_tiet_doi_tra/);
  assert.match(query.sql,/r\.trang_thai='hoan_thanh'/);
  assert.match(query.sql,/d\.trang_thai IN \('hoan_thanh','hoan_tien_mot_phan'\)/);
  assert.match(query.sql,/GROUP BY danh_muc/);
  assert.doesNotMatch(query.sql,/ton_kho/);
});

test("tổng quan giữ tổng số bán khi không có lịch sử danh mục", async () => {
  const summary = {
    danh_muc:null,so_luong:null,tong_linh_kien_ban:7,
    tong_linh_kien_theo_danh_muc:0,is_summary:1
  };
  const { response } = await loadOverview([summary]);
  const { du_lieu:body } = await response.json();

  assert.equal(response.status,200);
  assert.deepEqual(body.danh_muc_ban_chay,[]);
  assert.equal(body.tong_linh_kien_ban,7);
  assert.equal(body.tong_linh_kien_theo_danh_muc,0);
});
