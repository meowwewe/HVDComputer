import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

function createEnv({ authenticated = true } = {}) {
  const statements = [];
  return {
    statements,
    env: {
      COOKIE_NAME: "hvd_session",
      DB: {
        prepare(sql) {
          return {
            bind(...values) {
              return {
                async first() {
                  statements.push({ sql, values });
                  if (sql.includes("FROM phien_dang_nhap")) {
                    return authenticated
                      ? { id: "session-test", trang_thai: "hoat_dong" }
                      : null;
                  }
                  return { tong: 28, khach_mua_lai: 6, khach_moi_thang: 3 };
                }
              };
            }
          };
        }
      }
    }
  };
}

test("thống kê khách hàng trả số tổng hợp theo tháng Việt Nam, không trả dữ liệu cá nhân", async () => {
  const { env, statements } = createEnv();
  const request = new Request("https://worker.test/api/khach-hang/thong-ke", {
    headers: { Cookie: "hvd_session=session-test" }
  });
  const response = await worker.fetch(request, env);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body.du_lieu, { tong: 28, khach_mua_lai: 6, khach_moi_thang: 3 });
  assert.equal(statements.length, 2);
  assert.match(statements[1].sql, /date\(k\.ngay_tao,'\+7 hours'\)/);
  assert.equal(statements[1].values.length, 2);
});

test("thống kê khách hàng vẫn yêu cầu đăng nhập", async () => {
  const { env, statements } = createEnv({ authenticated: false });
  const request = new Request("https://worker.test/api/khach-hang/thong-ke", {
    headers: { Cookie: "hvd_session=session-test" }
  });
  const response = await worker.fetch(request, env);

  assert.equal(response.status, 401);
  assert.equal(statements.length, 1);
});
