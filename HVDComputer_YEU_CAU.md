# DỰ ÁN HVDCOMPUTER – WEBSITE QUẢN LÝ CỬA HÀNG LINH KIỆN MÁY TÍNH
link github: https://github.com/meowwewe/HVDComputer.git
tên miền muốn deploy có tên: hdvcomputer.pages.dev
tạo đăng nhập với tên 
tài khoản: hvdcomputer@gmail.com 
mặt khẩu: Havandung13@
## 1. Vai trò và nhiệm vụ
Bạn là kỹ sư Full Stack. Hãy trực tiếp xây dựng hoàn chỉnh HVDComputer, hệ thống quản lý nội bộ cửa hàng linh kiện máy tính cũ và mới, từ phân tích, thiết kế, lập trình, kiểm thử, GitHub đến triển khai Cloudflare. Không chỉ tạo giao diện minh họa; mọi chức năng phải kết nối API và lưu dữ liệu thực tế.

## 2. Công nghệ bắt buộc
- Frontend: HTML5, CSS3, JavaScript thuần; Cloudflare Pages.
- Backend: JavaScript, Cloudflare Workers; REST API; Wrangler.
- Cơ sở dữ liệu: Cloudflare D1 (SQLite); hình ảnh: Cloudflare R2.
- Chart.js; jsPDF hoặc thư viện hỗ trợ tiếng Việt; SheetJS; html2canvas hoặc tương đương.
- Git và GitHub. Không dùng React, Vue, Angular, Next.js; không dùng LocalStorage làm cơ sở dữ liệu nghiệp vụ.
- FE và BE tách riêng, phát triển và triển khai độc lập.

## 3. Ngôn ngữ
Toàn bộ giao diện, biểu mẫu, thông báo, lỗi, báo giá, hóa đơn, tài liệu và chú thích bằng tiếng Việt. Tên bảng, cột, biến, hàm nghiệp vụ ưu tiên tiếng Việt không dấu. Giữ nguyên cú pháp bắt buộc của ngôn ngữ và thư viện. UTF-8, VNĐ (1.500.000 đ), dd/MM/yyyy, Asia/Ho_Chi_Minh.

## 4. Cấu trúc dự án
```text
HVDComputer/
├── frontend/
│   ├── index.html
│   ├── dang-nhap.html
│   ├── tong-quan.html
│   ├── san-pham.html
│   ├── danh-muc.html
│   ├── nhap-hang.html
│   ├── ban-hang.html
│   ├── bao-gia.html
│   ├── bao-hanh.html
│   ├── khach-hang.html
│   ├── css/ (chung.css, giao-dien.css, responsive.css, cac-trang/)
│   ├── js/ (api.js, cau-hinh.js, xac-thuc.js, chung.js, các trang, xuat-file/)
│   ├── thanh-phan/
│   └── tai-nguyen/ (logo/, fonts/, icons/)
├── backend/
│   ├── src/ (index.js, api/, dich-vu/, co-so-du-lieu/, bao-mat/, tien-ich/)
│   ├── migrations/
│   ├── tests/
│   ├── wrangler.toml
│   └── package.json
├── docs/ (YEU_CAU.md, KIEN_TRUC.md, CO_SO_DU_LIEU.md, API.md, KE_HOACH.md, KIEM_THU.md, TRIEN_KHAI.md)
├── .github/workflows/
├── .gitignore
├── README.md
└── CHANGELOG.md
```
Có thể bổ sung file cần thiết nhưng giữ nguyên nguyên tắc tách FE/BE.

## 5. Giao diện
Thương hiệu HVDComputer; phong cách tối giản, chuyên nghiệp, xanh dương, trắng, xám; sáng/tối; sidebar thu gọn; thông tin tài khoản; responsive máy tính, máy tính bảng, điện thoại. Bảng có tìm kiếm, lọc, phân trang; trạng thái tải, rỗng, thông báo thành công/thất bại, xác nhận thao tác quan trọng. Tái sử dụng thành phần chung; không có nút giả.

Chỉ có đúng 8 mục menu: Tổng quan, Sản phẩm, Danh mục, Nhập hàng, Bán hàng, Báo giá Build Case, Kiểm tra bảo hành, Khách hàng. Đăng nhập, đăng xuất, đổi mật khẩu, thông tin cửa hàng nằm trong khu vực tài khoản.

