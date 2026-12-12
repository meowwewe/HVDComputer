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
      return {
        id: "session",
        tai_khoan_id: 1,
        trang_thai: "hoat_dong",
        vai_tro: "quan_tri"
      };
    }
    if (this.sql.includes("SELECT s.id,s.trang_thai,s.ton_kho")) {
      return this.db.existing;
    }
    return null;
  }
  async all() {
    if (this.sql.includes("FROM ton_kho_lo") && this.sql.includes("ORDER BY ngay_nhap,id")) {
      return { results: this.db.lots };
    }
    if (this.sql.includes("SELECT id,object_key FROM hinh_anh")) {
      return { results: [] };
    }
    return { results: [] };
  }
  async run() {
    this.db.statements = [this];
    return { meta: { changes: 1 } };
  }
}

class MockDB {
  constructor({ stock = 10, serialCount = 0, totalUnits = serialCount, lots = [] } = {}) {
    this.existing = {
      id: 7,
      trang_thai: "dang_ban",
      ton_kho: stock,
      gia_nhap: 100,
      bao_hanh_thang: 12,
      tinh_trang: "moi",
      ngoai_hinh: "giữ nguyên",
      tong_ca_the: totalUnits,
      so_ca_the: serialCount,
      ton_lo: stock
    };
    this.lots = lots;
  }
  prepare(sql) {
    return new MockStatement(this, sql);
  }
  async batch(statements) {
    this.statements = statements;
    return statements.map(() => ({ meta: { changes: 1 } }));
  }
}

function request(stock) {
  return new Request("https://worker.test/api/san-pham/7", {
    method: "PUT",
    headers: { Cookie: "hvd_session=session", "Content-Type": "application/json" },
    body: JSON.stringify({
      ten: "CPU",
      tinh_trang: "moi",
      gia_ban: 200,
      bao_hanh_thang: 12,
      ton_kho: stock
    })
  });
}

function env(db) {
  return { DB: db, COOKIE_NAME: "hvd_session", IMAGES: { head() { return null; } } };
}

test("stock increase creates an adjustment lot and an inventory history entry", async () => {
  const db = new MockDB();
  const response = await worker.fetch(request(12), env(db));
  assert.equal(response.status, 200);
  assert.equal(db.statements.length, 4);
  assert.match(db.statements[0].sql, /UPDATE san_pham SET ton_kho=\?/);
  assert.deepEqual(db.statements[0].values, [12, 7, 10]);
  assert.match(db.statements[2].sql, /INSERT INTO lich_su_ton/);
  assert.deepEqual(db.statements[2].values, [7, 2, 12, "moi"]);
  const lotInsert = db.statements.find(statement => statement.sql.includes("INSERT INTO ton_kho_lo"));
  assert.deepEqual(lotInsert.values, [7, 2, 2, 100, 12, "moi", "moi", 7, 12]);
  assert.doesNotMatch(lotInsert.sql, /phieu_nhap_id/);
  assert.ok(db.statements.every(statement => !/don_hang|chi_tiet_don_hang/.test(statement.sql)));
});

test("stock decrease updates existing lots in FIFO order and records before/after", async () => {
  const db = new MockDB({
    lots: [{ id: 1, so_luong_con_lai: 6 }, { id: 2, so_luong_con_lai: 4 }]
  });
  const response = await worker.fetch(request(7), env(db));
  assert.equal(response.status, 200);
  assert.equal(db.statements.length, 4);
  const lotUpdates = db.statements.filter(statement => statement.sql.includes("UPDATE ton_kho_lo"));
  assert.equal(lotUpdates.length, 1);
  assert.deepEqual(lotUpdates[0].values, [3, 1, 7, 6, 7, 7]);
  assert.match(db.statements[2].sql, /INSERT INTO lich_su_ton/);
  assert.deepEqual(db.statements[2].values, [7, -3, 7, "moi"]);
});

test("stock can be updated to zero and clears all lot quantities", async () => {
  const db = new MockDB({
    lots: [{ id: 1, so_luong_con_lai: 6 }, { id: 2, so_luong_con_lai: 4 }]
  });
  const response = await worker.fetch(request(0), env(db));
  assert.equal(response.status, 200);
  assert.equal(db.statements.length, 5);
  const lotUpdates = db.statements.filter(statement => statement.sql.includes("UPDATE ton_kho_lo"));
  assert.deepEqual(lotUpdates.map(statement => statement.values), [
    [0, 1, 7, 6, 7, 0],
    [0, 2, 7, 4, 7, 0]
  ]);
  assert.deepEqual(db.statements[2].values, [7, -10, 0, "moi"]);
});

test("stock update rejects negative and fractional values before database writes", async () => {
  for (const stock of [-1, 1.5, ""]) {
    const db = new MockDB();
    const response = await worker.fetch(request(stock), env(db));
    assert.equal(response.status, 400);
    assert.equal(db.statements, undefined);
  }
});

test("stock update rejects mismatched lot totals before database writes", async () => {
  const db = new MockDB();
  db.existing.ton_lo = 8;
  const response = await worker.fetch(request(12), env(db));
  assert.equal(response.status, 409);
  assert.equal(db.statements, undefined);
});

test("serial-managed products can only sync stock to the actual unit count", async () => {
  const db = new MockDB({ stock: 10, serialCount: 5 });
  const response = await worker.fetch(request(5), env(db));
  assert.equal(response.status, 200);
  assert.equal(db.statements.length, 3);
  assert.ok(db.statements.every(statement => !statement.sql.includes("ton_kho_lo")));

  const invalidDb = new MockDB({ stock: 10, serialCount: 5 });
  const invalidResponse = await worker.fetch(request(6), env(invalidDb));
  assert.equal(invalidResponse.status, 400);
  assert.equal(invalidDb.statements, undefined);
});

test("sold serial units do not inflate available stock", async () => {
  const db = new MockDB({ stock: 1, serialCount: 0, totalUnits: 1 });
  const response = await worker.fetch(request(0), env(db));
  assert.equal(response.status, 200);
  assert.equal(db.statements.length, 3);
  assert.deepEqual(db.statements[0].values, [0, 7, 1]);
  assert.ok(db.statements.every(statement => !statement.sql.includes("ton_kho_lo")));
});

test("serial-managed product edit syncs mismatched stock even when the field is omitted", async () => {
  const db = new MockDB({ stock: 10, serialCount: 5 });
  const response = await worker.fetch(request(undefined), env(db));
  assert.equal(response.status, 200);
  assert.equal(db.statements.length, 3);
  assert.deepEqual(db.statements[0].values, [5, 7, 10]);
  assert.deepEqual(db.statements[2].values, [7, -5, 5, "moi"]);
});

test("product edit preserves stored exterior data when the field is omitted", async () => {
  const db = new MockDB();
  const response = await worker.fetch(request(10), env(db));
  assert.equal(response.status, 200);
  const update = db.statements.find(statement => statement.sql.includes("UPDATE san_pham SET ten=?"));
  assert.match(update.sql, /ngoai_hinh=COALESCE\(\?,ngoai_hinh\)/);
  assert.equal(update.values[6], null);
});

test("product edit form exposes stock and removes the exterior field", () => {
  const html = fs.readFileSync(new URL("../../frontend/san-pham.html", import.meta.url), "utf8");
  assert.match(html, /name="ton_kho" type="number" min="0" step="1" required/);
  assert.doesNotMatch(html, /name="ngoai_hinh"/);
  assert.doesNotMatch(html, /Sê-ri \(Serial\)<input[^>]*required/);
});
