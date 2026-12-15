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
    if (this.sql.includes("FROM phien_dang_nhap p JOIN tai_khoan")) {
      return { id:"session",tai_khoan_id:1,trang_thai:"hoat_dong",vai_tro:"quan_tri" };
    }
    if (this.sql.includes("SELECT * FROM san_pham WHERE id=? AND trang_thai='dang_ban'")) {
      return { id:1,ten:"CPU kiểm thử",tinh_trang:"con_bhh",ton_kho:1,gia_ban:1500 };
    }
    if (this.sql.includes("FROM don_hang d") && this.sql.includes("WHERE d.id=?")) {
      return { id:33,ma:"DH00033",ngay:"2026-03-10" };
    }
    return null;
  }
  async all() {
    if (this.sql.includes("FROM ton_kho_lo WHERE san_pham_id=?")) {
      return { results:[{ id:10,so_luong_con_lai:1,gia_von:1000,bao_hanh_thang:12 }] };
    }
    if (this.sql.includes("FROM chi_tiet_don_hang c")) {
      return { results:[{ san_pham_tinh_trang_snapshot:null,tinh_trang:null }] };
    }
    return { results:[] };
  }
}

class MockDB {
  constructor() {
    this.queries=[];
  }
  prepare(sql) {
    this.queries.push(sql);
    return new MockStatement(this,sql);
  }
  async batch(statements) {
    this.statements=statements;
    return statements.map(() => ({ meta:{changes:1} }));
  }
}

function request(path, method, body) {
  return new Request(`https://worker.test${path}`,{
    method,
    headers:{ Cookie:"hvd_session=session","Content-Type":"application/json" },
    body:body===undefined?undefined:JSON.stringify(body)
  });
}

const env = db => ({
  DB:db,
  COOKIE_NAME:"hvd_session"
});

test("product filters reject condition values outside the three supported states", async () => {
  const db=new MockDB();
  const response=await worker.fetch(
    new Request("https://worker.test/api/san-pham?tinh_trang=khong_ro",{headers:{Cookie:"hvd_session=session"}}),
    env(db)
  );
  assert.equal(response.status,400);
  assert.equal(db.statements,undefined);
});

test("sales persist the condition seen by the seller in sales and warranty snapshots", async () => {
  const db=new MockDB();
  const response=await worker.fetch(request("/api/ban-hang","POST",{
    ngay:"2026-03-10",
    phuong_thuc:"tien_mat",
    san_pham:[{san_pham_id:1,so_luong:1,gia_ban_luc_ban:1500,tinh_trang_luc_ban:"con_bhh"}]
  }),env(db));
  assert.equal(response.status,201);
  const saleLine=db.statements.find(statement=>statement.sql.includes("INSERT INTO chi_tiet_don_hang("));
  const warranty=db.statements.find(statement=>statement.sql.includes("INSERT INTO bao_hanh("));
  assert.ok(saleLine.sql.includes("san_pham_tinh_trang_snapshot"));
  assert.equal(saleLine.values[saleLine.values.length-1],"con_bhh");
  assert.ok(warranty.sql.includes("san_pham_tinh_trang_snapshot"));
  assert.equal(warranty.values[warranty.values.length-1],"con_bhh");
});

test("sales reject a condition that changed after product selection", async () => {
  const db=new MockDB();
  const response=await worker.fetch(request("/api/ban-hang","POST",{
    ngay:"2026-03-10",
    phuong_thuc:"tien_mat",
    san_pham:[{san_pham_id:1,so_luong:1,gia_ban_luc_ban:1500,tinh_trang_luc_ban:"moi"}]
  }),env(db));
  assert.equal(response.status,409);
  assert.equal(db.statements,undefined);
});

test("historical sales do not infer an unknown condition from the current product", async () => {
  const db=new MockDB();
  const response=await worker.fetch(request("/api/ban-hang/33","GET"),env(db));
  assert.equal(response.status,200);
  const result=await response.json();
  assert.equal(result.du_lieu.chi_tiet[0].tinh_trang,null);
  const detailQuery=db.queries.find(sql=>sql.includes("FROM chi_tiet_don_hang c"));
  assert.ok(detailQuery.includes("c.san_pham_tinh_trang_snapshot AS tinh_trang"));
  assert.equal(detailQuery.includes("COALESCE(c.san_pham_tinh_trang_snapshot,s.tinh_trang)"),false);
});

test("quotes accept and store Còn BHH while rejecting unsupported conditions", async () => {
  const quote={san_pham:[{ten_hang:"CPU",so_luong:1,gia_von:1000,gia_ban:1500,tinh_trang:"con_bhh"}]};
  const db=new MockDB();
  const response=await worker.fetch(request("/api/bao-gia","POST",quote),env(db));
  assert.equal(response.status,201);
  const line=db.statements.find(statement=>statement.sql.includes("INSERT INTO chi_tiet_bao_gia("));
  assert.match(line.sql,/tinh_trang,\s*nguon_ton,hang_dang_ve_id/);
  assert.match(line.sql,/VALUES\(\(SELECT id FROM bao_gia WHERE ma=\?\),\?,\?,\?,\?,\?,\?,\?,\?,\?,\?,\?,\?,\?,\?\)/);
  assert.ok(line.values.includes("con_bhh"));

  const invalid=new MockDB();
  const rejected=await worker.fetch(request("/api/bao-gia","POST",{
    san_pham:[{ten_hang:"CPU",so_luong:1,gia_von:1000,gia_ban:1500,tinh_trang:"khong_ro"}]
  }),env(invalid));
  assert.equal(rejected.status,400);
  assert.equal(invalid.statements,undefined);
});
