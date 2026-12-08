# HVDCOMPUTER --- YÊU CẦU NÂNG CẤP TOÀN BỘ UI/UX

## 1. Mục tiêu và phạm vi

Nâng cấp trực tiếp dự án HVDComputer theo mẫu Dashboard đã thống nhất: phong cách công nghệ, lấy cảm hứng từ Tabler, sidebar xanh đen, nền sáng, thẻ thống kê và bảng hiện đại. Tham khảo https://preview.tabler.io/ và https://github.com/tabler/tabler. Không sao chép thương hiệu của template.

-   Giữ HTML, CSS, JavaScript; không chuyển sang React, Vue hay framework SPA khác.
-   Giữ FE và BE riêng, Cloudflare Pages, Workers, D1 và R2 hiện tại. Không tạo repository mới nếu HVDComputer đã tồn tại.
-   Đọc mã nguồn, API, schema và các quy tắc nghiệp vụ trước khi sửa. Không thay dữ liệu thật bằng dữ liệu mẫu, không xóa dữ liệu, không reset D1, không đưa bí mật vào Git.
-   Toàn bộ giao diện, thông báo, trạng thái, hóa đơn và báo giá bằng tiếng Việt; giữ enum nội bộ nếu cần.
-   Giữ đúng 8 mục menu; không khôi phục các trường đã yêu cầu bỏ. Ưu tiên yêu cầu mới nhất khi có mâu thuẫn.

## 2. Design System

``` css
:root {
  --mau-chu-dao: #2563EB;
  --mau-chu-dao-hover: #1D4ED8;
  --mau-menu: #0F172A;
  --mau-chu-menu: #CBD5E1;
  --mau-nen: #F1F5F9;
  --mau-the: #FFFFFF;
  --mau-chu: #0F172A;
  --mau-chu-phu: #64748B;
  --mau-vien: #E2E8F0;
  --mau-thanh-cong: #16A34A;
  --mau-canh-bao: #F59E0B;
  --mau-loi: #DC2626;
  --mau-thong-ke: #9333EA;
  --rong-sidebar: 250px;
  --rong-sidebar-thu-gon: 72px;
  --cao-header: 64px;
  --bo-goc: 10px;
  --bo-goc-nut: 8px;
  --khoang-cach: 16px;
  --hieu-ung: 200ms ease;
  --bong-nhe: 0 2px 8px rgba(15,23,42,.06);
}
```

Font Inter hỗ trợ tiếng Việt, fallback system-ui; nội dung 14px, tiêu đề trang 26--28px, tiêu đề thẻ 16--18px, KPI 24--30px. Input cao 42px; khoảng cách 16--24px. Dùng thống nhất Lucide hoặc Tabler Icons, không emoji. Bóng nhẹ, hạn chế gradient. Tạo CSS dùng chung cho button, card, table, form, badge, modal, toast, skeleton, empty state và pagination. Nút chính xanh dương, xác nhận xanh lá, xóa đỏ. Bảo đảm tương phản, focus bàn phím, nhãn input và trạng thái disabled.

## 3. Sidebar và Header

Sidebar cố định bên trái, logo CPU và HVDComputer trắng, nền #0F172A. Menu theo thứ tự: Tổng quan, Sản phẩm, Danh mục, Nhập hàng, Bán hàng, Báo giá Build PC, Kiểm tra bảo hành, Khách hàng. Mục hiện tại nền #2563EB chữ trắng, xác định theo URL kể cả trang chi tiết. Hover sáng nhẹ; thu gọn 72px chỉ còn icon và tooltip; lưu lựa chọn localStorage. Mobile dùng drawer có overlay, đóng bằng Escape. Header cao 64px, nền trắng, nút thu gọn, breadcrumb, chuyển sáng/tối, tài khoản và các chức năng tài khoản hiện có. Không thêm mục menu. Dark Mode áp dụng đồng bộ form, bảng, biểu đồ, modal; lưu lựa chọn. Không làm thay đổi xác thực.

