# Test checklist

## Automated

- [x] Run `npm test` from `HVDComputer/backend`.
- [x] Run `node --check` on the Worker and modified frontend scripts.
- [x] Run `git diff --check` and confirm no unresolved merge markers remain.
- [x] Test serial edits by stable unit ID: ready-unit updates, duplicate rejection, role checks for sold/warranty-linked units, audit history, and unchanged transaction snapshots.
- [ ] Test intake confirmation after adding a valid line, an incomplete draft warning, invalid shared fields, retry preservation, and duplicate-submit protection against a live Preview API.
- [x] Validate `0013_sua_so_seri_audit.sql` on an isolated SQLite fixture and Preview; preserve pre-existing row counts, create the audit table, and verify export restore integrity/FKs.
- [ ] Apply pending migrations to an isolated database containing linked product, intake, stock-lot, sale, warranty, and quote rows; verify preserved IDs/values, expected condition checks/indexes/triggers, and `PRAGMA foreign_key_check`.
- [x] Verify only `moi`, `con_bhh`, and `cu` are accepted as product conditions; unsupported API values are rejected.

## Eight primary pages

- [ ] Overview (`/`): category doughnut, period filters, returned quantities, legend toggles, empty state, light/dark and mobile; three condition quantities add up to current stock.
- [ ] Products (`/san-pham`): search/filter, separate condition counts including Hàng lướt, serial edit by individual unit, image compression/editing, confirmed permanent deletion with stock present.
- [ ] Categories (`/danh-muc`)
- [ ] Product Intake (`/nhap-hang`): all three condition choices, successful add-then-confirm without re-entering prices, unfinished-draft warning, homogeneous/mixed receipt summaries, immediate next code, 10 MiB input cap, WebP dimensions/size limits, serials, intake history.
- [ ] Sales (`/ban-hang`): filter/select all three conditions and retain the selected condition in sale/warranty history.
- [ ] Quotes (`/bao-gia`): all three condition choices appear in saved/preview output; preview omits product code; PDF omits product codes and images; official logo renders.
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
