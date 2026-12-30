# Test checklist

## Automated

- [x] Quote deletion checks session, role and matching code, preserves lines and prevents stale reads, edits and transfers. Warranty tests cover fragments, separators, leading zero, name, code, special characters and empty input.

- [x] Simulate a failed quote POST, retry with the same key, submit again while refresh is pending, then fail refresh and verify the next edit targets the saved ID.

- [x] Run `npm test` from `HVDComputer/backend`.
- [x] Run `node --check` on the Worker and modified frontend scripts.
- [x] Run `git diff --check` and confirm no unresolved merge markers remain.
- [x] Test serial edits by stable unit ID: ready-unit updates, duplicate rejection, role checks for sold/warranty-linked units, audit history, and unchanged transaction snapshots.
- [ ] Test intake confirmation after adding a valid line, an incomplete draft warning, invalid shared fields, retry preservation, and duplicate-submit protection against a live Preview API.
- [x] Validate `0013_sua_so_seri_audit.sql` on an isolated SQLite fixture and Preview; preserve pre-existing row counts, create the audit table, and verify export restore integrity/FKs.
- [ ] Apply pending migrations to an isolated database containing linked product, intake, stock-lot, sale, warranty, and quote rows; verify preserved IDs/values, expected condition checks/indexes/triggers, and `PRAGMA foreign_key_check`.
- [x] Verify only `moi`, `con_bhh`, and `cu` are accepted as product conditions; unsupported API values are rejected.
- [x] Confirm the Products page requests 10 products per page while full product export remains at 100.
- [x] Category API accepts add/edit without technical attributes and does not overwrite the existing D1 column.
- [x] Product stock edit accepts non-negative integers, adjusts lot stock and history, rejects negative/fractional values, and syncs serial-managed stock to actual units.
- [x] Blank serial values normalize to `NULL`, duplicate checks run only for non-empty values, and serial history remains separate from transaction snapshots.
- [x] Product edit omits the exterior field and preserves existing exterior data when omitted.
- [x] Incoming stock migration constraints, CRUD, duplicate detection, edit/cancel, quantity guard and product delete protection pass isolated tests.
- [x] Build PC incoming stock selection validates batch, remaining quantity and expected price; incoming quote lines cannot transfer to sales.
- [x] Intake receiving 3/10 and 7/10 updates batch and receipt atomically; over-receive, retry and concurrency conflicts are rejected.
- [x] Overview/category/sales synchronization keeps incoming quantity separate from actual stock and blocks incoming-only sales.
- [x] Incoming stock edit persists cost/sale price, readback returns the new integers, blank prices are rejected, zero is accepted, and the UI refreshes the batch list.
- [x] Build PC draft detects changed incoming batch prices and requires explicit price update before save/PDF.
- [x] Quote save uses idempotency, preserves form data on failure, restores button state, and emits only success or error—not both.
- [x] Mobile file inputs use a full-size tappable wrapper, accept HEIC/HEIF, process PNG/JPEG preview, preserve cancel behavior and keep 5/10 MiB limits.

## Eight primary pages

- [ ] Overview (`/`): category doughnut, period filters, returned quantities, legend toggles, empty state, light/dark and mobile; incoming quantity is displayed separately and not added to stock.
- [ ] Products (`/san-pham`): 10 products per page and previous/next navigation, stock increase/decrease/zero, optional serial add/edit/remove, create/edit/cancel incoming batches with persisted cost/sale prices, incoming filter/statistics, search/filter, separate condition counts including Hàng lướt, serial edit by individual unit, image compression/editing, confirmed permanent deletion with stock present.
- [ ] Categories (`/danh-muc`): add/edit without technical attributes, compact layout, incoming quantity per category, no extra whitespace.
- [ ] Product Intake (`/nhap-hang`): all three condition choices, successful add-then-confirm without re-entering prices, unfinished-draft warning, homogeneous/mixed receipt summaries, immediate next code, 10 MiB input cap, WebP dimensions/size limits, mobile HEIC/HEIF/PNG/JPEG picker and preview, serials, intake history, receive partial/full incoming with batch link and idempotency.
- [ ] Sales (`/ban-hang`): filter/select all three conditions and retain the selected condition in sale/warranty history.
- [ ] Quotes (`/bao-gia`): all three condition choices, stock/incoming filter, batch selection, changed incoming-price warning and explicit update, waiting warning, saved source snapshot and incoming PDF note, idempotent save and refresh-error separation; preview omits product code; PDF omits product codes and images; official logo renders.
- [ ] Warranty (`/bao-hanh`): existing history remains available and condition snapshots display without changing warranty policy.
- [ ] Customers (`/khach-hang`): purchase history retains the transaction condition.
- [x] On all eight pages, mobile inputs/selects/textareas use at least 16px and avoid horizontal page overflow; viewport settings retain user-controlled zoom.
- [ ] Currency inputs show `0` as placeholder, group thousands while typing without losing caret, and send integer values; totals, charts, invoices, and quote PDF show Vietnamese grouping.

## Preview-only data checks