## 6. Chức năng
### 6.1. Tổng quan
Doanh thu, lợi nhuận gộp theo ngày/tuần/tháng/năm và khoảng tùy chọn; giá vốn tồn kho; số lượng linh kiện cũ/mới; số đơn hàng, khách hàng, hết hàng/sắp hết; biểu đồ doanh thu, lợi nhuận, nhập/bán, tỷ lệ cũ/mới; sản phẩm bán chạy, tồn lâu; đơn hàng và phiếu nhập gần đây. Tất cả lấy từ D1.

### 6.2. Sản phẩm
Thông tin: mã, tên, danh mục, thương hiệu, ảnh, tình trạng cũ/mới, mã cá thể, số sê-ri nếu có, ngoại hình, giá nhập/bán, tồn kho, mức tồn tối thiểu, bảo hành, thông số kỹ thuật, ngày và nguồn nhập, ghi chú, trạng thái.

Thêm, sửa, xem chi tiết, ngừng bán; tìm theo tên/mã/sê-ri; lọc danh mục, thương hiệu, tình trạng, giá, tồn; sắp xếp; tải nhiều ảnh R2, xem trước, đổi/xóa ảnh; giá vốn, lãi dự kiến; lịch sử nhập bán; nhập/xuất Excel có kiểm tra dữ liệu.

Tách sản phẩm mẫu và cá thể. Hàng cũ khác giá vốn, sê-ri, ngoại hình hoặc bảo hành phải quản lý riêng. Hàng mới theo lô hoặc cá thể có sê-ri. Không sửa tồn tùy tiện.

### 6.3. Danh mục
Danh mục mặc định: CPU, Mainboard, VGA, RAM, SSD, HDD, PSU, Case, Tản nhiệt, Màn hình, Bàn phím, Chuột, Phụ kiện khác. Thêm, sửa, xóa nếu chưa sử dụng, ngừng sử dụng, tìm kiếm, sắp xếp, đếm sản phẩm, thuộc tính kỹ thuật theo danh mục. Không xóa danh mục đang liên kết sản phẩm.

### 6.4. Nhập hàng
Gộp nhập mới và thu mua cũ. Phiếu gồm mã tự động, ngày, loại và nguồn nhập, tên nhà cung cấp/người bán, điện thoại, danh sách linh kiện, số lượng, sê-ri/mã cá thể, tình trạng, đơn giá, chi phí phát sinh, tổng tiền, thanh toán, ghi chú.

Tạo phiếu nhiều sản phẩm, chọn hoặc tạo sản phẩm mới, tính tổng và giá vốn, tăng tồn khi xác nhận, lịch sử, tìm/lọc, chi tiết, in/xuất phiếu, hủy/điều chỉnh đảm bảo nhất quán. Không tạo menu nhà cung cấp hoặc thu mua riêng.

### 6.5. Bán hàng
Bán lẻ hoặc cả bộ máy. Đơn gồm mã tự động, ngày, khách hàng, linh kiện, mã cá thể/sê-ri, số lượng, giá vốn và giá bán tại thời điểm bán, giảm giá, tổng thanh toán, phương thức, bảo hành từng linh kiện, lợi nhuận gộp, ghi chú, trạng thái.

Tìm/chọn hàng trong kho, thêm nhiều linh kiện, khách mới/cũ/khách lẻ, sửa giá, giảm giá, tiền mặt/chuyển khoản, tính tổng và lợi nhuận, trừ tồn khi hoàn thành, tạo bảo hành, lịch sử, chi tiết, lọc theo ngày/khách/sản phẩm, in hóa đơn, xuất PDF, đổi trả/hoàn hàng và điều chỉnh doanh thu, giá vốn, tồn.

Không bán vượt tồn, không lộ giá vốn/lợi nhuận trên hóa đơn khách. Lưu giá và chính sách bảo hành tại thời điểm giao dịch.

### 6.6. Báo giá Build Case
Chọn CPU, Mainboard, VGA, RAM, SSD, HDD, Nguồn, Case, Tản nhiệt, Màn hình, Phụ kiện từ kho theo danh mục hoặc nhập thủ công ngoài kho. Kết hợp hàng cũ/mới; ảnh, thông số, bảo hành; chỉnh số lượng, giá, phí lắp ráp, vận chuyển, giảm giá; tổng giá, giá vốn và lãi dự kiến nội bộ.

