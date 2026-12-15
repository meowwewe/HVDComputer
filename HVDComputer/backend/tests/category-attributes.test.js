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
    return null;
  }
  async all() {
    this.db.executed.push({ sql: this.sql, values: this.values });
    return { results: [] };
  }
  async run() {
    this.db.executed.push({ sql: this.sql, values: this.values });
    return { meta: { changes: 1 } };
  }
}

class MockDB {
  constructor() {
    this.executed = [];
  }
  prepare(sql) {
    return new MockStatement(this, sql);
  }
}

function request(path, method, body) {
  return new Request(`https://worker.test${path}`, {
    method,
    headers: { Cookie: "hvd_session=session", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

function env(db) {
  return { DB: db, COOKIE_NAME: "hvd_session" };
}

test("category API does not require or overwrite technical attributes", async () => {
  const db = new MockDB();
  const createResponse = await worker.fetch(
    request("/api/danh-muc", "POST", {
      ten: "CPU",
      thu_tu: 0,
      trang_thai: "dang_su_dung",
      thuoc_tinh: ["socket"]
    }),
    env(db)
  );
  assert.equal(createResponse.status, 201);
  const create = db.executed.find(item => item.sql.includes("INSERT INTO danh_muc"));
  assert.doesNotMatch(create.sql, /thuoc_tinh/);
  assert.deepEqual(create.values, ["CPU", 0, "dang_su_dung"]);

  const updateResponse = await worker.fetch(
    request("/api/danh-muc/4", "PUT", {
      ten: "CPU mới",
      thu_tu: 1,
      trang_thai: "dang_su_dung",
      thuoc_tinh: ["socket mới"]
    }),
    env(db)
  );
  assert.equal(updateResponse.status, 200);
  const update = db.executed.find(item => item.sql.includes("UPDATE danh_muc SET"));
  assert.doesNotMatch(update.sql, /thuoc_tinh/);
  assert.deepEqual(update.values, ["CPU mới", 1, "dang_su_dung", 4]);
});

test("category API response no longer exposes technical attributes", async () => {
  const db = new MockDB();
  const response = await worker.fetch(request("/api/danh-muc?q=", "GET"), env(db));
  assert.equal(response.status, 200);
  const query = db.executed.find(item => item.sql.includes("FROM danh_muc d"));
  assert.doesNotMatch(query.sql, /thuoc_tinh/);
  assert.match(query.sql, /so_luong_dang_ve/);
});

test("category form no longer renders technical attributes", () => {
  const html = fs.readFileSync(new URL("../../frontend/danh-muc.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /Thuộc tính kỹ thuật|name="thuoc_tinh"|x\.thuoc_tinh/);
});