## 4. Tổng quan

-   Tiêu đề, mô tả và bộ lọc thời gian.
-   Bốn KPI một hàng desktop: Doanh thu (xanh dương), Lợi nhuận (xanh lá), Linh kiện tồn kho (tím), Đơn hàng (cam). Icon nền nhạt, số lớn, thông tin bổ sung.
-   Hàng biểu đồ: doanh thu/lợi nhuận dạng cột 65%, tỷ lệ hàng mới/cũ dạng donut 35%. Chart.js, tooltip VNĐ, responsive.
-   Phía dưới: đơn hàng gần đây, phiếu nhập gần đây, sản phẩm bán chạy, cảnh báo tồn thấp.
-   Dùng dữ liệu API thật; doanh thu và lợi nhuận theo nghiệp vụ hiện hành, không tính giá vốn bằng giá nhập mới nhất nếu đã có giá vốn lịch sử. Không giả lập tăng trưởng; thiếu dữ liệu thì hiển thị chưa có dữ liệu. Tồn kho là ảnh chụp hiện tại nếu không có lịch sử tồn theo kỳ, ghi rõ. Bộ lọc áp dụng cho các chỉ số theo kỳ.

## 5. Sản phẩm

Thanh tìm kiếm tên/mã/sê-ri, lọc danh mục, thương hiệu, tình trạng, tồn kho; phân trang, xuất Excel hiện có, chuyển bảng/lưới. Không có form thêm sản phẩm mẫu. - Lưới: ảnh R2 tỷ lệ đồng nhất, danh mục, tên, nhãn Hàng mới/Hàng cũ, giá bán, tồn kho, nút sửa/xóa. Desktop 3--4 cột, tablet 2, mobile 1--2 tùy chiều rộng. - Bảng: ảnh, mã, tên, danh mục, tình trạng, tồn, giá, trạng thái, thao tác. - Click sản phẩm mở chi tiết: bộ ảnh, thông số, sê-ri thật, giá nhập/bán, bảo hành, tồn và lịch sử giao dịch. Có placeholder nếu ảnh lỗi. - Sửa/xóa qua API cập nhật D1; xác nhận trước xóa; không xóa cứng sản phẩm có lịch sử hoặc còn tồn, bảo toàn hóa đơn/bảo hành; dùng cơ chế lưu trữ/xóa mềm phù hợp nghiệp vụ. Không hiển thị mã cá thể thay sê-ri. Không thay đổi giá và thông tin lịch sử khi sửa sản phẩm.

## 6. Danh mục

Dạng thẻ grid có icon CPU, Mainboard, RAM, VGA, SSD, HDD, PSU, Case, Tản nhiệt, Màn hình, Bàn phím, Chuột, Phụ kiện nếu tương ứng danh mục thực tế. Dùng danh mục D1 hiện có (mẫu dự kiến 13), không tự tạo hoặc ép số lượng. Hiển thị tên, số sản phẩm, tồn nếu có; click lọc sản phẩm; giữ chức năng quản lý danh mục hiện hành.

## 7. Nhập hàng

