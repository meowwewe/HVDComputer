# Bắt đầu dự án website mới bằng playbook

## Mục lục

- [Bộ tài liệu](#bộ-tài-liệu)
- [Quy trình sử dụng](#quy-trình-sử-dụng)
- [Prompt mẫu hoàn chỉnh](#prompt-mẫu-hoàn-chỉnh)
- [Kiểm soát an toàn](#kiểm-soát-an-toàn)

## Bộ tài liệu

1. Đọc [AGENTS.md](./AGENTS.md) để biết quy tắc làm việc bắt buộc và ràng buộc của repository.
2. Theo [quy trình tổng thể](./docs/MASTER_WORKFLOW.md).
3. Dùng [SKILLS.md](./docs/SKILLS.md) để chọn nội dung đã xác minh; SKILL đề xuất không có nghĩa đã cài hoặc được phép gọi.
4. Chọn template cần thiết trong [templates/](./templates/):
   - [PROJECT_REQUIREMENTS.md](./templates/PROJECT_REQUIREMENTS.md)
   - [PROJECT_PLAN.md](./templates/PROJECT_PLAN.md)
   - [UI_TEMPLATE.md](./templates/UI_TEMPLATE.md)
   - [DATABASE_TEMPLATE.md](./templates/DATABASE_TEMPLATE.md)
   - [API_TEMPLATE.md](./templates/API_TEMPLATE.md)
   - [AGENT_PROMPT_TEMPLATE.md](./templates/AGENT_PROMPT_TEMPLATE.md)
   - [DEPLOYMENT_CHECKLIST.md](./templates/DEPLOYMENT_CHECKLIST.md)
5. Đọc architecture/security/database/deploy guide phù hợp nền tảng đã chọn; không mặc định dùng stack HVDComputer.

## Quy trình sử dụng

1. Sao chép playbook và template vào repository mới hoặc thư mục tài liệu dự án.
2. Điền tên dự án, mô tả, mục tiêu và người dùng mục tiêu.
3. Cung cấp yêu cầu nghiệp vụ, module, ngoài phạm vi và tiêu chí nghiệm thu.
4. Cung cấp template/ảnh giao diện mà bạn có quyền sử dụng; ghi nguồn/license.
5. Nêu frontend/backend/database/storage/hosting/domain mong muốn hoặc yêu cầu phân tích phương án.
6. Ghi rõ bảo mật, privacy, accessibility, timezone, định dạng, chi phí và giới hạn dữ liệu.
7. Yêu cầu Agent đọc `AGENTS.md`, kiểm tra code hiện có/Git/schema/config/tests trước khi sửa.
8. Cho Agent lập kế hoạch User Story và câu hỏi mở; chủ dự án quyết định các vấn đề dữ liệu, chi phí, bảo mật hoặc phạm vi đáng kể.
9. Duyệt kiến trúc, UI, API và schema trước khi thực hiện các thay đổi rủi ro cao.
10. Phát triển từng module; chạy test và cập nhật tài liệu sau mỗi lát cắt.
11. Kiểm tra Preview, nghiệm thu, xin approval trước Production, backup/restore verify và theo dõi phát hành.
12. Bàn giao commit/deployment ID, test evidence, hạn chế còn lại, runbook, backup và owner bảo trì.

## Prompt mẫu hoàn chỉnh

Sao chép prompt dưới đây và thay các placeholder trong ngoặc vuông:

```text
Hãy xây dựng/cập nhật website [TÊN DỰ ÁN] trong repository hiện tại.

Mục tiêu dự án:
[MỤC TIÊU VÀ VẤN ĐỀ CẦN GIẢI QUYẾT]

Người dùng mục tiêu:
[NHÓM NGƯỜI DÙNG, QUYỀN VÀ TÁC VỤ]

Yêu cầu nghiệp vụ và module:
[DANH SÁCH YÊU CẦU CỤ THỂ, INPUT, OUTPUT]

Tiêu chí nghiệm thu:
[KẾT QUẢ CÓ THỂ QUAN SÁT/ĐO LƯỜNG]

Ngoài phạm vi:
[CÁC VIỆC KHÔNG ĐƯỢC THỰC HIỆN]

Giao diện tham khảo:
[ĐƯỜNG DẪN/ẢNH/TEMPLATE VÀ QUYỀN SỬ DỤNG]

Nền tảng dự kiến:
Frontend: [STACK]
Backend/API: [STACK]
Database: [DATABASE]
Storage: [STORAGE]
Hosting/domain: [HOSTING / DOMAIN]

Ràng buộc bảo mật, privacy, accessibility, locale, timezone và chi phí:
[CHI TIẾT]

Quy trình bắt buộc:
1. Đọc AGENTS.md, docs/MASTER_WORKFLOW.md, docs/SKILLS.md và tài liệu dự án liên quan.
2. Kiểm tra Git status/branch/history, cấu trúc, cấu hình, schema và test hiện tại trước khi thay đổi.
3. Phân biệt nội dung đã xác minh, giả định, câu hỏi mở và đề xuất SKILL.
4. Lập kế hoạch theo User Story; hỏi tôi trước quyết định đáng kể về dữ liệu, quyền, chi phí, kiến trúc hoặc phạm vi.
5. Giữ nguyên chức năng và dữ liệu ngoài phạm vi; không tạo dự án mới nếu repository hiện tại cần được cập nhật.
6. Thực hiện trực tiếp từng module, bổ sung test cho hành vi mới và cập nhật tài liệu.
7. Không chứa secret/PII trong Git; không dùng Production làm test fixture.
8. Chỉ commit/push theo quyền được cấp. Chỉ migration/deploy Production khi có approval, backup đã xác minh, test/Preview đạt.
9. Cuối cùng báo cáo file thay đổi, test thực tế, migration, hạn chế/chưa xác minh, branch/commit/push và trạng thái triển khai.
```

## Kiểm soát an toàn

- Không cung cấp mật khẩu, token hoặc production database dump trong prompt.
- Khi có repository, yêu cầu Agent kiểm tra nguồn hiện hữu thay vì suy đoán từ template.
- Không chấp nhận kết quả tự ghi “đã test/đã deploy” nếu không có output/version thực tế.
- Yêu cầu duyệt rõ trước khi thay đổi Production, dữ liệu, phân quyền hoặc phát sinh chi phí.
