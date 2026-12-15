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
        vai_tro: this.db.role
      };
    }
    if (this.sql.includes("SELECT id FROM san_pham WHERE id=?")) {
      return this.db.productExists ? { id: this.values[0] } : null;
    }
    if (this.sql.includes("SELECT id FROM hang_dang_ve WHERE khoa_yeu_cau=?")) {
      return this.db.existingKey ? { id: 5 } : null;
    }
    if (this.sql.includes("FROM hang_dang_ve WHERE id=?") ||
        this.sql.includes("FROM hang_dang_ve h")) {
      return this.db.incoming;
    }
    if (this.sql.includes("SELECT COUNT(*) AS tong FROM hang_dang_ve")) {
      return { tong: this.db.activeIncoming };
    }
    if (this.sql.includes("d.ten AS danh_muc")) {
      return this.db.productDetail;
    }
    if (this.sql.includes("SELECT id FROM danh_muc")) {
      return { id: this.values[0] };
    }
    if (this.sql.includes("SELECT id FROM hinh_anh WHERE object_key=?")) {
      return { id: 1 };
    }
    return null;
  }
  async all() {
    if (this.sql.includes("SELECT ma,ten,thuong_hieu FROM san_pham")) {
      return { results: this.db.candidates };
    }
    if (this.sql.includes("FROM hang_dang_ve h")) {
      this.db.listQuery = { sql: this.sql, values: this.values };
      return { results: this.db.listRows };
    }
    return { results: [] };
  }
  async run() {
    this.db.runs.push({ sql: this.sql, values: this.values });
    if (this.sql.includes("UPDATE hang_dang_ve SET so_luong_du_kien=?")) {
      const [quantity,cost,sale,arrival,status,note,id] = this.values;
      Object.assign(this.db.incoming, {
        so_luong_du_kien: quantity,
        gia_nhap_du_kien: cost,
        gia_ban_du_kien: sale,
        ngay_du_kien: arrival,
        trang_thai: status,
        ghi_chu: note
      });
    } else if (this.sql.includes("UPDATE hang_dang_ve SET trang_thai='da_huy'")) {
      this.db.incoming.trang_thai = "da_huy";
    }
    return { meta: { changes: this.db.runChanges } };
  }
}

class MockDB {
  constructor({
    role = "quan_tri",
    productExists = true,
    incoming = null,
    activeIncoming = 0,
    candidates = [],
    listRows = [],
    productDetail = null,
    runChanges = 1
  } = {}) {
    this.role = role;
    this.productExists = productExists;
    this.incoming = incoming;
    this.activeIncoming = activeIncoming;
    this.productDetail = productDetail;
    this.candidates = candidates;
    this.listRows = listRows;
    this.runChanges = runChanges;
    this.runs = [];
  }
  prepare(sql) {
    return new MockStatement(this, sql);
  }
  async batch(statements) {
    this.batchStatements = statements;
    return statements.map((statement, index) => ({
      meta: {
        changes: 1,
        last_row_id: statement.sql.includes("INSERT INTO san_pham") ? 8 :
          statement.sql.includes("INSERT INTO hang_dang_ve") ? 9 : 0
      }
    }));
  }
}

function env(db) {
  return { DB: db, COOKIE_NAME: "hvd_session" };
}

function request(path, method = "GET", body) {
  return new Request(`https://worker.test${path}`, {
    method,
    headers: {
      Cookie: "hvd_session=session",
      "Content-Type": "application/json",
      ...(body?.khoa_yeu_cau ? { "Idempotency-Key": body.khoa_yeu_cau } : {})
    },
    body: method === "GET" ? undefined : JSON.stringify(body)
  });
}

test("create incoming stock for an existing product", async () => {
  const db = new MockDB();
  const response = await worker.fetch(
    request("/api/hang-dang-ve", "POST", {
      san_pham_id: 7,
      so_luong_du_kien: 10,
      gia_nhap_du_kien: 100,
      gia_ban_du_kien: 150,
      ngay_du_kien: "2026-12-20",
      ghi_chu: "Đợt test"
    }),
    env(db)
  );
  const result = await response.json();

  assert.equal(response.status, 201);
  assert.equal(result.du_lieu.id, 9);
  assert.equal(db.batchStatements.length, 1);
  assert.match(db.batchStatements[0].sql, /INSERT INTO hang_dang_ve/);
  assert.deepEqual(db.batchStatements[0].values, [7,10,100,150,"2026-12-20","Đợt test",null]);
});