Một card biểu mẫu duy nhất, không tách khung Thông tin sản phẩm và Thông tin giao dịch. Grid 3/2/1 cột theo màn hình. - Bỏ Thao tác, Mã cá thể, Ngoại hình, Ngoại hình từng chiếc, Nguồn nhập, Tìm sản phẩm và ô Sản phẩm riêng. Không bắt buộc các trường đã bỏ ở BE. - Ô Tên sản phẩm có autocomplete; chọn gợi ý rõ ràng để nhập thêm, nếu không chọn thì tạo mới theo quy tắc chống trùng hiện có. Không tự gộp chỉ vì trùng tên, đặc biệt hàng cũ/mới. - Các trường còn lại: mã tự sinh, tên, danh mục, thương hiệu, tình trạng, sê-ri tùy chọn, số lượng, giá nhập/bán, bảo hành, tồn tối thiểu, thông số, ghi chú sản phẩm, ngày nhập, người bán/nhà cung cấp, điện thoại, phương thức thanh toán, chi phí phát sinh, ghi chú phiếu. Giữ dữ liệu giao dịch khi thêm nhiều dòng. - Vùng kéo thả ảnh có preview, bỏ ảnh, đếm ảnh, JPG/PNG/WebP; sản phẩm mới tối thiểu 1 tối đa 5, nhập thêm không ép tải lại ảnh đã có. Kiểm tra FE và BE, lưu R2 theo cơ chế hiện hành. - Bảng phiếu: ảnh, tên, tình trạng, sê-ri, số lượng, giá nhập, bảo hành, thành tiền, bỏ dòng. Có sê-ri quản lý từng chiếc, không sê-ri quản lý theo lô; không trùng sê-ri theo quy tắc hiện hành. - Cho phép nhập chung hàng cũ/mới; tình trạng theo từng dòng. Tổng phiếu gồm chi phí phát sinh theo nghiệp vụ. Nút xác nhận xanh lá, chống gửi hai lần. Chỉ cập nhật tồn khi xác nhận thành công. Lịch sử nhập phía dưới có tìm kiếm, chi tiết.

## 8. Bán hàng

POS hai vùng 60/40 trên desktop, xếp dọc mobile. Bên trái tìm tên/mã/sê-ri, lọc danh mục, ảnh, giá, tồn và nút thêm. Bên phải thông tin khách hàng, tên/SĐT, ngày bán, danh sách linh kiện, sê-ri thật, số lượng, đơn giá, giảm giá từng dòng/đơn theo nghiệp vụ, phương thức thanh toán, ghi chú, tổng thanh toán lớn màu xanh, nút hoàn thành xanh lá. - Tăng/giảm/bỏ dòng, chọn đúng sê-ri còn tồn, không bán vượt tồn hoặc bán trùng sê-ri; kiểm tra BE khi xác nhận, chống gửi lặp. - Tự tạo/cập nhật khách hàng theo luồng bán hàng hiện tại, không tạo trùng tùy tiện. - Đơn hàng gần đây bên dưới: tìm kiếm, lọc ngày, chi tiết, in hóa đơn. Hiển thị Hoàn thành thay hoan_thanh; Tiền mặt thay tien_mat và các enum khác tương ứng.

## 9. Báo giá Build PC (phần tiếp nối)

Tham khảo bố cục https://hacom.vn/buildpc theo ảnh mẫu đã cung cấp, không sao chép banner hoặc màu đỏ HACOM. Dùng danh mục thực tế hiện có, mỗi danh mục một dòng nền trắng/xám xen kẽ, icon và nút xanh "+ Chọn \[danh mục\]". - Khi chọn, mở modal có tìm kiếm, lọc hàng cũ/mới, ảnh R2, tên, thông số, giá, tồn kho, phân trang. Chọn xong đóng modal và cập nhật dòng. - Dòng đã chọn hiển thị ảnh, tên, tình trạng, số lượng, giá, bảo hành, thành tiền, nút đổi và bỏ. Cho phép nhiều linh kiện cùng danh mục khi phù hợp (RAM, SSD, quạt...). - Tổng cấu hình cập nhật tức thời, có giảm giá và chi phí lắp ráp nếu nghiệp vụ hỗ trợ; thông tin khách hàng, ngày báo giá, ghi chú. Không bắt buộc chọn đủ mọi danh mục. - Lưu/mở lại báo giá theo chức năng hiện có. Báo giá không tự trừ tồn, không tự tạo đơn bán. Cảnh báo hết hàng; không khẳng định tương thích phần cứng khi thiếu thông số. - Xuất PNG, Excel (.xlsx), PDF qua chức năng in/lưu PDF hoặc xuất trực tiếp nếu đã có. File có logo/tên HVDComputer, mã/ngày báo giá, khách hàng nếu có, danh sách linh kiện, tình trạng, SL, giá, bảo hành, thành tiền, giảm giá, tổng tiền, ghi chú. Không lộ giá vốn hoặc ID nội bộ. Tiếng Việt không lỗi font, tiền VNĐ, bố cục A4, không cắt bảng; PNG đủ độ phân giải. Không bịa địa chỉ/SĐT cửa hàng.

