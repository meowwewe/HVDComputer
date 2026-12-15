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
      return { id:"session",tai_khoan_id:1,trang_thai:"hoat_dong",vai_tro:"quan_tri" };
    }
    if (this.sql.includes("SELECT * FROM san_pham WHERE id=?")) {
      return {
        id:7,ma:"SP00007",ten:"CPU",danh_muc_id:1,thuong_hieu:"Brand",
        tinh_trang:"moi",ton_kho:0,gia_nhap:0,gia_ban:150,bao_hanh_thang:12
      };
    }
    if (this.sql.includes("FROM hang_dang_ve h WHERE h.id=?")) {
      return this.db.incoming;
    }
    if (this.sql.includes("SELECT ma FROM phieu_nhap WHERE khoa_yeu_cau=?")) {
      return this.db.existingReceipt ? { ma:"PN-EXISTING" } : null;
    }
    if (this.sql.includes("SELECT id FROM phieu_nhap WHERE ma=?")) {
      return null;
    }
    return null;
  }
  async all() {
    return { results: [] };
  }
}

class MockDB {
  constructor({ incoming, existingReceipt = false, incomingChange0 = false } = {}) {
    this.incoming = incoming;
    this.existingReceipt = existingReceipt;
    this.incomingChange0 = incomingChange0;
  }
  prepare(sql) {
    return new MockStatement(this, sql);
  }
  async batch(statements) {
    this.statements = statements;
    return statements.map(statement => ({
      meta: {
        changes: statement.sql.includes("UPDATE hang_dang_ve") && this.incomingChange0 ? 0 : 1,
        last_row_id: 0
      }
    }));
  }
}

function env(db) {
  return { DB: db, COOKIE_NAME:"hvd_session" };
}

function request(body, key) {
  return new Request("https://worker.test/api/nhap-hang", {
    method:"POST",
    headers: {
      Cookie:"hvd_session=session",
      "Content-Type":"application/json",
      ...(key ? { "Idempotency-Key":key } : {})
    },
    body:JSON.stringify(body)
  });
}

function incomingBatch(received = 0) {
  return {
    id:9,
    san_pham_id:7,
    so_luong_du_kien:10,
    so_luong_da_nhan:received,
    so_luong_dang_ve:10-received,
    gia_nhap_du_kien:100,
    gia_ban_du_kien:150,
    trang_thai:received ? "da_nhan_mot_phan" : "dang_ve"
  };
}

function body(quantity = 3) {
  return {
    ngay:"2026-12-15",
    san_pham:[{
      san_pham_id:7,
      hang_dang_ve_id:9,
      so_luong:quantity,
      don_gia:100,
      bao_hanh_thang:12,
      ca_the:[]
    }]
  };
}

test("receiving 3 of 10 updates incoming batch and links intake line", async () => {
  const db = new MockDB({ incoming: incomingBatch(0) });
  const response = await worker.fetch(request(body(3)), env(db));
  const result = await response.json();

  assert.equal(response.status, 201);
  assert.equal(result.du_lieu.da_tao, true);
  const incomingUpdate = db.statements.find(statement => statement.sql.includes("UPDATE hang_dang_ve"));
  assert.deepEqual(incomingUpdate.values, [3,3,9,7,0,"dang_ve",3]);
  const intakeLine = db.statements.find(statement => statement.sql.includes("INSERT INTO chi_tiet_phieu_nhap"));
  assert.match(intakeLine.sql, /hang_dang_ve_id,so_luong_nhan_hang_dang_ve/);
  assert.ok(intakeLine.values.includes(9));
  assert.ok(intakeLine.values.includes(3));
});

test("receiving remaining 7 completes the incoming batch", async () => {
  const db = new MockDB({ incoming: incomingBatch(3) });
  const response = await worker.fetch(request(body(7)), env(db));

  assert.equal(response.status, 201);
  const incomingUpdate = db.statements.find(statement => statement.sql.includes("UPDATE hang_dang_ve"));
  assert.deepEqual(incomingUpdate.values, [7,7,9,7,3,"da_nhan_mot_phan",7]);
  assert.match(incomingUpdate.sql, /'da_nhap_du'/);
});

test("receiving above remaining quantity is rejected before batch writes", async () => {
  const db = new MockDB({ incoming: incomingBatch(3) });
  const response = await worker.fetch(request(body(8)), env(db));

  assert.equal(response.status, 409);
  assert.equal(db.statements, undefined);
});

test("concurrent incoming receive conflict does not claim success", async () => {
  const db = new MockDB({ incoming: incomingBatch(0), incomingChange0: true });
  const response = await worker.fetch(request(body(3)), env(db));

  assert.equal(response.status, 409);
  assert.match(await response.text(), /đã thay đổi đồng thời/);
});

test("idempotency key returns existing receipt without updating incoming", async () => {
  const db = new MockDB({ incoming: incomingBatch(0), existingReceipt: true });
  const response = await worker.fetch(request(body(3), "incoming-9"), env(db));
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.du_lieu.da_ton_tai, true);
  assert.equal(db.statements, undefined);
});

test("incoming intake UI source pre-fills and submits batch id", () => {
  const html = fs.readFileSync(new URL("../../frontend/nhap-hang.html", import.meta.url), "utf8");
  assert.match(html, /hang_dang_ve_id/);
  assert.match(html, /taiHangDangVeDeNhapKho/);
  assert.match(html, /Số lượng nhận không được vượt quá/);
  assert.match(html, /Nhận từ hàng đang về/);
});