test("create incoming stock rejects blank prices but accepts zero", async () => {
  const blank = new MockDB();
  const blankResponse = await worker.fetch(
    request("/api/hang-dang-ve", "POST", {
      san_pham_id: 7,
      so_luong_du_kien: 10,
      gia_nhap_du_kien: "",
      gia_ban_du_kien: 150
    }),
    env(blank)
  );
  assert.equal(blankResponse.status, 400);
  assert.equal(blank.batchStatements, undefined);

  const zero = new MockDB();
  const zeroResponse = await worker.fetch(
    request("/api/hang-dang-ve", "POST", {
      san_pham_id: 7,
      so_luong_du_kien: 10,
      gia_nhap_du_kien: 0,
      gia_ban_du_kien: 0
    }),
    env(zero)
  );
  assert.equal(zeroResponse.status, 201);
  assert.deepEqual(zero.batchStatements[0].values, [7,10,0,0,null,null,null]);
});

test("create incoming stock for a new product atomically and keep stock zero", async () => {
  const db = new MockDB();
  const response = await worker.fetch(
    request("/api/hang-dang-ve", "POST", {
      san_pham_moi: {
        ten: "CPU mới",
        danh_muc_id: 1,
        thuong_hieu: "Brand",
        tinh_trang: "moi",
        bao_hanh_thang: 12,
        ghi_chu: "Sản phẩm mới",
        anh_object_keys: []
      },
      so_luong_du_kien: 5,
      gia_nhap_du_kien: 100,
      gia_ban_du_kien: 180
    }),
    env(db)
  );
  const result = await response.json();

  assert.equal(response.status, 201);
  assert.equal(result.du_lieu.san_pham_id, 8);
  assert.equal(db.batchStatements.length, 3);
  assert.match(db.batchStatements[1].sql, /INSERT INTO san_pham/);
  assert.match(db.batchStatements[1].sql, /ton_kho,ton_toi_thieu,gia_nhap/);
  assert.match(db.batchStatements[2].sql, /INSERT INTO hang_dang_ve/);
});

test("reject duplicate new products by normalized name and brand", async () => {
  const db = new MockDB({
    candidates: [{ ma: "SP00001", ten: "CPU Mới", thuong_hieu: "Brand" }]
  });
  const response = await worker.fetch(
    request("/api/hang-dang-ve", "POST", {
      san_pham_moi: {
        ten: "CPU moi",
        danh_muc_id: 1,
        thuong_hieu: "brand",
        tinh_trang: "moi",
        bao_hanh_thang: 12
      },
      so_luong_du_kien: 5,
      gia_nhap_du_kien: 100,
      gia_ban_du_kien: 180
    }),
    env(db)
  );

  assert.equal(response.status, 409);
  assert.equal(db.batchStatements, undefined);
});

test("edit incoming stock rejects quantity below received and accepts valid update", async () => {
  const db = new MockDB({
    incoming: {
      id: 9,
      san_pham_id: 7,
      so_luong_du_kien: 10,
      so_luong_da_nhan: 3,
      gia_nhap_du_kien: 100,
      gia_ban_du_kien: 150,
      ngay_du_kien: null,
      trang_thai: "da_nhan_mot_phan",
      ghi_chu: null
    }
  });
  const invalid = await worker.fetch(
    request("/api/hang-dang-ve/9", "PUT", { so_luong_du_kien: 2 }),
    env(db)
  );
  assert.equal(invalid.status, 400);
  assert.equal(db.runs.length, 0);

  const valid = await worker.fetch(
    request("/api/hang-dang-ve/9", "PUT", {
      so_luong_du_kien: 12,
      gia_nhap_du_kien: 110,
      gia_ban_du_kien: 170
    }),
    env(db)
  );
  assert.equal(valid.status, 200);
  assert.match(db.runs[0].sql, /UPDATE hang_dang_ve SET/);
  assert.deepEqual(db.runs[0].values, [12,110,170,null,"da_nhan_mot_phan",null,9,3,"da_nhan_mot_phan"]);

  const readback = await worker.fetch(request("/api/hang-dang-ve/9"), env(db));
  const readbackResult = await readback.json();
  assert.equal(readback.status, 200);
  assert.equal(readbackResult.du_lieu.gia_nhap_du_kien, 110);
  assert.equal(readbackResult.du_lieu.gia_ban_du_kien, 170);
});