- [ ] Verify product-code allocation is monotonic and does not reuse a deleted code.
- [ ] Verify an in-stock product can be deleted after confirmation and historical purchase, sales, and warranty details remain visible.
- [ ] Verify R2 image uploads contain the compressed WebP output, not the original file.
- [x] Verify Preview `/api/health`, feature-branch CORS, and migration status.
- [ ] Verify Preview login and authenticated workflows with an owner-provided test account.

Do not run the Preview data checks against Production. Do not deploy Production until the owner explicitly approves it.

## Production release verification (2026-12-09)

- [x] Fast-forward and push the verified Preview branch to `main`; confirm remote `main` matches release commit `02a925b983a547d9b711bf753dacbd374b52cf77`.
- [x] Export and restore-test the Production D1 backup outside the repository; rebuild derived FTS5 and verify SQLite integrity, FTS integrity, and foreign keys.
- [x] Apply migration `0013_sua_so_seri_audit.sql`; verify no pending migrations, audit table exists, foreign-key check is empty, 23 existing table row counts match the backup, migration ledger advances once, and audit table starts empty.
- [x] Deploy Worker Production version `a1e39c91-6d2d-4965-926d-31a5884463c5` and Pages Production deployment `a7f0a3e5-5d22-4b40-9416-a7f729c0580a` from `main`.
- [x] Redeploy Pages Production from commit `55473f4`; verify the Products page serves 10 items per page at the official and deployment URLs.
- [x] Verify Worker/Pages health, Production CORS, all eight primary route HTTP responses, and the deployed “Hàng lướt” label.
- [ ] Complete authenticated business UAT with an authorized account; no Production transaction was created for release verification.

## Category/product edit release verification (2026-12-12)

- [x] Push `320d041e0c8a1f40b78846383aa103a30bc2fe6a` to `fix/category-product-edit` and fast-forward/push `main`.
- [x] Deploy Preview Worker `e04b89e6-bcaa-4d33-9735-c893d862555b` and Pages deployment `8194940f-ee40-44d1-8db8-56396b12f58d`; verify health, CORS, eight pages, and updated category/product form source.
- [x] Deploy Production Worker `f5f0e232-993a-4fbe-941d-46a61ee5413e` and Pages deployment `b2fe2eb7-d47f-4a11-ae57-0b7f932510c9`; verify health, CORS, eight pages, and updated form source.
- [x] Confirm Preview/Production D1 have no pending migration; no backup/migration was required.
- [ ] Complete authenticated stock/serial/category UAT with an authorized account; no Production transaction was created.

## Incoming stock release verification (2026-12-15)

- [x] Push `aa9e95978a7e07aa79ef373189f3ddfe0eb69d57` to `feat/incoming-stock`; fast-forward/push `main`.
- [x] Backup and restore-test Preview D1, apply migrations 0014–0016 and verify ledger/FK/integrity.
- [x] Deploy Preview Worker `c953842b-1708-41ba-b547-eea3a9e15a56` and Pages `1059af95-3746-4d6a-83d9-3fa6646edc21`; verify health, CORS, eight pages and UI source.
- [x] Backup and restore-test Production D1, apply migrations 0014–0016 and verify row counts/ledger/FK/integrity.
- [x] Deploy Production Worker `0719ca6b-cec0-45a8-99fa-1aabc69ae873` and Pages `0aa95fa8-bbe5-4155-9278-767facf06454`; verify health, CORS, eight pages and UI source.
- [ ] Complete authenticated incoming-stock CRUD, Build PC and receive UAT with an authorized account; no Production transaction was created.

## Incoming stock price fix verification (2026-12-15)

- [x] Push code commit `3b78cf6d4133f0e757fa825fe9a9f75c00c0ffeb` and CORS commit `1b5650693103793b7bf7aa8ed9fac21a4b391ca4` to `fix/incoming-stock-price`; fast-forward/push `main`.
- [x] Run 93 backend tests, JavaScript syntax checks and `git diff --check`.
- [x] Verify edit/readback: PUT cost/sale `234000/567000` then GET returns the same values; blank prices reject and zero accepts.
- [x] Deploy Preview Worker `f5733e7d-6876-438d-9256-e3443e8938f0` and Pages `48bc929d-a03e-49a4-bde3-74cd390f86b8`; verify health, CORS, eight pages and UI source.
- [x] Deploy Production Worker `f0d1bd37-d131-4742-adbb-083e0473220f` and Pages `e1c7fdca-5d8c-4511-857a-fd9b1f723ae0`; verify health, CORS, eight pages and UI source.
- [ ] Complete authenticated UI UAT for edit, F5, login/logout, another device and Build PC price update.

## Đổi trả, bảo hành và khách hàng

- [x] SQLite + Worker kiểm tra thử lại, nhập kho lô/cá thể, bán lại, hoàn một phần/toàn bộ, phiếu trả chỉ đọc, hoàn tác khi thiếu liên kết, thời hạn 0/6 tháng, tên trùng và SĐT chuẩn hóa.
- [ ] Preview kiểm tra bán, hóa đơn, khách, trả, tồn, bảo hành và bán lại trên desktop/mobile.