Lưu, sửa, sao chép, lưu cấu hình mẫu, lịch sử, cảnh báo hết hàng, kiểm tra tương thích cơ bản (không khẳng định nếu thiếu dữ liệu), chuyển báo giá thành đơn bán.

Xuất PDF, Excel (.xlsx), PNG và in trực tiếp. Mẫu gồm logo HVDComputer, tên/địa chỉ/điện thoại/liên hệ cửa hàng, mã/ngày báo giá, khách hàng, tên linh kiện, ảnh nếu phù hợp, tình trạng, số lượng, đơn giá, thành tiền, bảo hành, tổng tiền, giảm giá, tổng thanh toán, ghi chú/chính sách. PDF đúng dấu tiếng Việt, không tràn trang. Không lộ giá vốn/lợi nhuận. Báo giá không trừ tồn; chỉ trừ khi hoàn thành đơn bán.

### 6.7. Kiểm tra bảo hành
Lấy từ đơn bán hoàn thành. Tra theo sê-ri, mã cá thể, mã đơn, điện thoại, tên sản phẩm. Hiển thị ngày mua, thời hạn, ngày hết hạn, số ngày còn lại, trạng thái còn hạn/hết hạn/không bảo hành. Tiếp nhận, ghi lỗi, ảnh R2, kết quả kiểm tra, trạng thái, lịch sử, in/xuất phiếu.

Trạng thái: Chờ tiếp nhận, Đã tiếp nhận, Đang kiểm tra, Đang xử lý, Đã sửa chữa, Đã đổi linh kiện, Hoàn thành, Từ chối bảo hành. Tính từ ngày bán và chính sách tại thời điểm bán, không từ ngày nhập.

### 6.8. Khách hàng
Mã, họ tên, điện thoại, địa chỉ, Zalo, ngày tạo, ghi chú. Thêm, sửa, tìm, chi tiết; lịch sử mua/bán linh kiện cũ cho cửa hàng; tổng đơn, tổng chi tiêu, cấu hình đã mua, báo giá, sản phẩm còn bảo hành, lịch sử bảo hành, xuất Excel. Chuẩn hóa điện thoại để tránh trùng; không xóa làm mất lịch sử.

## 7. Cơ sở dữ liệu D1
Tên `hvdcomputer-db`. Bảng chính: `tai_khoan`, `danh_muc`, `san_pham`, `linh_kien`, `hinh_anh`, `phieu_nhap`, `chi_tiet_phieu_nhap`, `don_hang`, `chi_tiet_don_hang`, `bao_gia`, `chi_tiet_bao_gia`, `bao_hanh`, `khach_hang`, `cai_dat`.

Bổ sung bảng phiên đăng nhập, lịch sử tồn, đổi trả, lịch sử bảo hành nếu cần. ERD, PK/FK, ràng buộc, chỉ mục tìm kiếm, tiền VNĐ số nguyên, giá/số lượng không âm, ngày tạo/cập nhật. Migration SQL trong backend/migrations; seed danh mục mặc định; dữ liệu thử riêng với sản xuất. Không đưa dữ liệu giả vào sản xuất hoặc ghi đè dữ liệu có sẵn khi chưa được phép.

## 8. R2
Bucket `hvdcomputer-images`, tiền tố `san-pham/`, `nhap-hang/`, `bao-hanh/`, `cua-hang/`. Upload qua API, kiểm tra định dạng/kích thước JPEG/PNG/WebP, tối ưu ảnh, tên duy nhất. D1 chỉ lưu object key và metadata, không Base64. Không lộ thông tin xác thực, không công khai ảnh nhạy cảm. Kiểm tra liên kết trước khi xóa; xử lý upload thất bại và ảnh mồ côi.

## 9. Backend và REST API
Các nhóm `/api/dang-nhap`, `/api/dang-xuat`, `/api/tai-khoan`, `/api/tong-quan`, `/api/san-pham`, `/api/danh-muc`, `/api/nhap-hang`, `/api/ban-hang`, `/api/bao-gia`, `/api/bao-hanh`, `/api/khach-hang`, `/api/hinh-anh`, `/api/cai-dat`, `/api/health`.