test("edit incoming stock rejects blank prices but accepts zero", async () => {
  const blank = new MockDB({
    incoming: {
      id: 9,
      san_pham_id: 7,
      so_luong_du_kien: 10,
      so_luong_da_nhan: 3,
      gia_nhap_du_kien: 100,
      gia_ban_du_kien: 150,
      ngay_du_kien: null,
      trang_thai: "da_nhan_mot_phan",
      ghi_chu: null
    }
  });
  const blankResponse = await worker.fetch(
    request("/api/hang-dang-ve/9", "PUT", { gia_nhap_du_kien: "" }),
    env(blank)
  );
  assert.equal(blankResponse.status, 400);
  assert.equal(blank.runs.length, 0);

  const zero = new MockDB({
    incoming: {
      id: 9,
      san_pham_id: 7,
      so_luong_du_kien: 10,
      so_luong_da_nhan: 3,
      gia_nhap_du_kien: 100,
      gia_ban_du_kien: 150,
      ngay_du_kien: null,
      trang_thai: "da_nhan_mot_phan",
      ghi_chu: null
    }
  });
  const zeroResponse = await worker.fetch(
    request("/api/hang-dang-ve/9", "PUT", { gia_nhap_du_kien: 0 }),
    env(zero)
  );
  assert.equal(zeroResponse.status, 200);
  assert.equal(zero.incoming.gia_nhap_du_kien, 0);
});

test("cancel incoming stock keeps received quantity and does not reverse it", async () => {
  const db = new MockDB({
    incoming: {
      id: 9,
      so_luong_da_nhan: 3,
      trang_thai: "da_nhan_mot_phan"
    }
  });
  const response = await worker.fetch(request("/api/hang-dang-ve/9", "DELETE"), env(db));
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.du_lieu.da_nhan, 3);
  assert.match(db.runs[0].sql, /trang_thai='da_huy'/);
  assert.deepEqual(db.runs[0].values, [9,3,"da_nhan_mot_phan"]);
});

test("incoming stock list supports status and product filters", async () => {
  const db = new MockDB({ listRows: [] });
  const response = await worker.fetch(
    request("/api/hang-dang-ve?q=CPU&san_pham_id=7&trang_thai=dang_ve&kich_thuoc=20&trang=1"),
    env(db)
  );

  assert.equal(response.status, 200);
  assert.match(db.listQuery.sql, /h\.san_pham_id=\?/);
  assert.match(db.listQuery.sql, /h\.trang_thai=\?/);
  assert.ok(db.listQuery.values.includes(7));
  assert.ok(db.listQuery.values.includes("dang_ve"));
});

test("product deletion is blocked while an active incoming batch exists", async () => {
  const db = new MockDB({
    activeIncoming: 1,
    productDetail: {
      id: 7,
      ma: "SP00007",
      ten: "CPU",
      tinh_trang: "moi",
      danh_muc: "CPU"
    }
  });
  const response = await worker.fetch(request("/api/san-pham/7", "DELETE"), env(db));
  const result = await response.json();

  assert.equal(response.status, 409);
  assert.match(result.thong_bao, /đang có đợt hàng đang về/);
  assert.equal(db.batchStatements, undefined);
});

test("incoming stock UI source contains required controls and no sidebar item", () => {
  const html = fs.readFileSync(new URL("../../frontend/san-pham.html", import.meta.url), "utf8");
  assert.match(html, /\+ Thêm hàng đang về/);
  assert.match(html, /name="so_luong_du_kien" type="number" min="1" step="1" required/);
  assert.match(html, /name="gia_nhap_du_kien"/);
  assert.match(html, /name="gia_ban_du_kien"/);
  assert.match(html, /await Promise\.all\(\[tai\(\),taiThongKe\(\),taiHangDangVe\(\)\]\)/);
  assert.match(html, /if\(!costRaw\|\|!saleRaw/);
  assert.match(html, /name="ngay_du_kien" type="date"/);
  assert.doesNotMatch(html, /Hàng đang về.*Sidebar|sidebar.*Hàng đang về/i);
});
