# HVDComputer requirements

## Product intake and codes

- Do not store or expose a technical-specifications field for products or quote lines.
- Show the next `SP00001`, `SP00002`, ... code as soon as the product-intake page opens; do not display “Tự sinh khi xác nhận”.
- Allocate codes atomically when an intake is confirmed. Never duplicate or reuse a code, including after a product is deleted.
- Keep the optimized intake layout and current stock, serial-number, warranty, and intake-history workflows.

## Product condition

- Product condition has exactly three values: `moi` (Hàng mới), `con_bhh` (Hàng lướt), and `cu` (Hàng cũ).
- Keep `con_bhh` as the stored/API value for compatibility; show Hàng lướt as its current label.
- Treat Hàng lướt as an independent condition; do not infer warranty duration or policy from its label.
- Validate the condition in the Worker and D1, and retain the condition snapshot on transaction and warranty history.
- Keep condition filters, statistics, and labels consistent across product, intake, sales, quote, warranty, customer, and overview screens.

## Product images

- Accept JPEG, PNG, or WebP originals up to 10 MiB per image.
- Compress images to WebP, at most 1200 × 1200 pixels and 500 KiB per image, before upload to R2.
- Retain current image count validation and safe image update/cleanup behavior.
- Mobile file pickers must accept JPEG, PNG, WebP and HEIC/HEIF; browser-decoded HEIC/HEIF is converted to WebP, unsupported decode shows a clear message.
- Product upload retains the 10 MiB original/500 KiB WebP limit; warranty upload retains its existing 5 MiB original limit.

## Category and product editing

- Remove technical attributes from category add/edit UI and API writes. Preserve the existing D1 column/data and omit the field from category API responses.
- Add a non-negative integer stock quantity to product editing. Adjust lot stock and inventory history atomically without creating purchase/sale transactions or changing revenue/profit.
- For serial-managed products, stock must equal the actual unit count; do not create fake serials or delete linked serials.
- Keep serial values optional. Empty values normalize to `NULL`, duplicate checks run only for non-empty values, and transaction/warranty history remains unchanged.
- Remove the exterior field from product edit UI while preserving stored exterior data when the API field is omitted.

## Incoming stock

- Keep product condition values `moi`, `con_bhh`, `cu` and product availability separate from incoming quantity.
- Store incoming batches in D1 with expected/received quantities, expected cost/sale prices, arrival date, status, note and immutable product link.
- Keep incoming quantity out of actual stock, cost of inventory, revenue, profit, sales and warranty.
- Allow an administrator to create, view, edit and cancel incoming batches for existing or new products; never lower expected quantity below received quantity.
- Build PC quotes may select actual stock or a specific incoming batch. Validate batch, remaining quantity, expected sale price and arrival date server-side.
- Incoming quote lines are snapshots and cannot be converted to sales before physical receipt.
- Intake can receive a batch partially or fully in the existing receipt flow. Update incoming received quantity, actual stock, lot, serial and history atomically with idempotency.
- Keep product codes, image compression, one-time intake confirmation and optional serial behavior unchanged.
- Persist expected cost and sale prices by incoming batch. Reject blank price fields while accepting zero; refresh batch data after edit and preserve the currently selected batch/source.
- Build PC drafts must detect changed incoming batch prices, show a pending update, and let the user explicitly apply the latest cost/sale price without changing saved/closed quotes.

## Quotes and product deletion

- Keep the official HVDComputer logo.
- Do not show product codes in the quote preview.
- Do not include product codes or product images in quote PDFs.
- Allow an administrator to permanently delete a product after confirmation, regardless of current stock.
- Quote creation uses a stable idempotency key. A successful API save is not reported as failure when a later list refresh fails; preserve form data and allow retry.
- Preserve purchase, sales, warranty, inventory, and quote history when deleting a product. Do not delete or recreate D1 or R2.

## Deployment and verification

- Test the eight primary pages: Overview, Products, Categories, Product Intake, Sales, Quotes, Warranty, and Customers.
- Use separate Preview resources for Preview deployments and wait for explicit owner approval before any Production deployment.
- Preserve the exact names of migrations already recorded in D1, especially the two distinct `0010_*.sql` migrations.

## Đổi trả, bảo hành và khách hàng

Chốt số tháng bảo hành trên từng dòng trước khi bán. Để trống dùng thời hạn cá thể hoặc từng lô. Không sửa đơn đã chốt. Đơn chỉ có tên tạo hồ sơ riêng, không suy đoán danh tính từ tên. Tìm khách theo tên hoặc mã để xem cả đơn đã hoàn tiền.

Tại Bán hàng, chọn đơn, dòng và số lượng thực nhận, nhập lý do và tiền hoàn thực tế, chọn có nhập kho hay không rồi xác nhận. Chưa nhận hàng hoặc chưa xác nhận hoàn tiền thì không gửi phiếu. Khi đổi, lập đơn bán mới cho hàng thay thế, đối chiếu chênh lệch riêng. Giữ đơn gốc, ghi giảm doanh thu theo tiền hoàn và giá vốn theo số lượng trả. Phiếu bảo hành hàng trả chỉ xem lịch sử.
