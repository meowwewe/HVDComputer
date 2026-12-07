import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
import { MAX_PRODUCT_IMAGE_BYTES } from "../src/tien-ich/anh-san-pham.js";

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
    if (this.sql.includes("SELECT id FROM san_pham WHERE id=?")) return { id: this.values[0] };
    if (this.sql.includes("SELECT id FROM bao_hanh WHERE id=?")) return { id: this.values[0] };
    if (this.sql.includes("SELECT COUNT(*) AS so_luong FROM hinh_anh WHERE san_pham_id=?")) {
      return { so_luong: this.db.images.filter(image => image.san_pham_id === this.values[0]).length };
    }
    return null;
  }
  async run() {
    if (this.db.failImageInsert && this.sql.includes("INSERT INTO hinh_anh")) {
      throw new Error("simulated D1 insert failure");
    }
    if (this.sql.includes("INSERT INTO hinh_anh")) {
      const [san_pham_id, bao_hanh_id, object_key, loai, noi_luu, kich_thuoc] = this.values;
      const id = this.db.images.length + 1;
      this.db.images.push({ id, san_pham_id, bao_hanh_id, object_key, loai, noi_luu, kich_thuoc });
      return { meta: { last_row_id: id, changes: 1 } };
    }
    return { meta: { changes: 1 } };
  }
}

class MockDB {
  constructor({ images = [], failImageInsert = false } = {}) {
    this.images = images;
    this.failImageInsert = failImageInsert;
  }
  prepare(sql) {
    return new MockStatement(this, sql);
  }
}

class MockBucket {
  constructor() {
    this.objects = new Map();
    this.deletes = [];
  }
  async put(key, value, options) {
    this.objects.set(key, { value: new Uint8Array(value), options });
  }
  async delete(key) {
    this.deletes.push(key);
    this.objects.delete(key);
  }
}

function bytesFor(mime, size = 16) {
  const data = new Uint8Array(size);
  const signature = mime === "image/webp"
    ? new TextEncoder().encode("RIFFxxxxWEBP")
    : mime === "image/jpeg"
      ? new Uint8Array([0xff, 0xd8, 0xff, 0xe0])
      : new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  data.set(signature);
  return data;
}

function setup(options = {}) {
  const DB = new MockDB(options);
  const IMAGES = new MockBucket();
  return {
    DB,
    IMAGES,
    env: { DB, IMAGES, CORS_ORIGINS: origin },
    async upload({ mime = "image/webp", data = bytesFor(mime), query = "?loai=san-pham", authenticated = true } = {}) {
      const headers = { Origin: origin, "Content-Type": mime };
      if (authenticated) headers.Cookie = "hvd_session=session";
      const request = new Request(`https://worker.test/api/hinh-anh${query}`, {
        method: "POST",
        headers,
        body: data
      });
      return worker.fetch(request, this.env);
    }
  };
}

test("chỉ lưu WebP sản phẩm hợp lệ tối đa 500 KiB vào R2 và D1", async () => {
  const context = setup();
  const response = await context.upload();
  const payload = await response.json();

  assert.equal(response.status, 201);
  assert.equal(payload.du_lieu.mime_type, "image/webp");
  assert.equal(payload.du_lieu.kich_thuoc, 16);
  assert.equal(context.DB.images.length, 1);
  assert.equal(context.DB.images[0].loai, "san-pham");
  assert.equal(context.IMAGES.objects.size, 1);
  assert.equal([...context.IMAGES.objects.values()][0].options.httpMetadata.contentType, "image/webp");
});

test("từ chối MIME sai, chữ ký WebP sai và vượt 500 KiB trước khi ghi R2", async () => {
  const wrongMime = setup();
  const jpegResponse = await wrongMime.upload({ mime: "image/jpeg", query: "?loai=san-pham" });
  assert.equal(jpegResponse.status, 415);
  assert.equal(wrongMime.IMAGES.objects.size, 0);

  const wrongSignature = setup();
  const invalidWebp = bytesFor("image/jpeg");
  const signatureResponse = await wrongSignature.upload({ mime: "image/webp", data: invalidWebp });
  assert.equal(signatureResponse.status, 415);
  assert.equal(wrongSignature.IMAGES.objects.size, 0);

  const tooLarge = setup();
  const largeResponse = await tooLarge.upload({
    data: bytesFor("image/webp", MAX_PRODUCT_IMAGE_BYTES + 1)
  });
  assert.equal(largeResponse.status, 413);
  assert.equal(tooLarge.IMAGES.objects.size, 0);
  assert.equal(tooLarge.DB.images.length, 0);
});

test("dọn đối tượng R2 nếu không ghi được metadata D1", async () => {
  const context = setup({ failImageInsert: true });
  const response = await context.upload();

  assert.equal(response.status, 500);
  assert.equal(context.IMAGES.objects.size, 0);
  assert.equal(context.IMAGES.deletes.length, 1);
});

test("giữ nguyên luồng tải JPEG ảnh bảo hành", async () => {
  const context = setup();
  const response = await context.upload({
    mime: "image/jpeg",
    query: "?loai=bao-hanh"
  });
  const payload = await response.json();

  assert.equal(response.status, 201);
  assert.equal(payload.du_lieu.mime_type, "image/jpeg");
  assert.equal(context.DB.images[0].loai, "bao-hanh");
  assert.ok([...context.IMAGES.objects.keys()][0].startsWith("bao-hanh/"));
});

test("từ chối gắn ảnh trực tiếp khi sản phẩm đã có đủ 5 ảnh", async () => {
  const images = Array.from({ length: 5 }, (_, index) => ({
    id: index + 1,
    san_pham_id: 7,
    object_key: `san-pham/old-${index}.webp`
  }));
  const context = setup({ images });
  const response = await context.upload({ query: "?loai=san-pham&san_pham_id=7" });

  assert.equal(response.status, 409);
  assert.equal(context.IMAGES.objects.size, 0);
  assert.equal(context.DB.images.length, 5);
});

test("yêu cầu phiên đăng nhập trước khi nhận ảnh", async () => {
  const context = setup();
  const response = await context.upload({ authenticated: false });

  assert.equal(response.status, 401);
  assert.equal(context.IMAGES.objects.size, 0);
});
