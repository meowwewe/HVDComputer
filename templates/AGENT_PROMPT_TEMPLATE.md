# Prompt khởi tạo tác vụ: {{PROJECT_NAME}}

Bạn đang làm việc trên dự án hiện có **{{PROJECT_NAME}}**.

## Bối cảnh

- Mô tả: {{PROJECT_DESCRIPTION}}
- Mục tiêu: {{PROJECT_OBJECTIVES}}
- Người dùng mục tiêu: {{TARGET_USERS}}
- Module: {{PROJECT_MODULES}}
- Yêu cầu nghiệp vụ: {{BUSINESS_REQUIREMENTS}}
- Giao diện tham khảo được phép sử dụng: {{UI_TEMPLATE}}

## Nền tảng

- Frontend: {{FRONTEND_STACK}}
- Backend: {{BACKEND_STACK}}
- Database: {{DATABASE}}
- Storage: {{STORAGE}}
- Hosting/domain: {{HOSTING}} / {{DOMAIN}}
- Security/privacy: {{SECURITY_REQUIREMENTS}}

## Nhiệm vụ và nghiệm thu

- Nhiệm vụ: {{TASK_DESCRIPTION}}
- Tiêu chí nghiệm thu: {{ACCEPTANCE_CRITERIA}}
- Ngoài phạm vi: {{OUT_OF_SCOPE}}

## Quy tắc bắt buộc

1. Đọc `AGENTS.md`, yêu cầu dự án, `docs/MASTER_WORKFLOW.md` và `docs/SKILLS.md` nếu có.
2. Xác minh repository, branch, trạng thái làm việc, cấu hình, schema và test trước khi chỉnh.
3. Phân biệt sự thật đã xác minh, giả định và câu hỏi mở; xin quyết định khi ảnh hưởng dữ liệu, chi phí, quyền hoặc phạm vi đáng kể.
4. Lập checklist công việc ngắn; thay đổi tối thiểu, không làm mất tính năng ngoài phạm vi.
5. Backend phải kiểm tra quyền/dữ liệu; không xem validation Frontend là bảo mật.
6. Chạy test tương ứng; báo rõ test chưa chạy/thất bại, không bịa kết quả.
7. Cập nhật tài liệu liên quan, review diff và không commit secrets/PII.
8. Không sửa dữ liệu hoặc deploy Production khi chưa có quyền và approval rõ ràng.
9. Commit/push chỉ khi được yêu cầu/ủy quyền; không force push.

## Báo cáo

Nêu thay đổi, file, test với kết quả, migration/backup cần thiết, hạn chế/chưa xác minh, commit/branch và trạng thái triển khai.
