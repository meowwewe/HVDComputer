import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../src/index.js";
import { runInNewContext } from "node:vm";

test("quote save stays locked through refresh and edits the saved ID after refresh failure", async () => {
  const html = readFileSync(new URL("../../frontend/bao-gia.html", import.meta.url), "utf8");
  const form = {}, button = {}, messages = [], calls = [];
  let rejectRefresh, started;
  const refreshing = new Promise(resolve => { started = resolve; });
  const context = {
    document: { querySelector: selector => selector === "#form" ? form : button },
    FormData: class extends Map { constructor(){ super(); } },
    totals: () => { button.disabled = context.savingQuote; return {valid:true}; },
    quoteItems: [{danh_muc:"CPU"}], savingQuote:false, deletingQuote:false, editingQuote:null, quoteSaveKey:"retry",
    HVD_CHUNG: { soTien:Number, thongBao:(...args) => messages.push(args) },
    HVD_API: {
      post:async (_, body, key) => {
        calls.push(key);
        if(calls.length === 1) throw new Error("offline");
        return {id:13,ma:"BG13"};
      },
      put:async path => { calls.push(path); throw new Error("offline"); }
    },
    tai:() => new Promise((_, reject) => { rejectRefresh = reject; started(); })
  };
  runInNewContext(html.slice(html.indexOf('document.querySelector("#form").onsubmit='),
    html.indexOf('document.querySelector("#timLinhKien").oninput=')), context);
  const submit = () => form.onsubmit({preventDefault(){}, currentTarget:form});
  await submit();
  assert.equal(button.disabled,false);
  const pending = submit();
  await refreshing;
  assert.equal(button.disabled,true);
  await submit();
  rejectRefresh(new Error("offline"));
  await pending;
  assert.equal(button.disabled,false);
  assert.equal(messages.length,2);
  assert.match(messages[1][0], /Đã lưu báo giá BG13/);
  assert.equal(messages[1][1],false);
  await submit();
  assert.deepEqual(calls,["retry","retry","/api/bao-gia/13"]);
});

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
    if (this.sql.includes("SELECT * FROM bao_gia WHERE khoa_yeu_cau=?")) {
      return this.db.existingQuote;
    }
    return null;
  }
  async all() {
    return { results: [] };
  }
}

class MockDB {
  constructor({ existingQuote = null } = {}) {
    this.existingQuote = existingQuote;
  }
  prepare(sql) {
    return new MockStatement(this, sql);
  }
  async batch(statements) {
    this.statements = statements;
    return statements.map((statement, index) => ({
      meta: {
        changes: 1,
        last_row_id: index === 0 ? 13 : 0
      }
    }));
  }
}

function env(db) {
  return { DB: db, COOKIE_NAME:"hvd_session" };
}

function request(key, body) {
  return new Request("https://worker.test/api/bao-gia", {
    method:"POST",
    headers: {
      Cookie:"hvd_session=session",
      "Content-Type":"application/json",
      "Idempotency-Key":key
    },
    body:JSON.stringify(body)
  });
}

function quoteBody() {
  return {
    ngay:"2026-12-19",
    san_pham:[{
      ten_hang:"CPU",
      so_luong:1,
      gia_von:1000,
      gia_ban:1500,
      tinh_trang:"moi"
    }]
  };
}

test("quote save uses idempotency key and returns existing quote without a second batch", async () => {
  const db = new MockDB({
    existingQuote: {
      id:12,
      ma:"BG-12",
      tong_tien:1500,
      tong_von:1000
    }
  });
  const response = await worker.fetch(request("quote-key", quoteBody()), env(db));
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.du_lieu.da_ton_tai, true);
  assert.equal(result.du_lieu.id, 12);
  assert.equal(db.statements, undefined);
});

test("new quote save stores idempotency key and returns created quote id", async () => {
  const db = new MockDB();
  const response = await worker.fetch(request("quote-key", quoteBody()), env(db));
  const result = await response.json();

  assert.equal(response.status, 201);
  assert.equal(result.du_lieu.id, 13);
  const insert = db.statements.find(statement => statement.sql.includes("INSERT INTO bao_gia"));
  assert.match(insert.sql, /khoa_yeu_cau/);
  assert.equal(insert.values[insert.values.length-1], "quote-key");
});

test("quote page uses one save guard, idempotency key and separate refresh error", () => {
  const html = readFileSync(new URL("../../frontend/bao-gia.html", import.meta.url), "utf8");

  assert.match(html, /let quoteSaveKey=crypto\.randomUUID\(\),savingQuote=false/);
  assert.match(html, /if\(savingQuote\)return/);
  assert.match(html, /HVD_API\.post\("\/api\/bao-gia",form,quoteSaveKey\)/);
  assert.match(html, /await tai\(\{quanLyNgoai:true\}\)/);
  assert.match(html, /Đã lưu báo giá .*Chưa tải lại danh sách báo giá/);
});
