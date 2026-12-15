# Kiến trúc hệ thống và tham chiếu HVDComputer

## Mục lục

- [Phạm vi và mức xác minh](#phạm-vi-và-mức-xác-minh)
- [Sơ đồ](#sơ-đồ)
- [Cấu trúc repository](#cấu-trúc-repository)
- [Thành phần và luồng dữ liệu](#thành-phần-và-luồng-dữ-liệu)
- [Lựa chọn công nghệ](#lựa-chọn-công-nghệ)
- [Mở rộng và phương án thay thế](#mở-rộng-và-phương-án-thay-thế)

## Phạm vi và mức xác minh

Tài liệu này mô tả trạng thái quan sát được trong repository ở commit `467de34` (2026-12-08) cùng các kiểm thử đã ghi trong [KIEM_THU.md](./KIEM_THU.md). Endpoint Production được ghi nhận tại [TRIEN_KHAI.md](./TRIEN_KHAI.md); trạng thái dịch vụ có thể thay đổi và cần kiểm tra trực tiếp trước khi dựa vào.

## Sơ đồ

```mermaid
flowchart LR
  Browser[Trình duyệt<br/>HTML CSS JavaScript]
  Pages[Cloudflare Pages<br/>tệp tĩnh]
  Proxy[Pages Function<br/>/api/* proxy HTTPS]
  Worker[Cloudflare Worker<br/>REST API]
  D1[(Cloudflare D1<br/>SQLite)]
  R2[(Cloudflare R2<br/>object ảnh)]

  Browser -->|tải trang và asset| Pages
  Browser -->|/api/* cùng origin, cookie phiên| Proxy
  Proxy -->|HTTPS, giữ request/cookie| Worker
  Worker -->|prepared SQL, batch, migration schema| D1
  Worker -->|upload, đọc, dọn object| R2
  Worker -->|object key + metadata| D1
```

Production Page được truy cập tại `https://hdvcomputer.pages.dev`, API tại `https://hvdcomputer-api.havandungismeo.workers.dev`. Các endpoint và tài nguyên phải được xác minh lại trước mỗi release. Pages hiện được cấu hình triển khai thủ công; [Wrangler liệt kê Git Provider là No](./TRIEN_KHAI.md) ở lần kiểm tra ngày 2026-12-08.

## Cấu trúc repository

```text
/
├── AGENTS.md
├── README.md
├── .github/workflows/deploy.yml
├── docs/                         # Tài liệu dự án và playbook dùng chung
├── templates/                    # Biểu mẫu khởi tạo dự án mới
└── HVDComputer/
    ├── backend/
    │   ├── src/index.js          # Router và điều phối REST API
    │   ├── src/bao-mat/          # Mật khẩu và tiện ích bảo mật
    │   ├── src/tien-ich/         # Ngày, điện thoại, ảnh, mã, validation
    │   ├── migrations/           # Migration D1
    │   ├── tests/                # Node test runner
    │   ├── package.json
    │   └── wrangler.toml
    └── frontend/
        ├── *.html                # Các trang nghiệp vụ
        ├── css/                  # tokens, layout, components, pages, responsive
        ├── js/                   # API client, shell, ảnh, export
        ├── functions/api/        # API proxy cùng origin qua Pages
        ├── assets/images/        # Logo chính thức
        └── wrangler.toml
```

Repo không có package manifest riêng cho Frontend. Script trình duyệt được chia sẻ qua các file JS; một số thư viện tải từ CDN trong lần người dùng sử dụng. PDFMake 0.2.20 và font VFS được vendor local. Không coi toàn bộ dependency CDN là offline-capable.

## Thành phần và luồng dữ liệu

| Thành phần | Vai trò hiện tại | Ranh giới cần giữ |
|---|---|---|
| Frontend HTML/CSS/JavaScript | Tám trang điều hướng chính, trang đăng nhập và trang chi tiết; gọi API qua `HVD_API` | Không lưu nghiệp vụ trong LocalStorage; mã động phải escape; không chứa secret |
| Pages | Phục vụ HTML/CSS/JS và asset tĩnh | Build output là `HVDComputer/frontend`; URL sạch có thể redirect `.html` |
| Pages Function | Chuyển tiếp `/api/*` đến Worker qua HTTPS để cookie/API cùng origin | `API_BASE_URL` phải là HTTPS và khác nhau theo môi trường |
| Worker | REST routes và orchestration trong `backend/src/index.js`; helper modules cho ngày, điện thoại, ảnh, mã, phản hồi, mật khẩu | Validation/authorization/giá/tồn phải ở server; frontend không phải ranh giới bảo mật |
| D1 | Người dùng, phiên, danh mục, sản phẩm, lô/cá thể, nhập/bán, bảo hành, báo giá, đổi trả, lịch sử và cleanup queue | Mọi thay đổi schema qua migration; giữ snapshot giao dịch và FK |
| R2 | Ảnh sản phẩm, nhập hàng, bảo hành và đối tượng ảnh theo prefix | D1 giữ object key/metadata; xóa phải kiểm tra tham chiếu và có thể retry |

### Hành trình dữ liệu tiêu biểu

1. Người dùng gửi biểu mẫu; Frontend validate để phản hồi nhanh nhưng Worker vẫn validate độc lập.
2. Worker đọc phiên từ cookie và D1, kiểm tra quyền cùng ràng buộc nghiệp vụ.
3. Giao dịch liên quan dùng prepared statements và `DB.batch`; idempotency key bảo vệ retry ở các luồng hỗ trợ.
4. Tệp được kiểm tra/chuyển đổi ở trình duyệt rồi gửi Worker; Worker xác minh MIME/signature/kích thước trước khi lưu R2 và metadata D1.
5. Trang lịch sử đọc snapshot giao dịch thay vì phụ thuộc hoàn toàn vào dữ liệu sản phẩm có thể thay đổi hoặc đã xóa.

## Lựa chọn công nghệ

- **HTML/CSS/JavaScript thuần:** phù hợp hệ thống nội bộ có số trang hữu hạn, không cần build framework; giảm bước build nhưng đòi hỏi quy ước module/shared helpers rõ.
- **Cloudflare Pages/Functions:** phục vụ static assets và proxy API cùng origin. Có thể thay bằng CDN/static host và reverse proxy tương đương nếu cần.
- **Cloudflare Workers:** triển khai API gần người dùng; runtime Web APIs dùng crypto/fetch. Có thể thay bằng serverless runtime khác nếu hợp đồng REST và quyền dữ liệu được giữ.
- **D1/SQLite:** relational constraints, SQL và batch phù hợp quy mô hiện tại; cần đánh giá giới hạn truy vấn/ghi, FTS và lock trước tăng tải.
- **R2:** object storage cho ảnh, không phải nguồn dữ liệu nghiệp vụ; tương đương object storage khác có thể dùng nếu policy truy cập/cleanup được thiết kế lại.
- **Node built-in test runner:** backend dùng `node --test`; CI chạy Node 24, `npm ci` và `npm test`. Chưa thấy bộ tự động hóa browser được commit.
- **Chart.js:** dashboard tải từ jsDelivr; cần tính đến CDN availability, CSP và chính sách cache.
- **SheetJS:** tải từ CDN khi import/export bảng tính; phiên bản đang tham chiếu trong helper Frontend là 0.20.3.
- **PDFMake:** vendor local 0.2.20 và font VFS hỗ trợ PDF tiếng Việt; kiểm tra giấy phép và cập nhật version trước khi nâng.
- **html2canvas:** tải từ CDN khi xuất PNG; không đảm bảo capture chính xác mọi CSS/font/browser.

## Mở rộng và phương án thay thế

- Tách Worker router thành module theo domain khi lượng thay đổi/rủi ro merge tăng; hiện `index.js` vẫn điều phối phần lớn routes.
- Chuyển sang framework Frontend hoặc service khác chỉ sau khi đo được nhu cầu; giữ nguyên domain contracts, validation server, migration discipline và accessibility.
- Nếu đổi D1, xây migration/data verification và diễn tập restore trước; không xem thay database là thay binding đơn giản.
- Nếu đổi object storage, giữ danh tính object ổn định, kiểm tra liên kết trước xóa, quyền truy cập private và quy trình retry.
- Các lựa chọn thay thế chỉ là hướng kiến trúc chung, không phải kế hoạch đã được chủ dự án duyệt.

## Tính năng và kiểm thử chưa được xác minh đầy đủ

- CI hiện chạy backend test suite; không thấy browser automation suite được commit trong repository.
- [KIEM_THU.md](./KIEM_THU.md) ghi rõ chưa kiểm thử toàn diện các nghiệp vụ CRUD trên Production, Excel import/export trên nhiều app, in/PDF/PNG trên nhiều trình duyệt, tải/performance hoặc security audit độc lập.
- API hiện công bố `GET/POST /nhap-hang` và `GET/POST /ban-hang`; hàng đang về dùng `GET/POST /hang-dang-ve` và `GET/PUT/PATCH/DELETE /hang-dang-ve/{id}`. Không thấy route sửa/hủy phiếu nhập hoặc hủy đơn riêng. Đổi trả có endpoint riêng. Nếu yêu cầu ban đầu đòi hủy/điều chỉnh phiếu nhập, đây là khoảng trống cần owner xác nhận và đưa vào backlog.
- Màn hình Sản phẩm được thiết kế chỉ tra cứu và có xuất Excel; chưa thấy luồng import sản phẩm hàng loạt hiện hành. Sản phẩm mới được tạo từ luồng Nhập hàng. Cần xác nhận đây là thay đổi phạm vi có chủ đích hay tính năng còn thiếu so với yêu cầu nguồn.
- Các mục trên là khoảng trống API/test tìm thấy trong snapshot repository, không phải kết luận rằng mọi môi trường hoặc quy trình ngoài repository đều không có.
