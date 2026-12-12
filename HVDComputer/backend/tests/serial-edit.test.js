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
      return {
        id: "session",
        tai_khoan_id: 17,
        trang_thai: "hoat_dong",
        vai_tro: this.db.role
      };
    }
    if (this.sql.includes("SELECT id,so_seri,trang_thai FROM linh_kien")) {
      return this.db.unit;
    }
    if (this.sql.includes("EXISTS(SELECT 1 FROM chi_tiet_don_hang")) {
      return this.db.history;
    }
    if (this.sql.includes("SELECT id FROM linh_kien WHERE so_seri=? AND id<>?")) {
      return this.db.duplicate ? { id: this.db.duplicate } : null;
    }
    if (this.sql.includes("COUNT(DISTINCT b.id)")) return { tong: 0 };
    return null;
  }
  async all() {
    this.db.executedQueries.push({ sql: this.sql, values: this.values });
    return { results: [] };
  }
}

class MockDB {
  constructor({ role = "nhan_vien", status = "san_sang", history = { da_ban: 0, co_bao_hanh: 0 }, duplicate = null } = {}) {
    this.role = role;
    this.unit = { id: 21, so_seri: "Old-Serial", trang_thai: status };
    this.history = history;
    this.duplicate = duplicate;
    this.executedQueries = [];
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
  return { DB: db, COOKIE_NAME: "hvd_session" };
}

function request(path, method = "PUT", body = {}) {
  return new Request(`https://worker.test${path}`, {
    method,
    headers: { Cookie: "hvd_session=session", "Content-Type": "application/json" },
    body: method === "GET" ? undefined : JSON.stringify(body)
  });
}

test("editing a ready serial preserves exact characters and writes an audit entry using the stable unit ID", async () => {
  const db = new MockDB();
  const response = await worker.fetch(
    request("/api/san-pham/9/ca-the/21", "PUT", { so_seri: "Ab-cD_09" }),
    env(db)
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.du_lieu.so_seri, "Ab-cD_09");
  assert.equal(result.du_lieu.can_hieu_chinh_lich_su, false);
  assert.equal(db.statements.length, 2);
  assert.deepEqual(db.statements[0].values, ["Ab-cD_09", 21, 9, "Old-Serial"]);
  assert.match(db.statements[1].sql, /INSERT INTO lich_su_sua_so_seri/);
  assert.match(db.statements[1].sql, /changes\(\)=1/);
  assert.deepEqual(db.statements[1].values, ["Old-Serial", "Ab-cD_09", 17, 21, 9, "Ab-cD_09"]);
});

test("only administrators can correct sold or warranty-linked serials", async () => {
  for (const state of [
    { status: "da_ban", history: { da_ban: 1, co_bao_hanh: 0 } },
    { status: "san_sang", history: { da_ban: 0, co_bao_hanh: 1 } }
  ]) {
    const db = new MockDB(state);
    const response = await worker.fetch(
      request("/api/san-pham/9/ca-the/21", "PUT", { so_seri: "Corrected-Serial" }),
      env(db)
    );

    assert.equal(response.status, 403);
    assert.equal(db.statements, undefined);
  }
});

test("administrator serial correction is audited without updating transaction snapshots", async () => {
  const db = new MockDB({
    role: "quan_tri",
    status: "da_ban",
    history: { da_ban: 1, co_bao_hanh: 1 }
  });
  const response = await worker.fetch(
    request("/api/san-pham/9/ca-the/21", "PUT", { so_seri: "Corrected-Serial" }),
    env(db)
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.du_lieu.can_hieu_chinh_lich_su, true);
  assert.equal(db.statements.length, 2);
  assert.match(db.statements[0].sql, /UPDATE linh_kien SET so_seri/);
  assert.doesNotMatch(db.statements[0].sql, /chi_tiet_don_hang|bao_hanh/);
  assert.match(db.statements[1].sql, /lich_su_sua_so_seri/);
});

test("duplicate serials are rejected before update or audit", async () => {
  const db = new MockDB({ duplicate: 22 });
  const response = await worker.fetch(
    request("/api/san-pham/9/ca-the/21", "PUT", { so_seri: "Taken-Serial" }),
    env(db)
  );

  assert.equal(response.status, 409);
  assert.equal(db.statements, undefined);
});

test("unchanged serials do not create audit records", async () => {
  const db = new MockDB();
  const response = await worker.fetch(
    request("/api/san-pham/9/ca-the/21", "PUT", { so_seri: "Old-Serial" }),
    env(db)
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.du_lieu.so_seri, "Old-Serial");
  assert.equal(db.statements, undefined);
});

test("blank serials are normalized to NULL and can be added or removed", async () => {
  const db = new MockDB();
  const response = await worker.fetch(
    request("/api/san-pham/9/ca-the/21", "PUT", { so_seri: "   " }),
    env(db)
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.du_lieu.so_seri, null);
  assert.equal(db.statements.length, 2);
  assert.deepEqual(db.statements[0].values, [null, 21, 9, "Old-Serial"]);
  assert.deepEqual(db.statements[1].values, ["Old-Serial", null, 17, 21, 9, null]);
});

test("concurrent serial changes return conflict without claiming success", async () => {
  const db = new MockDB();
  db.batch = async statements => {
    db.statements = statements;
    return statements.map(() => ({ meta: { changes: 0 } }));
  };
  const response = await worker.fetch(
    request("/api/san-pham/9/ca-the/21", "PUT", { so_seri: "Corrected-Serial" }),
    env(db)
  );

  assert.equal(response.status, 409);
  assert.equal(db.statements.length, 2);
});

test("warranty search matches both the original snapshot and the corrected current serial", async () => {
  const db = new MockDB();
  const response = await worker.fetch(
    request("/api/bao-hanh?q=Corrected-Serial&tieu_chi=so_seri", "GET"),
    env(db)
  );
  const result = await response.json();
  const query = db.executedQueries.find(item => item.sql.includes("FROM bao_hanh b"));

  assert.equal(response.status, 200);
  assert.equal(result.du_lieu.du_lieu.length, 0);
  assert.match(query.sql, /l\.so_seri=\?/);
  assert.match(query.sql, /c\.so_seri_luc_ban/);
  assert.ok(query.values.includes("Corrected-Serial"));
});