## 10. Kiểm tra bảo hành

Card tra cứu nổi bật, icon shield-check, một ô tìm kiếm hỗ trợ SĐT, sê-ri, tên KH, mã bảo hành. Enter hoặc nút Tra cứu. Tìm qua API, chuẩn hóa khoảng trắng/SĐT phù hợp; hiển thị nhiều kết quả nếu trùng tên. Kết quả gồm tên sản phẩm, sê-ri thật, mã bảo hành, khách hàng, ngày mua, thời hạn, ngày hết hạn, trạng thái Còn bảo hành/Hết hạn/Không bảo hành. Dùng dữ liệu tại thời điểm bán; không suy ra từ bảo hành hiện tại của sản phẩm. Có loading, không tìm thấy, lỗi và thử lại. Giữ quyền truy cập, không công khai dữ liệu khách hàng.

## 11. Khách hàng

Không khôi phục form thêm khách hàng thủ công. Khách hàng tự tạo/cập nhật từ Bán hàng. KPI tổng khách, khách mua lại, khách mới tháng này nếu dữ liệu hỗ trợ. Bảng có mã, họ tên, SĐT, địa chỉ, số đơn, tổng chi tiêu, tìm kiếm, phân trang, xuất Excel. Click mở chi tiết và lịch sử mua hàng/bảo hành. Không tự tạo dữ liệu mẫu; bảo vệ thông tin khách hàng.

## 12. Hóa đơn và định dạng chung

Thiết kế hóa đơn A4 chuyên nghiệp: HVDComputer, mã/ngày, khách hàng, bảng STT/tên/sê-ri/SL/đơn giá/giảm giá/thành tiền/bảo hành, tạm tính, giảm giá, tổng thanh toán, phương thức thanh toán. Lấy đúng sê-ri nhập hàng gắn với chiếc đã bán; không thay bằng UUID/mã cá thể, không có sê-ri thì ghi "Không có". Dữ liệu hóa đơn lịch sử phải giữ nguyên. CSS @media print ẩn menu/nút, nền trắng, chữ rõ, lặp tiêu đề bảng khi nhiều trang. Không gọi hóa đơn bán hàng nội bộ là hóa đơn thuế. Dùng Intl.NumberFormat('vi-VN') cho tiền và ngày dd/MM/yyyy theo múi giờ Việt Nam; mapping trạng thái dùng chung FE và file xuất, giữ enum BE. Ví dụ hoan_thanh → Hoàn thành, tien_mat → Tiền mặt, chuyen_khoan → Chuyển khoản, het_hang → Hết hàng. Rà soát enum thực tế, không tự đổi giá trị lưu.

## 13. Hiệu ứng, responsive và chất lượng

Hover/active/focus, transition 200--250ms, skeleton khi tải, toast thành công/lỗi, modal xác nhận xóa, empty state có hướng dẫn, nút loading/disabled khi gửi. Tôn trọng prefers-reduced-motion. Không dùng animation nặng. Breakpoint gợi ý 768px và 1024px; bảng cuộn ngang trong card, không tràn toàn trang; sidebar mobile dạng drawer. Kiểm tra 360, 768, 1024, 1440px. Lazy-load ảnh, tránh tải toàn bộ kho, phân trang, debounce tìm kiếm, xử lý lỗi API. Không render dữ liệu người dùng bằng innerHTML thiếu escaping.

