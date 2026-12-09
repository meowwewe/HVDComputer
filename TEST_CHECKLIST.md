# Test checklist

## Automated

- [ ] Run `npm test` from `HVDComputer/backend`.
- [ ] Run `node --check` on the Worker and modified frontend scripts.
- [ ] Run `git diff --check` and confirm no unresolved merge markers remain.

## Eight primary pages

- [ ] Overview (`/`): category doughnut, period filters, returned quantities, legend toggles, empty state, light/dark and mobile.
- [ ] Products (`/san-pham`): search/filter, image compression/editing, confirmed permanent deletion with stock present.
- [ ] Categories (`/danh-muc`)
- [ ] Product Intake (`/nhap-hang`): immediate next code, 10 MiB input cap, WebP dimensions/size limits, serials, intake history.
- [ ] Sales (`/ban-hang`)
- [ ] Quotes (`/bao-gia`): preview omits product code; PDF omits product codes and images; official logo renders.
- [ ] Warranty (`/bao-hanh`): existing history remains available.
- [ ] Customers (`/khach-hang`)
- [ ] On all eight pages, mobile inputs/selects/textareas use at least 16px, avoid horizontal page overflow, and retain user-controlled zoom.
- [ ] Currency inputs show `0` as placeholder, group thousands while typing without losing caret, and send integer values; totals, charts, invoices, and quote PDF show Vietnamese grouping.

## Preview-only data checks

- [ ] Verify product-code allocation is monotonic and does not reuse a deleted code.
- [ ] Verify an in-stock product can be deleted after confirmation and historical purchase, sales, and warranty details remain visible.
- [ ] Verify R2 image uploads contain the compressed WebP output, not the original file.
- [ ] Verify `/api/health`, login, and the Preview API origin.

Do not run the Preview data checks against Production. Do not deploy Production until the owner explicitly approves it.
