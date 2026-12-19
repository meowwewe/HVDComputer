# Quy trình phát triển website dùng chung

> Tài liệu này là quy trình tổng quát cho dự án website mới. Kiến trúc, công nghệ và bài học HVDComputer được tách riêng tại [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md) và [LESSONS_LEARNED.md](./LESSONS_LEARNED.md). Quy trình không mặc định mọi dự án phải dùng Cloudflare.

## Mục lục

- [Nguyên tắc và cổng kiểm soát](#nguyên-tắc-và-cổng-kiểm-soát)
- [10 giai đoạn](#10-giai-đoạn)
- [Bàn giao](#bàn-giao)

## Nguyên tắc và cổng kiểm soát

1. Tài liệu yêu cầu đã được người có thẩm quyền duyệt là nguồn xác định phạm vi.
2. Phân biệt **đã xác minh**, **giả định**, **đề xuất** và **chưa biết**. Không biến giả định thành sự thật dự án.
3. Kiểm tra mã nguồn, cấu hình, Git và dữ liệu hiện có trước khi sửa; không khởi tạo lại dự án đang hoạt động.
4. Chia việc thành thay đổi nhỏ, có thể kiểm thử và hoàn tác. Giữ nguyên hợp đồng API, schema, dữ liệu và UX ngoài phạm vi.
5. Mọi thay đổi dữ liệu production cần người có thẩm quyền phê duyệt; sao lưu và kiểm tra bản sao lưu trước migration.
6. Gọi SKILL chỉ khi tên, nguồn và quyền sử dụng đã được xác định. Danh mục SKILL tại [SKILLS.md](./SKILLS.md) phân biệt nội dung được xác minh với đề xuất.
7. Không commit thông tin xác thực, dữ liệu cá nhân, cơ sở dữ liệu local hoặc file tạm.

### Cổng kiểm soát

| Cổng | Điều kiện tối thiểu |
|---|---|
| Yêu cầu → kế hoạch | Phạm vi, người dùng, tiêu chí nghiệm thu, rủi ro và câu hỏi còn mở được ghi nhận |
| Thiết kế → xây dựng | Kiến trúc, luồng dữ liệu, hợp đồng API, dữ liệu và quyền đã được rà soát |
| Xây dựng → kiểm thử | Thay đổi có phạm vi rõ, lỗi được trả về minh bạch, tài liệu liên quan được cập nhật |
| Kiểm thử → triển khai | Test phù hợp đạt; preview được nghiệm thu; backup, quyền và rollback đã sẵn sàng |
| Production → bàn giao | Health và các luồng chính được xác minh; phiên bản triển khai được ghi lại; giới hạn còn lại được nêu rõ |

## 10 giai đoạn

### Giai đoạn 1 — Tiếp nhận yêu cầu

- **Mục tiêu:** Hiểu vấn đề thực tế và cách chủ dự án đo thành công.
- **Đầu vào:** Mục tiêu, nhóm người dùng, yêu cầu nghiệp vụ, ví dụ giao diện/tệp và các giới hạn đã biết.
- **Đầu ra:** Tóm tắt yêu cầu; danh sách giả định, câu hỏi, rủi ro và tiêu chí nghiệm thu có thể kiểm chứng.
- **Các bước:** Xác định người dùng và quyền; mô tả quy trình hiện tại; ghi Input/Output; tách chức năng khỏi yêu cầu phi chức năng; phân loại bắt buộc/tùy chọn/ngoài phạm vi; làm rõ dữ liệu nhạy cảm, chi phí và hệ thống hiện hữu.
- **Công cụ:** Trao đổi với chủ dự án, đọc tài liệu/tệp, issue tracker và công cụ phân tích repository nếu có.
- **SKILL liên quan:** Chỉ gọi SKILL thu thập yêu cầu khi đã xác minh nguồn và có đầu vào phù hợp; xem [SKILLS.md](./SKILLS.md).
- **Checklist:** [ ] Mỗi yêu cầu có chủ thể và kết quả mong đợi; [ ] tiêu chí nghiệm thu quan sát được; [ ] quyết định bảo mật/dữ liệu/chi phí được hỏi đúng người.
- **Hoàn thành/chuyển tiếp:** Chủ dự án xác nhận phạm vi hoặc chấp nhận rõ các giả định còn lại.
- **Lỗi thường gặp và phòng tránh:** Bắt đầu code từ mô tả mơ hồ; ngăn bằng cách ghi câu hỏi mở và xin quyết định trước thay đổi có ảnh hưởng lớn.

### Giai đoạn 2 — Phân tích và lập kế hoạch

- **Mục tiêu:** Chuyển yêu cầu thành các phần việc nhỏ, có thứ tự và cách nghiệm thu.
- **Đầu vào:** Tóm tắt yêu cầu đã xác nhận, repository và ràng buộc phát hành.
- **Đầu ra:** Danh sách module/User Story, ưu tiên, phụ thuộc, kế hoạch kiểm thử và mốc bàn giao.
- **Các bước:** Phân loại chức năng, phi chức năng và rủi ro; tìm thay đổi chạm nhiều module; xác định dữ liệu/API phụ thuộc; tách việc theo vertical slice; định nghĩa DoD cho từng việc; ước lượng bất định thay vì cam kết thời gian giả chính xác.
- **Công cụ:** Issue tracker, Git history, sơ đồ phụ thuộc, test inventory và [PROJECT_PLAN.md](../templates/PROJECT_PLAN.md).
- **SKILL liên quan:** SKILL lập kế hoạch là lựa chọn, không phải bằng chứng rằng một SKILL cụ thể đã được dùng.
- **Checklist:** [ ] Không có việc mơ hồ; [ ] phụ thuộc và bước migration được nêu; [ ] có test cho luồng lỗi và hồi quy.
- **Hoàn thành/chuyển tiếp:** Các phần việc có thể giao/triển khai độc lập và người duyệt hiểu các đánh đổi.
- **Lỗi thường gặp và phòng tránh:** Chia task chỉ theo tầng kỹ thuật; thay bằng lát cắt đi từ giao diện đến lưu trữ và đo được kết quả.

### Giai đoạn 3 — Thiết kế hệ thống

- **Mục tiêu:** Quyết định các ranh giới thành phần, hợp đồng và cách bảo vệ dữ liệu trước khi triển khai.
- **Đầu vào:** User Story, yêu cầu tải/khả dụng/bảo mật và nền tảng hiện có.
- **Đầu ra:** Sơ đồ kiến trúc, mô hình dữ liệu, API contract, ma trận quyền, cấu hình môi trường và kế hoạch triển khai/khôi phục.
- **Các bước:** So sánh công nghệ theo năng lực đội ngũ và vận hành; xác định trust boundary; thiết kế schema/index/migration; quy định tính nguyên tử/idempotency; xác định upload, retention, backup và xóa dữ liệu; mô tả môi trường Development/Preview/Production.
- **Công cụ:** Mermaid, sơ đồ ER, API spec, công cụ phân tích threat model và template [DATABASE_TEMPLATE.md](../templates/DATABASE_TEMPLATE.md), [API_TEMPLATE.md](../templates/API_TEMPLATE.md).
- **SKILL liên quan:** SKILL kiến trúc/bảo mật chỉ dùng khi tên, phạm vi và nguồn đã xác thực.
- **Checklist:** [ ] Mỗi dữ liệu có nơi lưu và quyền truy cập; [ ] API có lỗi/validation; [ ] migration và rollback được đánh giá; [ ] secret không vào frontend hoặc Git.
- **Hoàn thành/chuyển tiếp:** Hợp đồng giữa các thành phần đã đủ chi tiết để phát triển song song.
- **Lỗi thường gặp và phòng tránh:** Chọn công nghệ theo sở thích hoặc triển khai trước rồi mới nghĩ về migration; so sánh phương án bằng chi phí vận hành, bảo mật và khả năng phục hồi.

### Giai đoạn 4 — Thiết kế UI/UX

- **Mục tiêu:** Biến tác vụ người dùng thành luồng giao diện nhất quán, dễ hiểu và có thể tiếp cận.
- **Đầu vào:** User Story, nhận diện thương hiệu, thiết kế tham khảo, thiết bị mục tiêu và dữ liệu mẫu đã ẩn danh.
- **Đầu ra:** Luồng màn hình, hệ thống thiết kế, quy tắc trạng thái, responsive và danh sách thành phần tái sử dụng.
- **Các bước:** Phân tích template; xác định token màu/font/spacing; thiết kế điều hướng và phân cấp; bao phủ loading/empty/error/success; kiểm tra biểu mẫu, bảng, modal và chart; xem xét bàn phím, nhãn, độ tương phản và giảm chuyển động.
- **Công cụ:** Browser/DevTools, ảnh tham khảo được phép dùng, [UI_TEMPLATE.md](../templates/UI_TEMPLATE.md) và [UI_UX_GUIDELINES.md](./UI_UX_GUIDELINES.md).
- **SKILL liên quan:** SKILL thiết kế UI/UX chỉ gọi nếu được cung cấp/cho phép; không coi hình tham khảo là quyền sao chép thương hiệu hay nội dung có bản quyền.
- **Checklist:** [ ] Mỗi hành động có phản hồi; [ ] không có nút giả; [ ] breakpoint và dark/light được xác định; [ ] nội dung bàn phím/reader có tên phù hợp.
- **Hoàn thành/chuyển tiếp:** Luồng chính và trạng thái lỗi/rỗng được duyệt trước khi nhân rộng giao diện.
- **Lỗi thường gặp và phòng tránh:** Chỉ kiểm tra màn hình desktop hoặc chỉ thiết kế trạng thái thành công; duyệt trên nhiều kích thước và dữ liệu biên.

### Giai đoạn 5 — Khởi tạo dự án

- **Mục tiêu:** Tạo môi trường có thể dựng lại và triển khai an toàn.
- **Đầu vào:** Kế hoạch/kiến trúc đã duyệt, quyền repository và dịch vụ.
- **Đầu ra:** Repository, cấu hình local/Preview, quy tắc secret, cấu trúc mã nguồn và lệnh test/build.
- **Các bước:** Kiểm tra repository đích và tránh ghi đè; khởi tạo cấu trúc tối thiểu; pin/runtime/dependency phù hợp; thêm `.gitignore`; tạo migration đầu tiên và dữ liệu mẫu chỉ local; kiểm tra lệnh test từ môi trường sạch.
- **Công cụ:** Git, package manager, runtime, CLI của nền tảng, `.env.example` không chứa secret và [AGENT_PROMPT_TEMPLATE.md](../templates/AGENT_PROMPT_TEMPLATE.md).
- **SKILL liên quan:** SKILL bootstrap chỉ dùng nếu đã xác minh và phù hợp công nghệ.
- **Checklist:** [ ] Clean clone chạy được; [ ] không có secret; [ ] Preview tách tài nguyên; [ ] CI chỉ chạy các bước đã được rà soát.
- **Hoàn thành/chuyển tiếp:** Một thành viên khác có thể dựng local từ tài liệu mà không cần dữ liệu production.
- **Lỗi thường gặp và phòng tránh:** Cấu hình local dùng chung với production; dùng binding/credential riêng theo môi trường và kiểm tra trước từng lệnh.

### Giai đoạn 6 — Phát triển chức năng

- **Mục tiêu:** Triển khai từng User Story theo hợp đồng đã duyệt, giữ hành vi ngoài phạm vi.
- **Đầu vào:** Kế hoạch, thiết kế, test cases và nhánh làm việc sạch/đã hiểu.
- **Đầu ra:** Code, test, migration nếu cần, tài liệu API/UX và ghi chú thay đổi.
- **Các bước:** Đọc call sites và prior art; sửa tối thiểu; validate ở server; dùng prepared statements; bảo vệ thao tác ghi bằng transaction/batch/idempotency; xử lý lỗi minh bạch; thêm test lỗi; rà diff trước commit.
- Với chỉnh sửa tồn kho thủ công: xác định sản phẩm theo lô hay cá thể; cập nhật tồn lô/cá thể, lịch sử trước/sau và tổng tồn trong cùng batch; không tạo giao dịch nhập/bán hoặc thay doanh thu/lợi nhuận.
- Với hàng đang về: tách `expected/received` khỏi tồn thực tế, kiểm tra batch/sản phẩm/remaining trong Worker, cập nhật đợt và phiếu nhập/tồn/lịch sử trong cùng D1 batch, test partial/full/retry/concurrency.
- Với lưu báo giá: dùng idempotency key, giữ form element trước await, tách thành công ghi dữ liệu khỏi lỗi refresh phụ và test no success/error toast cùng lúc.
- Với upload Mobile: test vùng nhấn input, accept HEIC/HEIF, decode-to-WebP, cancel, retry, preview và upload readback; phân biệt browser engine giả lập và thiết bị thật.
- **Công cụ:** Git, editor, test runner, type/lint/build hiện có, local D1/R2 hoặc service emulator.
- **SKILL liên quan:** Chọn theo phần việc từ [SKILLS.md](./SKILLS.md); không cài/copy SKILL nội bộ nếu chưa được phép.
- **Checklist:** [ ] Test tái hiện yêu cầu; [ ] không có fallback thành công giả; [ ] cập nhật tài liệu trực tiếp liên quan; [ ] thay đổi không phạm vi không bị stage.
- **Hoàn thành/chuyển tiếp:** Acceptance criteria và test tương ứng đều đạt.
- **Lỗi thường gặp và phòng tránh:** Sửa giao diện nhưng bỏ validation server, hoặc sửa schema mà quên call sites; đi theo toàn bộ luồng từ nhập đến báo cáo.

### Giai đoạn 7 — Tối ưu hệ thống

- **Mục tiêu:** Cải thiện tốc độ, chi phí và khả năng bảo trì mà không làm suy giảm tính đúng đắn.
- **Đầu vào:** Baseline có thể đo, truy vấn/tài nguyên chậm và mục tiêu tối ưu.
- **Đầu ra:** Thay đổi có số liệu trước/sau, giới hạn và hồi quy được kiểm tra.
- **Các bước:** Đo trước; xác định bottleneck; tối ưu truy vấn/index, phân trang, cache, ảnh/bundle; cân nhắc ảnh hưởng dữ liệu mới/cũ; đo lại trên tải đại diện; giữ phương án rollback.
- **Công cụ:** Profiler, query plan, browser network/performance, logs và metrics hiện có.
- **SKILL liên quan:** SKILL tối ưu hiệu năng chỉ được gọi khi có evidence và phạm vi.
- **Checklist:** [ ] Baseline ghi lại; [ ] cache không làm rò dữ liệu riêng tư; [ ] đo latency/size; [ ] correctness và test hồi quy giữ nguyên.
- **Hoàn thành/chuyển tiếp:** Mục tiêu đo lường đạt hoặc đánh đổi được chủ dự án chấp nhận.
- **Lỗi thường gặp và phòng tránh:** Tối ưu cảm tính hoặc thêm cache trước khi đo; yêu cầu evidence và so sánh tương đương.

### Giai đoạn 8 — Kiểm thử

- **Mục tiêu:** Thu thập bằng chứng phù hợp với mức rủi ro và tiêu chí nghiệm thu.
- **Đầu vào:** Build ứng viên, tiêu chí, môi trường test tách biệt và test data không nhạy cảm.
- **Đầu ra:** Kết quả test, lỗi tái hiện được, danh sách rủi ro/gaps và quyết định UAT.
- **Các bước:** Chạy unit/integration/API; kiểm thử lỗi, quyền, retry và concurrency; hồi quy các luồng liên quan; responsive/accessibility; security/performance theo rủi ro; UAT với chủ dự án; lưu phiên bản build và kết quả.
- Với chỉnh sửa tồn kho: test tăng, giảm, về 0, âm/thập phân, mismatch lô/cá thể, lịch sử trước/sau và không phát sinh đơn/phiếu; test trường tùy chọn trống theo quy tắc backend.
- **Công cụ:** Test runner, API client, browser automation, SQL fixture, scanner được phép và [TEST_CHECKLIST.md](./TEST_CHECKLIST.md).
- **SKILL liên quan:** SKILL kiểm thử/bảo mật chỉ dùng nếu có quyền và môi trường được phép.
- **Checklist:** [ ] Không dùng production làm test fixture; [ ] test dữ liệu biên; [ ] phân biệt test chưa chạy với test đạt; [ ] lỗi nghiêm trọng có quyết định rõ.
- **Hoàn thành/chuyển tiếp:** Các test bắt buộc đạt; exceptions được chủ dự án chấp thuận và ghi lại.
- **Lỗi thường gặp và phòng tránh:** Dùng health 200 thay nghiệm thu chức năng; kiểm tra end-to-end các đường đi của người dùng.

### Giai đoạn 9 — Triển khai

- **Mục tiêu:** Đưa đúng artifact đã kiểm thử lên môi trường đích có thể khôi phục.
- **Đầu vào:** Commit đã review, kết quả CI/preview, quyền triển khai và kế hoạch release.
- **Đầu ra:** Phiên bản được triển khai, ghi nhận migration/deployment ID, kiểm tra sau phát hành và rollback được chuẩn bị.
- **Các bước:** Kiểm tra remote/branch và auto-deploy; backup/restore test dữ liệu; deploy Preview; nghiệm thu; xin phê duyệt Production; apply migration; deploy API rồi frontend khi hợp đồng yêu cầu; smoke test; theo dõi lỗi.
- **Công cụ:** GitHub Actions/CLI, Cloudflare Wrangler hoặc CLI tương ứng, health checks và [DEPLOYMENT_CHECKLIST.md](../templates/DEPLOYMENT_CHECKLIST.md).
- **SKILL liên quan:** SKILL triển khai chỉ dùng nếu được xác minh; không giao quyền production chỉ vì SKILL tồn tại.
- **Checklist:** [ ] Commit khớp artifact; [ ] backup có thể đọc; [ ] preview dùng database/storage riêng; [ ] không chạy thao tác phá hủy trên dữ liệu thật; [ ] có owner/rollback.
- **Hoàn thành/chuyển tiếp:** Production smoke tests đạt và stakeholder chấp nhận.
- **Lỗi thường gặp và phòng tránh:** Deploy nhánh khác commit đã push, migration không tương thích hoặc auto deploy ngoài ý muốn; đối chiếu commit/deployment ID và cấu hình trước khi chạy.

### Giai đoạn 10 — Bảo trì và phát triển

- **Mục tiêu:** Giữ hệ thống an toàn, có thể quan sát và thay đổi theo yêu cầu mới.
- **Đầu vào:** Logs/metrics, sự cố, phản hồi người dùng, lịch backup và backlog.
- **Đầu ra:** Bản vá có phân loại mức độ, cập nhật docs, kiểm tra khôi phục và backlog có ưu tiên.
- **Các bước:** Theo dõi health/error/cost; xử lý sự cố theo runbook; kiểm tra backup/restore; quản lý dependency; rà quyền/secret; thu hồi dữ liệu theo chính sách; nhận yêu cầu mới qua giai đoạn 1.
- **Công cụ:** Logging/monitoring của nền tảng, issue tracker, Git, backup store và checklist định kỳ.
- **SKILL liên quan:** SKILL vận hành hoặc khắc phục sự cố chỉ dùng khi có quyền truy cập và phạm vi.
- **Checklist:** [ ] Có người chịu trách nhiệm; [ ] thời hạn retention được biết; [ ] backup được thử khôi phục; [ ] vấn đề chưa giải quyết được ghi nhận.
- **Hoàn thành/chuyển tiếp:** Hệ thống vận hành theo SLA hoặc giới hạn được thông báo cho stakeholder.
- **Lỗi thường gặp và phòng tránh:** Chỉ sao lưu nhưng chưa từng khôi phục; diễn tập khôi phục trên môi trường cô lập.

## Bàn giao

- Ghi phiên bản/commit, URL môi trường, tài liệu chạy, test đã chạy, kết quả, ngoại lệ và người chịu trách nhiệm.
- Tách rõ nội dung chung, nội dung phụ thuộc nền tảng và nội dung riêng theo nghiệp vụ dự án.
- Không ghi mật khẩu, token, dữ liệu khách hàng hoặc secret vào báo cáo hay template.