GET/POST/PUT/PATCH/DELETE phù hợp, HTTP status đúng, JSON thống nhất, validate tại BE, SQL tham số hóa, tìm/lọc/sắp xếp/phân trang, xử lý lỗi tập trung bằng tiếng Việt, CORS nguồn hợp lệ, xác thực mọi API nội bộ. Tách API/nghiệp vụ/truy vấn. Dùng giao dịch nguyên tử D1 (batch kết hợp ràng buộc phù hợp), chống gửi trùng, kiểm soát đồng thời tránh tồn âm/bán trùng. Tài liệu API có request/response.

## 10. Bảo mật
Bắt buộc đăng nhập. Băm mật khẩu có salt, phiên an toàn, đăng xuất/đổi mật khẩu, cookie HttpOnly/Secure/SameSite phù hợp nếu dùng cookie, CSRF khi cần, chống SQL Injection/XSS, giới hạn đăng nhập sai, kiểm tra quyền tại BE. HTTPS, Cloudflare Secrets và biến môi trường. Không để bí mật ở FE hoặc GitHub; không dùng mật khẩu mặc định công khai trên sản xuất.

## 11. Quy tắc nghiệp vụ
- Nhập tăng tồn, bán giảm tồn; không tồn âm, không bán trùng cá thể.
- Báo giá không đổi tồn; giá vốn hàng cũ theo cá thể, hàng mới theo lô/cá thể.
- Lợi nhuận gộp = doanh thu thuần - giá vốn hàng bán; phân bổ chi phí nhập hợp lý.
- Thay đổi giá không ảnh hưởng giao dịch đã hoàn thành; bảo hành tính từ ngày bán.
- Đổi trả điều chỉnh tồn, doanh thu, lợi nhuận; chỉ đưa hàng trả về tồn khả dụng khi đủ điều kiện.
- Không xóa cứng giao dịch hoàn thành; dữ liệu nhập/bán/tồn và tổng quan phải nhất quán.

## 12. GitHub – bắt buộc trước khi deploy
Tạo repository mới chính xác `HVDComputer`, ưu tiên Private, một repo chứa FE và BE riêng. Kiểm tra Git, GitHub CLI, tài khoản, repo trùng tên. Nếu đã tồn tại, hỏi trước; không ghi đè dự án khác.

Khởi tạo thư mục, README, .gitignore, nhánh main, commit và push ban đầu. Ví dụ sau khi xác thực:
```bash
git init
git branch -M main
git add .
git commit -m "Khoi tao du an HVDComputer"
gh repo create HVDComputer --private --source=. --remote=origin --push
```
Kiểm tra remote và push thành công. Commit rõ ràng theo chức năng, push sau mỗi giai đoạn; không force push; không commit node_modules, file tạm, token, mật khẩu, bí mật, DB cục bộ. Ví dụ: `Hoan thanh quan ly san pham`, `Tich hop luu tru hinh anh R2`, `Hoan thanh bao gia Build Case`, `Kiem thu va sua loi he thong`.

**Toàn bộ mã nguồn hoàn chỉnh phải commit và push thành công lên GitHub trước khi deploy sản xuất.** Nếu thiếu quyền, yêu cầu người dùng xác thực; không tạo thông tin xác thực giả.

## 13. Triển khai Cloudflare
Chỉ sau khi lập trình, kiểm thử và push GitHub.

Backend: Worker `hvdcomputer-api`, D1 `hvdcomputer-db`, R2 `hvdcomputer-images`; cấu hình bindings, biến môi trường, Secrets, áp dụng migration, deploy Wrangler; kiểm tra health, D1, R2, xác thực.

Frontend: Pages `hvdcomputer`, kết nối repo GitHub HVDComputer, nhánh main, root frontend, framework None, không cần build cho HTML/CSS/JS thuần, output phù hợp, URL API thực tế, CORS hoặc định tuyến cùng nguồn. Deploy và kiểm tra toàn bộ chức năng.

Thiết lập CI/CD nếu phù hợp, kiểm thử trước khi deploy sản xuất. Không phát sinh chi phí chưa được xác nhận. Thiếu quyền Cloudflare thì yêu cầu xác thực. Không tuyên bố deploy thành công khi chưa xác minh.

