# Hướng dẫn UI/UX

## Mục lục

- [Quy tắc tái sử dụng](#quy-tắc-tái-sử-dụng)
- [Design System tham chiếu HVDComputer](#design-system-tham-chiếu-hvdcomputer)
- [Thành phần và trạng thái](#thành-phần-và-trạng-thái)
- [Responsive, theme và accessibility](#responsive-theme-và-accessibility)
- [Kiểm tra trước khi phát hành](#kiểm-tra-trước-khi-phát-hành)

## Quy tắc tái sử dụng

Các nguyên tắc dưới đây áp dụng cho nhiều website; mã màu, logo và tên điều hướng ở phần kế tiếp là nhận diện riêng của HVDComputer.

- Bắt đầu từ công việc người dùng và thứ bậc thông tin, không bắt đầu từ card/animation.
- Dùng token tập trung cho màu, typography, spacing, radius, border, shadow và motion.
- Component dùng chung có cùng hành vi/focus/disabled/error; không nhân bản style gần giống trên từng trang.
- Mỗi trang phải có loading, empty, error, success và disabled states phù hợp; lỗi cần có hành động khắc phục khi có thể.
- Bảng cần tiêu đề cột rõ, định dạng đơn vị, responsive và cách thể hiện dữ liệu rỗng.
- Form cần label bền vững, hint/error gắn với field, thứ tự tab hợp lý, xác nhận thao tác phá hủy.
- Dùng trạng thái màu kèm chữ/icon, không chỉ dựa vào màu sắc.
- Với tình trạng sản phẩm HVDComputer, hiển thị đúng ba nhãn Hàng mới, Hàng lướt và Hàng cũ; `con_bhh` vẫn là mã lưu/API tương thích. Dùng màu riêng có tương phản ở light/dark và không suy diễn chính sách bảo hành từ nhãn.
- Không hiển thị giá vốn, secret, thông tin khách hoặc dữ liệu nội bộ cho đối tượng không có quyền.

## Design System tham chiếu HVDComputer

### Thương hiệu riêng

- Tên hiển thị: **HVDComputer**; logo chính thức ở `HVDComputer/frontend/assets/images/logo-hvdcomputer.png`.
- Màu nhấn hiện tại: xanh `#2563eb`, hover `#1d4ed8`; sidebar xanh đen `#0f172a`.
- Giao diện nền sáng: `#f1f5f9`; card trắng; chữ `#0f172a`; chữ phụ `#64748b`; viền `#e2e8f0`.
- Trạng thái: success `#16a34a`, warning `#f59e0b`, error `#dc2626`, statistic `#9333ea`.
- Dark mode đổi nền/card/chữ/viền bằng CSS custom properties tại `frontend/css/tokens.css`; không hardcode light color vào component dùng chung.
- Logo, tên menu và màu thương hiệu không được đưa vào template dùng chung như giá trị mặc định bắt buộc.

### Typography và khoảng cách

- Font hiện tham chiếu Inter từ Google Fonts, có fallback `system-ui`; cân nhắc kết nối mạng/CSP và fallback khi CDN không khả dụng.
- Token hiện có: spacing cơ sở 16px; sidebar 250px/thu gọn 72px; header 64px; card radius 10px; nút radius 8px; transition khoảng 200ms.
- Dùng spacing theo nhịp token; tránh khoảng trắng mặc định không kiểm soát từ `fieldset`, `h*`, `p` và grid min-content.
- Tiền dùng định dạng địa phương có đơn vị rõ ràng; ngày hiển thị theo quyết định nghiệp vụ và múi giờ đã thống nhất.

### Sidebar và header

- Giữ menu chính nhất quán; active state dựa URL hiện hành, gồm cả URL sạch không có `.html` và trang chi tiết con.
- Icon phải có accessible name phù hợp hoặc `aria-hidden="true"` nếu chỉ trang trí.
- Sidebar thu gọn và mobile drawer không đẩy chiều rộng trang vượt viewport; menu mobile cần vùng đóng và focus dễ thao tác.
- Header thể hiện breadcrumb/tiêu đề, theme và tài khoản; không nhồi thao tác ít dùng vào navigation chính.

## Thành phần và trạng thái

| Thành phần | Quy tắc |
|---|---|
| Card | Một chủ đề/chỉ số; thứ bậc tiêu đề rõ; không lạm dụng viền/shadow |
| Button | Phân biệt primary/secondary/danger; loading và disabled có lý do; click nhiều lần không tạo giao dịch trùng |
| Input | Label hiển thị độc lập placeholder; helper/error liên kết field; hỗ trợ bàn phím |
| Table | Header rõ, sort/filter có trạng thái, phân trang có tổng; trên mobile chọn scroll có kiểm soát hoặc layout thay thế |
| Modal | Tiêu đề, nội dung, focus, Escape/đóng, nút hủy; thao tác xóa cần nêu hậu quả và entity chính xác |
| Toast/status | Báo kết quả ngắn gọn; không thay thế validation gắn với field; lỗi không tự biến mất quá nhanh |
| Trường tùy chọn | Không đặt `required` khi dữ liệu có thể trống; ghi rõ "(không bắt buộc)" và chuẩn hóa giá trị trống theo quy ước backend |
| Hàng đang về | Dùng màu cam, tách khỏi màu tình trạng sản phẩm; luôn hiển thị số lượng thực tế và số đang về riêng, không gộp vào tồn có thể bán |
| Upload ảnh Mobile | File input phải có vùng nhấn đủ lớn, accept JPEG/PNG/WebP/HEIC/HEIF, preview và trạng thái tải; không dùng input 1px/clip làm nút vô hình |
| Loading | Skeleton hoặc trạng thái tải chỉ khi hữu ích; tránh màn hình trắng; bảo vệ race response |
| Empty state | Nêu nguyên nhân có thể hiểu và hành động tiếp theo; phân biệt không có dữ liệu với lỗi tải |
| Chart | Có tiêu đề, đơn vị, trạng thái không dữ liệu/lỗi, legend/keyboard khi tương tác |

## Responsive, theme và accessibility

- Kiểm tra tối thiểu màn hình rộng, tablet, điện thoại hẹp; HVDComputer hiện có breakpoint quanh 1024px, 767px và 560px trong stylesheet.
- Trên mobile, input/select/textarea có cỡ chữ tối thiểu 16px để tránh Safari tự zoom khi focus; không khóa pinch zoom trong viewport.
- Trường tiền dùng text + `inputmode="numeric"`, placeholder `0`, helper tiền dùng chung và giữ caret khi định dạng; API nhận số nguyên không có dấu phân cách.
- Kiểm tra body scroll width, bảng dài, dialog, biểu mẫu nhiều cột, menu và vùng thao tác cảm ứng.
- Theme đổi bằng class/body tokens; trạng thái phải giữ được sau điều hướng theo cơ chế hiện có.
- Hỗ trợ `prefers-reduced-motion`; không dùng animation làm điều kiện duy nhất để hiểu trạng thái.
- Kiểm tra semantic heading, label, alt text, focus visible, contrast, keyboard-only, aria-live đúng mức và tên accessible cho control.
- Không kết luận accessibility đạt chỉ vì có `aria-*`; cần kiểm thử bàn phím và screen reader phù hợp.

## Kiểm tra trước khi phát hành

- Dùng [TEST_CHECKLIST.md](./TEST_CHECKLIST.md) cho checklist chung và [../TEST_CHECKLIST.md](../TEST_CHECKLIST.md) cho tám trang HVDComputer.
- Với mọi thay đổi dùng chung (CSS, menu, auth, dialog), rà lại cả tám trang chính.
- Kiểm tra cùng dữ liệu rỗng, dài, tiếng Việt có dấu, lỗi API, mobile và dark mode.
- Ghi rõ trang/trình duyệt/kích thước đã kiểm tra; không tuyên bố test trên thiết bị thật nếu chỉ dùng emulation.
