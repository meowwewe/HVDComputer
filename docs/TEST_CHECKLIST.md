# Checklist kiểm thử website dùng chung

> Đây là checklist để lập kế hoạch kiểm thử, không phải kết quả đã chạy. Ghi môi trường, commit, test data, người kiểm thử và bằng chứng cho từng lượt. Checklist HVDComputer tám trang ở [../TEST_CHECKLIST.md](../TEST_CHECKLIST.md); lịch sử kết quả ở [KIEM_THU.md](./KIEM_THU.md).

## Thông tin lượt kiểm thử

| Trường | Giá trị |
|---|---|
| Dự án / build / commit | |
| Môi trường và URL | |
| Trình duyệt / thiết bị | |
| Tester / ngày | |
| Tài khoản / quyền test | |
| Bộ dữ liệu / cách làm sạch | |
| Kết quả tổng | Chưa chạy / Đạt / Không đạt / Bị chặn |

## Chức năng và nghiệp vụ

- [ ] Mỗi tiêu chí nghiệm thu có test case, kết quả mong đợi và kết quả thực tế.
- [ ] Luồng chính hoàn tất từ UI đến API và persistence.
- [ ] Trạng thái không dữ liệu, một bản ghi, nhiều bản ghi và dữ liệu dài.
- [ ] Biên hợp lệ/không hợp lệ: thiếu field, null, chuỗi dài, enum sai, số âm/lớn, ngày đảo.
- [ ] Validation phía server hoạt động khi bỏ qua Frontend validation.
- [ ] Quyền sở hữu/role được kiểm tra trên từng thao tác API, kể cả request sửa thủ công.
- [ ] Submit trùng, refresh, back/forward, retry sau timeout và double click.
- [ ] Thao tác concurrent không làm mất cập nhật hoặc phá invariant.
- [ ] Hủy/đổi trả/điều chỉnh làm tổng hợp và lịch sử nhất quán.
- [ ] Thông báo thành công chỉ hiển thị sau khi server xác nhận.

## Giao diện và trải nghiệm

- [ ] Loading, empty, error, success, disabled và retry.
- [ ] Label/hint/error dễ hiểu; không phụ thuộc placeholder.
- [ ] Điều hướng, breadcrumb, active state, modal và focus.
- [ ] Bảng dài, tìm kiếm, filter, sort, phân trang, reset filter.
- [ ] Số tiền, ngày, timezone, đơn vị và text tiếng Việt.
- [ ] Trên mobile, input/select/textarea tối thiểu 16px; focus không tự zoom, nhưng người dùng vẫn pinch zoom được.
- [ ] Ô tiền dùng placeholder thay cho số 0 mặc định; nhập/xóa ở đầu, giữa và cuối, dán giá trị có dấu chấm; payload API là số nguyên an toàn.
- [ ] Font/icon/image tải lỗi có fallback rõ ràng.
- [ ] Responsive ở desktop, tablet và mobile; không tràn ngang.
- [ ] Light/Dark nếu sản phẩm hỗ trợ; contrast và state color.
- [ ] Keyboard-only, focus visible, semantic heading, accessible name/alt text.
- [ ] `prefers-reduced-motion` và không truyền trạng thái chỉ bằng màu/animation.

## API

- [ ] Endpoint đúng method/path, auth và role; health không bị nhầm là nghiệm thu nghiệp vụ.
- [ ] Status code, response envelope, content type và error message.
- [ ] CORS allowlist và credential behavior; origin lạ bị từ chối đúng.
- [ ] Timeout, network loss, malformed JSON, body quá lớn, request cancellation.
- [ ] Prepared statements/allowlist sort; pagination cap và query bounds.
- [ ] Idempotency/conflict behavior và response cho stale state.
- [ ] Không trả secret, stack trace, SQL nội bộ hoặc PII không cần.
- [ ] API contract/docs, Frontend client và fixtures tương thích.

## Database và storage

- [ ] Migration từ schema rỗng và từ bản sao dữ liệu hiện hữu.
- [ ] Migration rerun/ledger, unique/FK/check/index/trigger.
- [ ] Rollback khi statement thất bại giữa batch.
- [ ] Tồn, tiền, số lượng, quan hệ và snapshot sau ghi.
- [ ] Xóa/sửa giữ lịch sử và audit theo policy.
- [ ] Backup tồn tại, có kích thước hợp lý, restore thử và integrity check.
- [ ] Storage upload/GET/delete, ownership, MIME/signature, byte limit.
- [ ] Orphan/shared object cleanup và retry khi database/storage lỗi lệch nhau.
- [ ] Dữ liệu test cô lập, không lấy Production làm fixture.

## Bảo mật và privacy

- [ ] Login/logout, session expiry, brute-force/abuse limits.
- [ ] Authorization theo từng route và object.
- [ ] CSRF, XSS, SQL injection, CORS và security headers theo threat model.
- [ ] Upload polyglot/mime spoofing/oversize/path traversal nếu áp dụng.
- [ ] Secret scan, dependency review và quyền cấu hình CI/CD.
- [ ] PII tối thiểu hóa trong API, log, export, backup và test artifacts.
- [ ] Security findings được phân loại; chưa chạy test không được đánh dấu đạt.

## Hiệu năng và độ tin cậy

- [ ] Có baseline, dataset và mục tiêu đo.
- [ ] Query plan/index, pagination và response payload.
- [ ] Cold start/cache/CDN, ảnh lớn và bundle tải ngoài.
- [ ] Tải bình thường, đỉnh và stress test chỉ ở môi trường được phép.
- [ ] Retry/backoff/timeouts không nhân đôi side effect.
- [ ] Logging/metrics có thể chẩn đoán nhưng không chứa dữ liệu nhạy cảm.

## Regression, UAT và triển khai

- [ ] Tính năng liên quan trực tiếp và các shared components được hồi quy.
- [ ] Chủ dự án/người dùng đại diện ký nghiệm thu theo criteria.
- [ ] Preview dùng binding/database/storage riêng.
- [ ] Commit, artifact/deployment ID, environment và migration ledger khớp.
- [ ] Production release có approval, backup, rollback/forward-fix plan.
- [ ] Smoke test sau triển khai và theo dõi lỗi/latency.
- [ ] Release notes, docs, hạn chế còn lại và hỗ trợ sau phát hành.
