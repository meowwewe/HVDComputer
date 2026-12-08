# Hướng dẫn triển khai

## Mục lục

- [Release policy](#release-policy)
- [Branch, commit và CI](#branch-commit-và-ci)
- [Development và Preview](#development-và-preview)
- [Cloudflare D1, R2, Worker và Pages](#cloudflare-d1-r2-worker-và-pages)
- [Smoke test, rollback và bàn giao](#smoke-test-rollback-và-bàn-giao)

## Release policy

- Xác định project, account, environment và tài nguyên trước mọi thao tác có side effect.
- Không sửa D1/R2 Production, apply migration hay deploy Production nếu chưa có duyệt rõ của owner.
- Commit code/tài liệu và push đúng branch trước Production release; xác nhận hash local khớp remote.
- Backup D1 trước migration; backup phải ở ngoài repo, được xác minh và có restore plan.
- Preview sử dụng tài nguyên khác Production. Không để config Preview trỏ D1/R2 Production.
- Nếu Git provider/CI được nối với Production, dùng branch docs/Preview và tránh trigger ngoài ý muốn; kiểm tra cấu hình hiện thời vì có thể thay đổi.

## Branch, commit và CI

### Quan sát tại HVDComputer (2026-12-08)

- Branch chính: `main`; các remote refs nhìn thấy gồm `feature/product-intake-optimization`, `feature/ui-ux-upgrade`, `fix/production-regression-parity`, `fix/remove-intake-specs`.
- Workflow `.github/workflows/deploy.yml` chạy `npm ci --prefix HVDComputer/backend` và `npm test --prefix HVDComputer/backend` trên push `main`; workflow này **không deploy**.
- Wrangler Pages liệt kê Git Provider `No` cho project `hdvcomputer`; deploy Pages hiện được thực hiện thủ công. Xác minh lại trước mỗi release.
- GitHub Actions kiểm tra không bảo đảm rằng Cloudflare đang chạy cùng commit; ghi cả commit SHA và deployment/version ID.

### Quy trình

1. `git status --short`, branch và `git log`; không stage file ngoài phạm vi.
2. Chạy test/lint/build phù hợp; review diff và scan secret.
3. Commit có nội dung cụ thể; không amend/force-push nếu chưa được yêu cầu.
4. Push branch và xác nhận remote ref.
5. Nếu có PR/approval workflow, chờ review/CI theo policy repository.

## Development và Preview

- Cài Node 24 theo CI; chạy `npm ci` tại backend.
- Local Worker: `npm run dev` trong `HVDComputer/backend`; migration local bằng `npm run db:migrate:local`.
- Static frontend được phục vụ từ `HVDComputer/frontend`. Khi chạy local, cấu hình API endpoint và cookie/CORS phải trỏ đúng Worker local.
- Preview config được định nghĩa trong `backend/wrangler.toml` và `frontend/wrangler.toml`, với Worker `hvdcomputer-api-preview`, D1 `hvdcomputer-preview-db`, R2 `hvdcomputer-preview-images`, Pages preview origin riêng.
- Dùng environment preview tách biệt để migration và test; kiểm tra bindings sau Wrangler deploy/list trước khi ghi dữ liệu.
- Không dùng `.dev.vars` production. File local chứa secret phải nằm trong `.gitignore`.

## Cloudflare D1, R2, Worker và Pages

### Trước khi deploy

- Kiểm tra `wrangler.toml`, account đang đăng nhập, tên/ID database, bucket, `API_BASE_URL`, CORS origins và branch.
- Kiểm tra migration ledger và nội dung migration; giữ nguyên tên đã áp dụng, kể cả hai migration có prefix `0010`.
- Export D1 Production ra ngoài repo, xác minh file và thử restore trên bản sao local.
- Test migration trên Preview và nghiệm thu UI/API trên Preview.
- Xác nhận owner approval, cửa sổ triển khai, người theo dõi và phương án rollback.

### Trình tự HVDComputer

1. Apply migration D1 sau khi backup và approval.
2. Deploy Worker từ `HVDComputer/backend`:

   ```powershell
   Set-Location .\HVDComputer\backend
   npm run deploy
   ```

3. Xác minh Worker version/bindings/health.
4. Deploy Pages từ `HVDComputer/frontend`:

   ```powershell
   Set-Location .\HVDComputer\frontend
   npx wrangler pages deploy . --project-name hdvcomputer
   ```

5. Xác minh Pages deployment URL, alias, API proxy, static assets và chức năng cần phát hành.

Lệnh migration `npm run db:migrate` tại backend dùng `--remote`; **không chạy trước khi xác nhận target**. Khi cần Preview, chỉ dùng config/environment Preview đã kiểm tra, không bỏ `--env`/binding tùy tiện.

R2 object storage không được rollback tự động cùng Worker/D1. Không upload/delete dữ liệu thật để kiểm thử phát hành.

## Smoke test, rollback và bàn giao

- Health API: `/api/health` qua Worker và Pages proxy.
- HTTP pages: các URL sạch; chú ý Pages có thể chuẩn hóa `.html` bằng redirect 308.
- Auth: login hợp lệ/không hợp lệ, session expiry, cookie, logout; chỉ với test account được phép.
- Smoke tests theo tính năng đã đổi, không tạo/xóa giao dịch Production chỉ để test.
- Đối chiếu commit nguồn, deployment URL/ID, Worker version, migration ledger và log lỗi.
- **Rollback code:** quay về deployment/version trước theo Cloudflare control plane, nhưng chỉ khi tương thích với schema đang chạy.
- **Rollback schema:** ưu tiên forward-fix; khôi phục backup chỉ theo runbook đã thử. Không chạy ngược migration tùy tiện, không xóa D1/R2.
- Ghi kết quả, test chưa chạy, sự cố, quyết định và liên hệ owner vào [TRIEN_KHAI.md](./TRIEN_KHAI.md)/[KIEM_THU.md](./KIEM_THU.md).
- Sau deploy, theo dõi errors, latency, request rate và chi phí; dừng rollout nếu có dấu hiệu hỏng dữ liệu hoặc xác thực.
