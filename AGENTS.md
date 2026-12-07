# Repository guidance

- Keep changes surgical and preserve existing behavior unless a requirement explicitly changes it.
- The frontend is static HTML/CSS/JavaScript in `HVDComputer/frontend`; the API is a Cloudflare Worker in `HVDComputer/backend`.
- Run backend tests with `npm test` from `HVDComputer/backend`.
- Do not apply migrations, deploy, or modify Production D1/R2 without explicit approval. Preview uses separate resources configured in `HVDComputer/backend/wrangler.toml`.
- Preserve the exact names of applied D1 migrations. Both `0010_gioi_han_ma_san_pham.sql` and `0010_hard_delete_products.sql` are intentional; do not renumber or rename them.
- Product code allocation must use the persistent `bo_dem_ma` counter. Deleting a product must not decrement or reuse a code.
- Image uploads must validate the original file at 10 MiB maximum and compress to WebP at no more than 1200 × 1200 pixels and 500 KiB before upload.
- Product deletion must preserve transaction and warranty history through snapshots and nullable product references. Do not block deletion solely because stock remains.
- Quote preview must omit product codes. Quote PDFs must omit product codes and product images.
- Keep the official HVDComputer logo and optimized product-intake flow.
- Before considering a UI change complete, review all eight main pages listed in `TEST_CHECKLIST.md`.
