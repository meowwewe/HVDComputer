# HVDComputer requirements

## Product intake and codes

- Do not store or expose a technical-specifications field for products or quote lines.
- Show the next `SP00001`, `SP00002`, ... code as soon as the product-intake page opens; do not display “Tự sinh khi xác nhận”.
- Allocate codes atomically when an intake is confirmed. Never duplicate or reuse a code, including after a product is deleted.
- Keep the optimized intake layout and current stock, serial-number, warranty, and intake-history workflows.

## Product images

- Accept JPEG, PNG, or WebP originals up to 10 MiB per image.
- Compress images to WebP, at most 1200 × 1200 pixels and 500 KiB per image, before upload to R2.
- Retain current image count validation and safe image update/cleanup behavior.

## Quotes and product deletion

- Keep the official HVDComputer logo.
- Do not show product codes in the quote preview.
- Do not include product codes or product images in quote PDFs.
- Allow an administrator to permanently delete a product after confirmation, regardless of current stock.
- Preserve purchase, sales, warranty, inventory, and quote history when deleting a product. Do not delete or recreate D1 or R2.

## Deployment and verification

- Test the eight primary pages: Overview, Products, Categories, Product Intake, Sales, Quotes, Warranty, and Customers.
- Use separate Preview resources for Preview deployments and wait for explicit owner approval before any Production deployment.
- Preserve the exact names of migrations already recorded in D1, especially the two distinct `0010_*.sql` migrations.
