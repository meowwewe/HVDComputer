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
    if (this.sql.includes("FROM danh_muc WHERE id=?")) return { id:this.values[0] };
    if (this.sql.includes("FROM hinh_anh WHERE object_key=? AND san_pham_id IS NULL")) return { id:1 };
    if (this.sql.includes("SELECT id,ma,ten FROM san_pham WHERE id=?")) {
      return { id:this.values[0],ma:"SP00001",ten:"CPU kiểm thử" };
    }
    return null;
  }
  async all() {
    return { results:[] };
  }
}

class MockDB {
  prepare(sql) {
    return new MockStatement(this,sql);
  }
  async batch(statements) {
    this.statements=statements;
    return statements.map(statement=>({
      meta:{last_row_id:statement.sql.includes("INSERT INTO san_pham(")?7:0}
    }));
  }
}

test("nhập sản phẩm mới không cần thông số và không lưu thông số từ client", async () => {
  const db=new MockDB();
  const request=new Request("https://worker.test/api/nhap-hang",{
    method:"POST",
    headers:{
      Origin:"https://admin.test",
      Cookie:"hvd_session=session",
      "Content-Type":"application/json"
    },
    body:JSON.stringify({
      ngay:"2026-12-08",
      chi_phi_phat_sinh:0,
      thanh_toan:"tien_mat",
      san_pham:[{
        don_gia:100,
        so_luong:1,
        san_pham_moi:{
          ten:"CPU kiểm thử",
          danh_muc_id:1,
          thuong_hieu:"Test",
          tinh_trang:"moi",
          gia_ban:200,
          bao_hanh_thang:12,
          ton_toi_thieu:0,
          ghi_chu:"",
          anh_object_keys:["san-pham/test.webp"],
          thong_so:{legacy:"ignored"}
        }
      }]
    })
  });
  const response=await worker.fetch(request,{
    DB:db,
    COOKIE_NAME:"hvd_session",
    CORS_ORIGINS:"https://admin.test"
  });
  const result=await response.json();

  assert.equal(response.status,201);
  assert.equal(result.thanh_cong,true);
  const insert=db.statements.find(statement=>statement.sql.includes("INSERT INTO san_pham("));
  assert.ok(insert);
  assert.equal(insert.values[9],null);
});