## 14. Tổ chức mã nguồn

Giữ cấu trúc repo thực tế. Tách CSS tokens/layout/components/pages và JS dùng chung cho layout, theme, API, format, toast, modal; tránh sao chép sidebar/header giữa các trang nếu có cơ chế dùng chung. Giữ FE/BE riêng. Không đổi endpoint hoặc schema chỉ vì đổi giao diện. Nếu thiếu dữ liệu cần thiết, ghi rõ và bổ sung API tương thích ngược tối thiểu sau khi kiểm tra; migration phải bảo toàn dữ liệu, có backup và kế hoạch rollback.

## 15. Trình tự thực hiện và kiểm thử

1.  Kiểm tra git status, cấu trúc repo, API, schema D1, R2, cấu hình Pages/Workers; giữ thay đổi đang có của người dùng.
2.  Tạo nhánh nâng cấp UI, xây design system, sidebar/header, theme và hai trang Tổng quan/Sản phẩm trước; chụp preview để duyệt phong cách.
3.  Áp dụng đồng bộ các trang còn lại và mẫu in/xuất file. Không chỉ tạo mockup; kết nối API thật.
4.  Kiểm thử chức năng trên môi trường dev/preview, không tạo giao dịch giả trong production: nhập 1 ảnh và 5 ảnh, nhập hàng cũ/mới chung phiếu, nhập thêm sản phẩm, sửa/xóa an toàn, bán theo sê-ri/lô, chống vượt tồn, tổng tiền/giảm giá, tra cứu đủ 4 tiêu chí, báo giá và xuất file, trạng thái tiếng Việt, reload/active menu, responsive, dark mode, lỗi mạng và phân quyền.
5.  Chạy lint/test/build theo repo. Báo lỗi chưa xử lý, không tuyên bố thành công nếu chưa kiểm chứng. Kiểm tra không có secret trong diff.
6.  Commit và push lên GitHub HVDComputer trước khi deploy. Không force-push, không ghi đè công việc khác. Nếu thiếu quyền hoặc chưa có remote, báo rõ.
7.  Deploy preview nếu có quyền. Chờ người dùng duyệt giao diện trước khi deploy production Cloudflare Pages/Workers. Không tự ý đổi binding D1/R2 hoặc deploy migration phá dữ liệu. Sau khi được duyệt, triển khai bản đã kiểm thử, smoke test và cung cấp phương án rollback.

## 16. Tiêu chí nghiệm thu và báo cáo

-   Đúng bảng màu, sidebar xanh đen, active xanh dương, 8 mục, giao diện tiếng Việt, đồng nhất cả 8 trang.
-   Dữ liệu thật, ảnh R2, nghiệp vụ D1 không bị mất hoặc sai; sê-ri chính xác từ nhập đến bán, hóa đơn, bảo hành.
-   Báo giá xuất được file; hóa đơn in rõ; không có trường nhập đã yêu cầu bỏ.
-   Responsive, dark mode, loading/error/empty state hoạt động; không có lỗi console nghiêm trọng.
-   Báo cáo theo từng trang: việc đã làm, file sửa, kết quả test, ảnh trước/sau, thay đổi API/schema nếu có, commit hash, nhánh/remote, URL preview, trạng thái deploy, hạn chế còn lại.

**Lệnh thực hiện:** Đọc toàn bộ tài liệu này, kiểm tra mã nguồn HVDComputer hiện tại và trực tiếp chỉnh sửa theo từng bước. Không chỉ phân tích hoặc lập kế hoạch. Không mở rộng thành các module ngoài phạm vi. Nếu có mâu thuẫn với nghiệp vụ đang chạy, bảo toàn dữ liệu và báo rõ trước khi thay đổi có rủi ro. Các thông số giao diện là tiêu chuẩn thiết kế; dữ liệu minh họa không được đưa vào production.
