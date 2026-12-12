import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const origin = "https://admin.test";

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
      return { id: "session", tai_khoan_id: 1, trang_thai: "hoat_dong" };
    }
    if (this.sql.includes("SELECT id,trang_thai FROM san_pham WHERE id=?")) {
      return { id: this.values[0], trang_thai: "dang_ban" };
    }
    if (this.sql.includes("SELECT s.id,s.trang_thai,s.ton_kho")) {
      return {
        id: this.values[0],
        trang_thai: "dang_ban",
        ton_kho: 0,
        gia_nhap: 0,
        bao_hanh_thang: 0,
        tinh_trang: "moi",
        ngoai_hinh: null,
        tong_ca_the: 0,
        so_ca_the: 0,
        ton_lo: 0
      };
    }
    if (this.sql.includes("SELECT id FROM hinh_anh WHERE object_key=? LIMIT 1")) {
      return this.db.images.find(image => image.object_key === this.values[0]) || null;
    }
    return null;
  }
  async all() {
    if (this.sql.includes("SELECT id,object_key FROM hinh_anh WHERE san_pham_id=?")) {
      return { results: this.db.images.filter(image => image.san_pham_id === this.values[0]) };
    }
    if (this.sql.includes("FROM hinh_anh WHERE id IN")) {
      const ids = new Set(this.values);
      return { results: this.db.images.filter(image => ids.has(image.id)) };
    }
    return { results: [] };
  }
}

class MockDB {
  constructor(images, failBatch = false) {
    this.images = images;
    this.failBatch = failBatch;
  }
  prepare(sql) {
    return new MockStatement(this, sql);
  }
  async batch(statements) {
    if (this.failBatch) throw new Error("simulated D1 batch failure");
    const results = [];
    for (const statement of statements) {
      if (statement.sql.includes("UPDATE san_pham SET ten=?")) {
        results.push({ meta: { changes: 1 } });
      } else if (statement.sql.includes("UPDATE hinh_anh SET san_pham_id=?")) {
        const ids = statement.values.slice(1, 1 + (statement.sql.match(/\?/g).length - 6) / 2);
        let changes = 0;
        for (const image of this.images) {
          if (ids.includes(image.id) && image.san_pham_id == null && image.bao_hanh_id == null) {
            image.san_pham_id = statement.values[0];
            changes++;
          }
        }
        results.push({ meta: { changes } });
      } else if (statement.sql.includes("DELETE FROM hinh_anh WHERE id IN")) {
        const count = (statement.sql.match(/id IN \(([^)]+)\)/) || [null, ""])[1].split(",").length;
        const ids = new Set(statement.values.slice(0, count));
        const before = this.images.length;
        this.images = this.images.filter(image => !(ids.has(image.id) && image.san_pham_id === statement.values[count]));
        results.push({ meta: { changes: before - this.images.length } });
      } else {
        results.push({ meta: { changes: 0 } });
      }
    }
    return results;
  }
}

class MockBucket {
  constructor(keys) {
    this.objects = new Map(keys.map(key => [key, { size: 100, httpMetadata: { contentType: "image/webp" } }]));
    this.deleted = [];
  }
  async head(key) {
    return this.objects.get(key) || null;
  }
  async delete(key) {
    this.deleted.push(key);
    this.objects.delete(key);
  }
}

function createImages() {
  return [
    ...Array.from({ length: 5 }, (_, index) => ({
      id: index + 1,
      san_pham_id: 7,
      bao_hanh_id: null,
      object_key: `san-pham/old-${index + 1}.webp`,
      loai: "san-pham",
      noi_luu: "r2",
      kich_thuoc: 100
    })),
    {
      id: 6,
      san_pham_id: null,
      bao_hanh_id: null,
      object_key: "san-pham/new.webp",
      loai: "san-pham",
      noi_luu: "r2",
      kich_thuoc: 100
    }
  ];
}

function createRequest() {
  return new Request("https://worker.test/api/san-pham/7", {
    method: "PUT",
    headers: {
      Origin: origin,
      Cookie: "hvd_session=session",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      ten: "Laptop",
      tinh_trang: "moi",
      gia_ban: 100,
      bao_hanh_thang: 12,
      hinh_anh_them: [6],
      hinh_anh_go: [5]
    })
  });
}

function createEnv({ failBatch = false } = {}) {
  const images = createImages();
  const DB = new MockDB(images, failBatch);
  const IMAGES = new MockBucket(images.map(image => image.object_key));
  return { DB, IMAGES, env: { DB, IMAGES, CORS_ORIGINS: origin } };
}

test("thay ảnh khi đủ 5 ảnh: gắn ảnh mới, gỡ ảnh cũ rồi dọn R2", async () => {
  const context = createEnv();
  const response = await worker.fetch(createRequest(), context.env);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.du_lieu.da_cap_nhat, true);
  assert.equal(context.DB.images.filter(image => image.san_pham_id === 7).length, 5);
  assert.equal(context.DB.images.some(image => image.id === 5), false);
  assert.equal(context.DB.images.find(image => image.id === 6).san_pham_id, 7);
  assert.deepEqual(context.IMAGES.deleted, ["san-pham/old-5.webp"]);
  assert.equal(context.IMAGES.objects.has("san-pham/new.webp"), true);
});

test("không xóa ảnh cũ khỏi R2 nếu batch cập nhật D1 thất bại", async () => {
  const context = createEnv({ failBatch: true });
  const response = await worker.fetch(createRequest(), context.env);

  assert.equal(response.status, 500);
  assert.deepEqual(context.IMAGES.deleted, []);
  assert.equal(context.IMAGES.objects.has("san-pham/old-5.webp"), true);
  assert.equal(context.DB.images.find(image => image.id === 5).san_pham_id, 7);
  assert.equal(context.DB.images.find(image => image.id === 6).san_pham_id, null);
});
