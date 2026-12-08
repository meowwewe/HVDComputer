# Danh mục SKILL và mức xác minh

## Mục lục

- [Phương pháp và kết luận](#phương-pháp-và-kết-luận)
- [SKILL đã xác minh được dùng](#skill-đã-xác-minh-được-dùng)
- [Công cụ không phải SKILL](#công-cụ-không-phải-skill)
- [SKILL đề xuất](#skill-đề-xuất)
- [Quy trình thêm SKILL](#quy-trình-thêm-skill)

## Phương pháp và kết luận

Đã rà repository, thư mục `skills/` được theo dõi (không có), commit history, 12 checkpoint dự án và phần session history local còn truy vấn được. Không thấy tên, version, đường dẫn `SKILL.md` hay bằng chứng kích hoạt một SKILL cụ thể trong tài liệu/commit/checkpoint. Kết quả truy vấn text của phiên cho các từ `skill`/`agent` cũng không có bản ghi khớp.

Vì vậy:

- **SKILL thực tế đã xác minh:** Không có SKILL cụ thể nào đủ bằng chứng để ghi là đã dùng.
- Đây không phải khẳng định rằng không hề có SKILL nào trong mọi log ngoài phạm vi lưu được; nguồn/version/path lịch sử có thể không còn truy cập.
- Không sao chép skill nội bộ, runtime instructions, credentials hoặc nội dung không có quyền tái sử dụng.
- Danh sách SKILL đề xuất ở dưới là thiết kế khái niệm cho tương lai, không phải skill đã cài, kích hoạt hoặc kiểm chứng.

## SKILL đã xác minh được dùng

| Tên | Version/nguồn/path | Mục đích, trigger, I/O, dependencies, ví dụ, giới hạn |
|---|---|---|
| Không có mục đủ bằng chứng | Không xác minh được | Không thể gán lịch sử sử dụng, version, cú pháp hay output cho một SKILL cụ thể. Không tạo `skills/<name>/SKILL.md` từ phỏng đoán. |

## Công cụ không phải SKILL

Các công cụ sau xuất hiện trong repository/history và không được gọi nhầm là SKILL:

| Công cụ | Bằng chứng sử dụng | Vai trò/giới hạn |
|---|---|---|
| Git/GitHub remote | Commit history, branch refs, push records | Version control; push thành công không đồng nghĩa deploy |
| Node.js built-in test runner | `npm test` chạy `node --test tests/*.test.js`; lượt kiểm tra 2026-12-08 đạt 37/37 | Unit/API handler tests; không đại diện full UI/UAT |
| Wrangler | Scripts/config và deployment records; môi trường từng báo Wrangler 4.170.0 | Dev/test/deploy Cloudflare; phải xác nhận account/environment trước side effect |
| PowerShell | Lịch sử lệnh local | Điều phối công cụ trên Windows; terminal encoding có thể làm sai hiển thị Unicode |
| Browser/Playwright | Checkpoint QA và Preview/Production verification | Kiểm tra UI/API; không thay test chạy lặp nếu script không được lưu |
| SQLite/Python fixtures | Các checkpoint migration/backfill | Phân tích/restore thử cô lập; cần khớp phiên bản SQLite/FTS với D1 |
| GitHub Actions | `.github/workflows/deploy.yml` | Trên push `main`, chạy `npm ci` và backend tests; không tự deploy |

## Các nhóm năng lực đã rà soát

“Có evidence” dưới đây chỉ cho biết repository/history có bằng chứng về công việc hoặc công cụ trong chủ đề đó; **không chứng minh một SKILL đã được gọi**.

| Nhóm cần rà soát | Bằng chứng dự án | SKILL riêng đã xác minh |
|---|---|---|
| Phân tích yêu cầu/lập kế hoạch | Requirements, User Story và checkpoint theo các đợt chỉnh sửa | Không |
| Thiết kế kiến trúc | `docs/KIEN_TRUC.md`, config Pages/Worker/D1/R2 | Không |
| UI/UX và Frontend | HTML/CSS/JS thuần, browser checks, responsive fixes | Không |
| Backend/API | Worker routes và API tests | Không |
| Database design | D1 migrations, FK/index/trigger, SQLite fixtures | Không |
| Cloudflare development/deployment | Wrangler config, migration/deployment logs | Không |
| Git/GitHub | Commit/branch/push history, GitHub Actions | Không |
| Debugging | Browser/API/migration regressions và sửa lỗi có log | Không |
| Testing/regression | Node test runner, D1 fixtures, manual browser verification | Không |
| Performance optimization | Có yêu cầu/chủ đề tối ưu ảnh và query; chưa thấy benchmark chuẩn | Không |
| Security | Password/session/CORS/upload checks trong source và tests; chưa có audit độc lập | Không |
| Documentation | Markdown API/schema/deploy/test docs qua commit history | Không |
| PDF generation | PDFMake vendor, VFS fonts và browser verification | Không |

## SKILL đề xuất

Đây là backlog SKILL tiềm năng. Cần duyệt nguồn, quyền lưu trữ, maintainer và runtime trước khi tạo executable `SKILL.md`.

| Tên đề xuất | Khi nên gọi | Đầu vào | Đầu ra | Dependencies/giới hạn |
|---|---|---|---|---|
| `requirements-to-acceptance` | Yêu cầu mới nhiều nghiệp vụ/điểm mơ hồ | Brief, stakeholder, constraints | Scope, questions, stories, acceptance criteria | Không tự quyết định dữ liệu/chi phí/bảo mật thay owner |
| `website-architecture-review` | Dự án mới hoặc thay đổi ranh giới hệ thống | Requirements, repo inventory, traffic/data constraints | Options, diagram, trade-offs, risk register | Không khẳng định tích hợp cloud nếu chưa xác minh account/runtime |
| `frontend-quality-workflow` | Thay đổi màn hình/component | Screenshots/template, user flow, source | UI states, responsive/accessibility checklist, visual test evidence | Không thay thế người dùng thật hoặc browser matrix |
| `api-and-database-change` | Sửa API/schema hoặc luồng giao dịch | API contract, schema, sample data đã ẩn danh | Migration plan, handlers, tests, rollback/backup requirements | Không apply Production; không suy đoán data lineage |
| `secure-file-upload` | Upload ảnh/tài liệu/object storage | Types, size/policy, ownership, storage API | Validation flow, failure handling, cleanup tests | Không được nhận quyền xóa storage production mặc định |
| `pdf-and-document-export` | Xuất PDF/Excel/PNG | Layout, locale/font, sample data giả, output constraints | Export plan, file validation, pagination/accessibility tests | Không đảm bảo mọi máy in/browser chỉ từ một test blob |
| `test-and-regression-evidence` | Chuẩn bị release hoặc sửa lỗi | Acceptance criteria, source diff, test environment | Test matrix và báo cáo có bằng chứng | Không tự đổi test chưa chạy thành đạt |
| `performance-and-security-assessment` | Có baseline/risk review được duyệt | Traffic/data threat model và quyền môi trường | Đánh giá theo scope, findings và remediation | Không chạy tải/pentest trên target chưa được phép |
| `documentation-and-knowledge-capture` | Bàn giao hoặc chuẩn hóa workflow | Source/history đã kiểm chứng, audience | Linked docs, templates, provenance/unknowns | Không bịa root cause hay sao chép nội dung restricted |
| `release-and-recovery` | Preview/Production release | Commit, CI, migration, account/environment | Preflight, runbook, smoke tests, rollback evidence | Production cần approval và credentials hợp lệ |
| `quality-evidence-report` | Kết thúc thay đổi | Diff, test logs, deployment logs | Bằng chứng, blockers, chưa xác minh | Không nâng trạng thái test chưa chạy thành đạt |

## Quy trình thêm SKILL

1. Xác minh nguồn, quyền sử dụng, license và version; phân loại nội dung public/internal.
2. Viết `skills/<ten-skill>/SKILL.md` với tên, purpose, trigger, input, output, steps, dependencies, error handling, privacy, limits và ví dụ được phép.
3. Không chứa secrets, host instructions, user data hay nội dung proprietary không được phép chia sẻ.
4. Thử với input giả đã ẩn danh; rà lỗi, prompt injection và permission boundary; không tự cấp quyền triển khai.
5. Ghi owner/version/update date và trường hợp không nên dùng; review trước khi publish.
