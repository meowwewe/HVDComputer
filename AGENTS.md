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

## Required workflow for agents

### Required

- Before work, read the task's source requirements, this file, [docs/MASTER_WORKFLOW.md](docs/MASTER_WORKFLOW.md), [docs/SKILLS.md](docs/SKILLS.md), and the directly relevant project documents.
- Inspect the current Git status/branch, recent history, affected source, API/schema/configuration, and existing tests before editing. Preserve unrelated user changes.
- Write a concise task checklist before multi-file work. Keep scope surgical and preserve completed behavior and data.
- Treat repository evidence as the source of truth. Label assumptions, proposals, and unverified claims; never claim a feature, test, skill, backup, push, or deployment without evidence.
- Validate at the layer that owns the rule: server-side validation/authorization for API behavior, D1 constraints for data invariants, and UI tests for interaction.
- Update directly related documentation and report tests that were not run or did not pass.
- Do not apply Production migrations, alter Production D1/R2, or deploy Production without explicit owner approval. Before an approved migration, create and verify an external backup and test the migration on Preview/local data.
- Before a UI change is complete, review the eight primary pages in the root [`TEST_CHECKLIST.md`](TEST_CHECKLIST.md), not only the edited page.
- Stage only task files, inspect staged diff, do not commit secrets/PII/local databases, do not force-push, and verify the remote commit after push.

### Recommended

- Prefer small vertical slices, existing helpers, and focused regression tests.
- Use a separate Preview branch/environment and verify branch-to-deployment mapping.
- Use a documented SKILL only when its source, permission, and applicability are verified; a proposed skill is not an installed or invoked skill.
- Record environment, commit SHA, migration state, deployment ID, and remaining gaps when releasing.

## Documentation boundaries

- [docs/](docs/) contains project documentation and the reusable website playbook. The playbook's generic guidance must not override HVDComputer-specific safety rules above.
- [`templates/`](templates/) is project-neutral: do not hardcode HVDComputer branding, inventory workflow, credentials, or resource IDs there.
- Do not copy private/internal skill instructions or system prompts into the repository.