## 14. Kiểm thử
Kiểm tra đăng nhập đúng/sai, API chưa đăng nhập, CRUD/tìm sản phẩm, ảnh R2, danh mục, nhập và tồn, bán và tồn, vượt tồn, bán trùng sê-ri, yêu cầu trùng, bán đồng thời, giá vốn/lợi nhuận, báo giá không trừ tồn, chuyển đơn, PDF tiếng Việt, Excel, PNG, bảo hành còn/hết hạn, đổi trả, khách hàng, số liệu tổng quan, responsive, bảo mật, dữ liệu sau reload và hoạt động trên Cloudflare. Lưu kết quả docs/KIEM_THU.md.

## 15. Kế hoạch thực hiện
1. Phân tích, môi trường, kiến trúc, ERD, kế hoạch, tạo dự án và repo, commit/push ban đầu.
2. Giao diện chung, menu, đăng nhập, BE, migration D1, R2, kết nối FE/BE.
3. Danh mục, sản phẩm, ảnh, cá thể, nhập hàng, kiểm thử tồn.
4. Khách hàng, bán hàng, hóa đơn, lợi nhuận, đổi trả, bảo hành.
5. Build Case, tính giá, lưu báo giá, PDF/Excel/PNG, chuyển đơn.
6. Tổng quan, biểu đồ, tối ưu giao diện, kiểm thử, sửa lỗi, tài liệu.
7. Kiểm tra mã nguồn/bí mật, commit/push, xác minh GitHub, deploy Workers rồi Pages, kiểm thử sản xuất, bàn giao.

Sau mỗi giai đoạn cập nhật tiến độ, kết quả kiểm thử, commit và push.

## 16. Quản lý tiến độ
Tạo docs/KE_HOACH.md, chia User Story US-001, US-002... Mỗi US có mã, tên, mô tả, đầu vào, đầu ra, tiêu chí nghiệm thu, phụ thuộc, trạng thái, kết quả kiểm thử, commit liên quan. Trạng thái: Chưa thực hiện, Đang thực hiện, Đang kiểm thử, Hoàn thành, Bị chặn. Không đánh dấu hoàn thành nếu chưa hoạt động/kiểm thử.

## 17. Ngoài phạm vi
Không xây dựng thương mại điện tử công khai, giỏ hàng trực tuyến, nhiều chi nhánh/kho, nhân viên, chấm công, lương, kế toán chuyên sâu, công nợ riêng, khuyến mãi phức tạp, cổng thanh toán trực tuyến, AI không cần thiết. Không tự mở rộng phạm vi.

## 18. Bàn giao
Toàn bộ FE/BE, migration SQL, ERD, tài liệu API/kiến trúc/chạy cục bộ/deploy/sử dụng, báo cáo kiểm thử, chức năng hoàn thành, lỗi/hạn chế, URL repo GitHub, URL Pages, URL Workers, hướng dẫn khởi tạo quản trị an toàn, sao lưu/phục hồi. Không đưa bí mật vào tài liệu công khai.

## 19. Nguyên tắc Agent
Làm trực tiếp trên mã nguồn, không chỉ hướng dẫn, không chức năng giả hoặc dữ liệu cố định thay API, không bỏ yêu cầu, đổi công nghệ, thêm menu, ghi đè dự án hay làm mất dữ liệu. Chủ động sửa lỗi, kiểm thử từng chức năng, báo cáo blocker. Chỉ hỏi khi thiếu quyền/thông tin bắt buộc hoặc quyết định quan trọng về dữ liệu, chi phí, bảo mật. Không tuyên bố hoàn thành khi chưa có kết quả thực tế.

## 20. Bắt đầu thực hiện
Kiểm tra môi trường và quyền GitHub; tạo tài liệu yêu cầu/kế hoạch và User Story; tạo FE/BE riêng; tạo repo HVDComputer, commit/push ban đầu; lập trình và kiểm thử theo kế hoạch; push mã nguồn hoàn chỉnh; sau đó mới deploy Cloudflare Pages và Workers. Chủ động thực hiện đến khi hoàn thành, không dừng ở phân tích hoặc lập kế hoạch.
