import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { File } from "node:buffer";
import vm from "node:vm";

const source = readFileSync(new URL("../../frontend/js/anh-san-pham.js", import.meta.url), "utf8");
const MAX_INPUT_BYTES = 10 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 500 * 1024;

function createHarness({
  width = 2400,
  height = 1600,
  outputFactory = () => new Blob([new Uint8Array(100)], { type: "image/webp" })
} = {}) {
  const calls = [];
  let decodeCalls = 0;
  const window = {};
  const sandbox = {
    File,
    Blob,
    Uint8Array,
    String,
    Error,
    Promise,
    URL,
    window,
    createImageBitmap: async (_file, options) => {
      decodeCalls++;
      calls.push({ type: "decode", options });
      return { width, height, close() {} };
    },
    document: {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({ drawImage() {} }),
        toBlob(callback, mime, quality) {
          calls.push({ type: "encode", width: this.width, height: this.height, mime, quality });
          callback(outputFactory({ width: this.width, height: this.height, mime, quality }));
        }
      })
    }
  };
  vm.runInNewContext(source, sandbox);
  return { helper: window.HVD_ANH_SAN_PHAM, calls, get decodeCalls() { return decodeCalls; } };
}

function imageFile(mime, size, name = "image.source") {
  const bytes = new Uint8Array(size);
  const signature = mime === "image/jpeg"
    ? [0xff, 0xd8, 0xff, 0xe0]
    : mime === "image/png"
      ? [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
      : mime === "image/heic" || mime === "image/heif"
        ? [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63]
        : [0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50];
  bytes.set(signature);
  return new File([bytes], name, { type: mime });
}

test("chấp nhận ảnh JPEG/PNG/WebP có kích thước gốc từ 5 đến 10 MiB", async () => {
  const cases = [
    ["image/jpeg", 5 * 1024 * 1024],
    ["image/png", 5 * 1024 * 1024 + 1],
    ["image/webp", MAX_INPUT_BYTES]
  ];
  for (const [mime, size] of cases) {
    const { helper } = createHarness();
    const result = await helper.xuLyTep(imageFile(mime, size));
    assert.equal(result.mimeType, "image/webp");
    assert.ok(result.outputSize <= MAX_OUTPUT_BYTES);
  }
});

test("từ chối ảnh gốc vượt quá 10 MiB trước khi giải mã", async () => {
  const harness = createHarness();
  await assert.rejects(
    harness.helper.xuLyTep(imageFile("image/jpeg", MAX_INPUT_BYTES + 1)),
    /10 MiB/
  );
  assert.equal(harness.decodeCalls, 0);
});

test("ảnh bảo hành giữ giới hạn 5 MiB khi dùng helper chung", async () => {
  const harness = createHarness();
  await assert.rejects(
    harness.helper.xuLyTep(imageFile("image/jpeg", 5 * 1024 * 1024 + 1), {
      maxInputBytes: 5 * 1024 * 1024
    }),
    /5 MiB/
  );
  assert.equal(harness.decodeCalls, 0);
});

test("giảm chất lượng đến 0.6 rồi giảm cạnh dài cho tới khi WebP dưới 500 KiB", async () => {
  const harness = createHarness({
    outputFactory: ({ width, quality }) => {
      const size = width === 1200 ? 510 * 1024 : 490 * 1024;
      return new Blob([new Uint8Array(size)], { type: "image/webp" });
    }
  });
  const result = await harness.helper.xuLyTep(imageFile("image/jpeg", 1024));
  const initialQualities = harness.calls.filter(call => call.type === "encode" && call.width === 1200)
    .map(call => call.quality);

  assert.deepEqual(initialQualities, [0.8, 0.75, 0.7, 0.65, 0.6]);
  assert.equal(result.mimeType, "image/webp");
  assert.equal(result.width, 1080);
  assert.equal(result.height, 720);
  assert.equal(result.outputSize, 490 * 1024);
});

test("không fallback sang JPEG/PNG nếu trình duyệt không mã hóa được WebP", async () => {
  const harness = createHarness({
    outputFactory: () => new Blob([new Uint8Array(100)], { type: "image/png" })
  });
  await assert.rejects(
    harness.helper.xuLyTep(imageFile("image/png", 1024)),
    /không hỗ trợ mã hóa WebP/
  );
  assert.deepEqual(harness.calls.filter(call => call.type === "encode").map(call => call.mime), ["image/webp"]);
});

test("giới hạn ảnh quá 40 megapixel và từ chối chữ ký ảnh sai", async () => {
  const oversized = createHarness({ width: 8000, height: 5001 });
  await assert.rejects(
    oversized.helper.xuLyTep(imageFile("image/jpeg", 1024)),
    /40 megapixel/
  );
  assert.equal(oversized.calls.filter(call => call.type === "encode").length, 0);

  const invalid = createHarness();
  const corrupted = new File([new Uint8Array(32)], "corrupt.png", { type: "image/png" });
  await assert.rejects(invalid.helper.xuLyTep(corrupted), /không phải ảnh JPEG, PNG, WebP hoặc HEIC\/HEIF/);
  assert.equal(invalid.decodeCalls, 0);
});

test("giữ nguyên WebP hợp lệ đã đạt giới hạn mà không mã hóa lại", async () => {
  const harness = createHarness({ width: 600, height: 400 });
  const file = imageFile("image/webp", 200, "already.webp");
  const result = await harness.helper.xuLyTep(file);

  assert.equal(result.file, file);
  assert.equal(result.optimized, false);
  assert.equal(harness.calls.filter(call => call.type === "encode").length, 0);
});

test("HEIC/HEIF được chuyển sang WebP khi trình duyệt có thể giải mã", async () => {
  const harness = createHarness({ width: 1200, height: 800 });
  const result = await harness.helper.xuLyTep(imageFile("image/heic", 1024, "photo.heic"));

  assert.equal(result.mimeType, "image/webp");
  assert.equal(result.optimized, true);
  assert.equal(harness.decodeCalls, 1);
});

test("HEIC/HEIF báo hướng dẫn rõ khi trình duyệt không thể giải mã", async () => {
  const sandbox = {
    File,
    Blob,
    Uint8Array,
    String,
    Error,
    Promise,
    URL,
    window: {},
    createImageBitmap: async () => {
      const error = new Error("not supported");
      error.name = "NotSupportedError";
      throw error;
    },
    document: {
      createElement: () => ({ getContext: () => ({ drawImage() {} }) })
    }
  };
  const source = readFileSync(new URL("../../frontend/js/anh-san-pham.js", import.meta.url), "utf8");
  vm.runInNewContext(source, sandbox);
  await assert.rejects(
    sandbox.window.HVD_ANH_SAN_PHAM.xuLyTep(imageFile("image/heif", 1024, "photo.heif")),
    /không hỗ trợ đọc HEIC\/HEIF/
  );
});

test("mobile image inputs accept HEIC/HEIF and use the shared safe picker", () => {
  const product = readFileSync(new URL("../../frontend/san-pham.html", import.meta.url), "utf8");
  const intake = readFileSync(new URL("../../frontend/nhap-hang.html", import.meta.url), "utf8");
  const warranty = readFileSync(new URL("../../frontend/bao-hanh.html", import.meta.url), "utf8");

  for (const html of [product, intake, warranty]) {
    assert.match(html, /image\/heic,image\/heif/);
  }
  assert.match(product, /chon-anh-mobile/);
  assert.match(intake, /chon-anh-mobile/);
  assert.match(warranty, /js\/anh-san-pham\.js/);
  assert.match(warranty, /HVD_ANH_SAN_PHAM\.xuLyTep/);
});
