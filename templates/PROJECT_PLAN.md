# Kế hoạch dự án: {{PROJECT_NAME}}

## Bối cảnh và mục tiêu

- Mô tả: {{PROJECT_DESCRIPTION}}
- Mục tiêu: {{PROJECT_OBJECTIVES}}
- Người dùng: {{TARGET_USERS}}
- Yêu cầu nguồn: {{REQUIREMENTS_SOURCE}}

## Module và ưu tiên

| Module/Story | Ưu tiên | Phụ thuộc | Rủi ro | Tiêu chí nghiệm thu |
|---|---|---|---|---|
| {{PROJECT_MODULE}} | {{PRIORITY}} | {{DEPENDENCIES}} | {{RISK}} | {{ACCEPTANCE_CRITERIA}} |

## User Story

### {{STORY_ID}} — {{STORY_TITLE}}

- **Mô tả:** Là {{USER_ROLE}}, tôi muốn {{ACTION}} để {{OUTCOME}}.
- **Đầu vào:** {{INPUTS}}
- **Đầu ra:** {{OUTPUTS}}
- **Tiêu chí nghiệm thu:**
  - [ ] {{ACCEPTANCE_CRITERION}}
- **Phụ thuộc:** {{DEPENDENCIES}}
- **Trạng thái:** Chưa thực hiện / Đang thực hiện / Đang kiểm thử / Hoàn thành / Bị chặn
- **Test và bằng chứng:** {{TEST_EVIDENCE}}
- **Commit/PR:** {{CHANGE_REFERENCE}}

## Giai đoạn và cổng kiểm soát

| Giai đoạn | Kết quả | Điều kiện hoàn tất | Người duyệt |
|---|---|---|---|
| Tiếp nhận và phân tích | {{REQUIREMENTS_OUTPUT}} | {{REQUIREMENTS_GATE}} | {{OWNER}} |
| Thiết kế | {{DESIGN_OUTPUT}} | {{DESIGN_GATE}} | {{OWNER}} |
| Khởi tạo | {{BOOTSTRAP_OUTPUT}} | {{BOOTSTRAP_GATE}} | {{OWNER}} |
| Phát triển | {{IMPLEMENTATION_OUTPUT}} | {{IMPLEMENTATION_GATE}} | {{OWNER}} |
| Kiểm thử/UAT | {{TEST_OUTPUT}} | {{TEST_GATE}} | {{OWNER}} |
| Triển khai | {{RELEASE_OUTPUT}} | {{RELEASE_GATE}} | {{OWNER}} |
| Bảo trì | {{OPERATIONS_OUTPUT}} | {{OPERATIONS_GATE}} | {{OWNER}} |

## Kế hoạch kiểm thử

- Unit/integration/API: {{AUTOMATED_TESTS}}
- UI/responsive/accessibility: {{UI_TESTS}}
- Security/performance: {{NON_FUNCTIONAL_TESTS}}
- Test data và môi trường: {{TEST_ENVIRONMENT}}
- Không kiểm thử trên Production bằng thao tác phá hủy.

## Rủi ro, quyết định và tiến độ

| Rủi ro/quyết định | Xác suất/tác động | Giảm thiểu/owner | Trạng thái |
|---|---|---|---|
| {{RISK_OR_DECISION}} | {{PROBABILITY_AND_IMPACT}} | {{MITIGATION_AND_OWNER}} | {{STATUS}} |

Không đánh dấu “Hoàn thành” nếu chưa có kết quả hoạt động và bằng chứng test.
