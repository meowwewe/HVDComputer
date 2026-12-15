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
    if (this.sql.includes("FROM hang_dang_ve h WHERE h.id=?")) {
      return this.db.incomingBatch;
    }
    if (this.sql.includes("SELECT * FROM bao_gia WHERE id=?")) {
      return { id: 3, ma:"BG-3", don_hang_id:null, khach_hang_id:null, ten_khach:null, dien_thoai:null, giam_gia:0, phi_lap_rap:0, phi_van_chuyen:0 };
    }
    return null;
  }
  async all() {
    if (this.sql.includes("SELECT * FROM chi_tiet_bao_gia WHERE bao_gia_id=?")) {
      return { results: this.db.quoteLines };
    }
    return { results: [] };
  }
}

class MockDB {
  constructor({ batch = null, quoteLines = [] } = {}) {
    this.incomingBatch = batch;
    this.quoteLines = quoteLines;
  }
  prepare(sql) {
    return new MockStatement(this, sql);
  }
  async batch(statements) {
    this.statements = statements;
    return statements.map(() => ({ meta: { changes: 1 } }));
  }
}

function env(db) {
  return { DB: db, COOKIE_NAME:"hvd_session" };
}

function request(path, method = "POST", body = {}) {
  return new Request(`https://worker.test${path}`, {
    method,
    headers: { Cookie:"hvd_session=session", "Content-Type":"application/json" },
    body: method === "GET" ? undefined : JSON.stringify(body)
  });
}

function incomingLine(overrides = {}) {
  return {
    san_pham_id: 7,
    ten_hang: "CPU",
    so_luong: 3,
    gia_von: 100,
    gia_ban: 150,
    bao_hanh_thang: 12,
    tinh_trang: "moi",
    nguon_ton: "hang_dang_ve",
    hang_dang_ve_id: 9,
    gia_nhap_du_kien: 100,
    gia_ban_du_kien: 150,
    ...overrides
  };
}

test("incoming quote line validates selected batch and stores source snapshot", async () => {
  const db = new MockDB({
    batch: {
      id:9,
      san_pham_id:7,
      gia_nhap_du_kien:100,
      gia_ban_du_kien:150,
      ngay_du_kien:"2026-12-20",
      so_luong_dang_ve:7,
      trang_thai:"dang_ve"
    }
  });
  const response = await worker.fetch(
    request("/api/bao-gia", "POST", {
      ngay:"2026-12-15",
      san_pham:[incomingLine()]
    }),
    env(db)
  );
  const result = await response.json();

  assert.equal(response.status, 201);
  assert.equal(result.du_lieu.tong_tien, 450);
  const quoteLine = db.statements.find(statement => statement.sql.includes("INSERT INTO chi_tiet_bao_gia"));
  assert.match(quoteLine.sql, /nguon_ton,hang_dang_ve_id/);
  assert.ok(quoteLine.values.includes("hang_dang_ve"));
  assert.ok(quoteLine.values.includes(9));
  assert.ok(quoteLine.values.includes("2026-12-20"));
});

test("incoming quote rejects quantity above remaining batch", async () => {
  const db = new MockDB({
    batch: {
      id:9,
      san_pham_id:7,
      gia_nhap_du_kien:100,
      gia_ban_du_kien:150,
      ngay_du_kien:"2026-12-20",
      so_luong_dang_ve:2,
      trang_thai:"dang_ve"
    }
  });
  const response = await worker.fetch(
    request("/api/bao-gia", "POST", {
      ngay:"2026-12-15",
      san_pham:[incomingLine()]
    }),
    env(db)
  );

  assert.equal(response.status, 409);
  assert.equal(db.statements, undefined);
});

test("incoming quote rejects price that does not match selected batch", async () => {
  const db = new MockDB({
    batch: {
      id:9,
      san_pham_id:7,
      gia_nhap_du_kien:100,
      gia_ban_du_kien:150,
      ngay_du_kien:"2026-12-20",
      so_luong_dang_ve:7,
      trang_thai:"dang_ve"
    }
  });
  const response = await worker.fetch(
    request("/api/bao-gia", "POST", {
      ngay:"2026-12-15",
      san_pham:[incomingLine({ gia_ban:151, gia_ban_du_kien:151 })]
    }),
    env(db)
  );

  assert.equal(response.status, 409);
  assert.equal(db.statements, undefined);
});

test("incoming quote rejects blank expected prices", async () => {
  const db = new MockDB({
    batch: {
      id:9,
      san_pham_id:7,
      gia_nhap_du_kien:100,
      gia_ban_du_kien:150,
      ngay_du_kien:"2026-12-20",
      so_luong_dang_ve:7,
      trang_thai:"dang_ve"
    }
  });
  const response = await worker.fetch(
    request("/api/bao-gia", "POST", {
      ngay:"2026-12-15",
      san_pham:[incomingLine({ gia_ban:"", gia_ban_du_kien:"" })]
    }),
    env(db)
  );

  assert.equal(response.status, 409);
  assert.equal(db.statements, undefined);
});

test("quote transfer rejects incoming-stock lines", async () => {
  const db = new MockDB({
    quoteLines: [{
      san_pham_id:7,
      nguon_ton:"hang_dang_ve",
      so_luong:1,
      gia_von:100,
      gia_ban:150,
      tinh_trang:"moi"
    }]
  });
  const response = await worker.fetch(
    request("/api/bao-gia/3/chuyen-don", "POST", {}),
    env(db)
  );

  assert.equal(response.status, 409);
  assert.match(await response.text(), /hàng đang về/);
});

test("Build PC source contains availability filter and incoming batch selection", () => {
  const html = fs.readFileSync(new URL("../../frontend/bao-gia.html", import.meta.url), "utf8");
  assert.match(html, /id="filterAvailability"/);
  assert.match(html, /data-select-incoming/);
  assert.match(html, /Cấu hình có hàng đang về/);
  assert.match(html, /ngay_du_kien_luc_bao_gia/);
  assert.match(html, /kiemTraGiaHangDangVe/);
  assert.match(html, /data-update-incoming-price/);
});
