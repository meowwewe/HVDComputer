import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const origin = "http://localhost:8080";
const env = { CORS_ORIGINS: origin };

test("CORS cho phép origin cấu hình trên response thành công", async () => {
  const request = new Request("https://worker.test/api/health", { headers: { Origin: origin } });
  const response = await worker.fetch(request, env);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
  assert.equal(response.headers.get("Access-Control-Allow-Credentials"), "true");
});

test("CORS được giữ trên response lỗi API", async () => {
  const request = new Request("https://worker.test/api/tai-khoan", { headers: { Origin: origin } });
  const response = await worker.fetch(request, env);

  assert.equal(response.status, 401);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
});

test("CORS không mở cho origin ngoài allowlist", async () => {
  const request = new Request("https://worker.test/api/health", {
    headers: { Origin: "https://example.invalid" }
  });
  const response = await worker.fetch(request, env);

  assert.equal(response.status, 403);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), null);
});
