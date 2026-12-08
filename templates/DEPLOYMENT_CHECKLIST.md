# Checklist triển khai: {{PROJECT_NAME}}

## Thông tin phát hành

- [ ] Môi trường: {{ENVIRONMENT}}
- [ ] Commit/artifact: {{COMMIT_OR_ARTIFACT}}
- [ ] Branch: {{BRANCH}}
- [ ] Owner/approver/on-call: {{APPROVERS}}
- [ ] Thời gian/cửa sổ release: {{RELEASE_WINDOW}}
- [ ] Dịch vụ/tài nguyên đích: {{HOSTING}} / {{DATABASE}} / {{STORAGE}}

## Trước triển khai

- [ ] Phạm vi và acceptance criteria được duyệt: {{ACCEPTANCE_CRITERIA}}
- [ ] Working tree/diff sạch; không stage file ngoài phạm vi.
- [ ] CI/unit/integration/API tests đã chạy và đạt.
- [ ] Preview đã dùng tài nguyên riêng và được nghiệm thu.
- [ ] Secret scan/dependency review/security checks phù hợp đạt.
- [ ] Auto-deploy/branch mapping đã được kiểm tra.
- [ ] Migration đã thử trên bản sao dữ liệu; backup tạo và restore verification đạt.
- [ ] Rollback/forward-fix, RPO/RTO và người quyết định đã thống nhất.
- [ ] Production approval được ghi nhận; không có dữ liệu test trong release.

## Triển khai

- [ ] Xác nhận account/project/environment trước lệnh có side effect.
- [ ] Apply migration theo kế hoạch: {{MIGRATION_SEQUENCE}}
- [ ] Deploy API/backend: {{BACKEND_DEPLOYMENT}}
- [ ] Deploy frontend/static app: {{FRONTEND_DEPLOYMENT}}
- [ ] Xác minh version, binding, environment variable và domain.
- [ ] Không chạy lệnh destructive hoặc test giao dịch trên dữ liệu thật.

## Sau triển khai

- [ ] Health/API proxy/status HTTP đạt.
- [ ] Auth và luồng nghiệp vụ quan trọng đạt theo test an toàn.
- [ ] Static assets/font/image/download có MIME và tải đúng.
- [ ] Logs/metrics không có lỗi nghiêm trọng; theo dõi trong {{MONITORING_WINDOW}}.
- [ ] Migration ledger/integrity đã xác minh.
- [ ] Commit, deployment ID, thời điểm và kết quả được ghi vào {{RELEASE_RECORD}}.
- [ ] Hạn chế, lỗi chưa xử lý và thông báo người dùng được ghi rõ.

## Rollback/incident

- Trigger rollback: {{ROLLBACK_TRIGGER}}
- Code rollback: {{CODE_ROLLBACK}}
- Data restore/forward-fix: {{DATA_RECOVERY}}
- Người có quyền quyết định: {{DECISION_OWNER}}
- Ghi nhận sự cố: {{INCIDENT_RECORD}}
