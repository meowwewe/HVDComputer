# REST API

Base path: `/api`. Mọi API nghiệp vụ yêu cầu cookie phiên đăng nhập, ngoại trừ health, đăng nhập, đăng xuất và khởi tạo quản trị một lần.

## Tài khoản

- `GET /health`
- `POST /dang-nhap`
- `POST /dang-xuat`
- `POST /cai-dat/khoi-tao-quan-tri` — chỉ hoạt động khi chưa có tài khoản và cần `SETUP_SECRET`.
- `GET /tai-khoan`
- `POST /tai-khoan/doi-mat-khau`
- `POST /quan-tri/don-anh-r2` — quản trị viên thử dọn lại ảnh R2 đang chờ.

Request khởi tạo quản trị:

```json
{
  "khoa_thiet_lap": "<SETUP_SECRET>",
  "email": "admin@example.com",
  "mat_khau": "<mật khẩu mạnh, tối thiểu 12 ký tự>"
}
```

## Nghiệp vụ

- `GET/POST /danh-muc`; `PUT/PATCH/DELETE /danh-muc/{id}`
- `GET/POST /hang-dang-ve`; `GET/PUT/PATCH/DELETE /hang-dang-ve/{id}` — quản trị viên tạo/sửa/hủy đợt, xem số còn về và snapshot giá/ngày.
- `GET/POST /san-pham`; `GET/PUT/PATCH/DELETE /san-pham/{id}`
- `GET /san-pham/thong-ke` — số sản phẩm, tồn kho, số lượng tồn theo Hàng mới/Hàng lướt/Hàng cũ, sản phẩm hết hàng và giá vốn tồn.
- `GET /san-pham/thuong-hieu` — danh sách thương hiệu cho bộ lọc.
- `GET /san-pham/ma-moi?so_luong=1` — xem trước 1–100 mã kế tiếp theo bộ đếm D1; không tạo bản ghi sản phẩm.
- `GET/POST /khach-hang`; `GET/PUT/PATCH /khach-hang/{id}`
- `GET /khach-hang/thong-ke` — tổng khách hàng, khách có từ hai đơn hợp lệ và khách mới trong tháng theo múi giờ Việt Nam.
- `GET/POST /nhap-hang`; `GET /nhap-hang/{id}`
- `GET/POST /ban-hang`; `GET /ban-hang/{id}`
- `GET/POST /doi-tra`
- `GET/POST /bao-gia`; `GET/PUT /bao-gia/{id}`; `DELETE /bao-gia/{id}?ma=...` (quản trị, ID và mã phải khớp, xóa mềm, trả 404 nếu đã xóa hoặc sai mã); `POST /bao-gia/{id}/chuyen-don`
- `GET /bao-hanh` (q tìm chuỗi con sê-ri lúc bán hoặc hiện tại, SĐT khách hoặc đơn sau khi bỏ dấu phân cách, giữ phân trang và tìm tên/mã); `GET/PATCH/PUT /bao-hanh/{id}`
- `GET /tong-quan`
- `GET/PUT /cai-dat`
- `POST /hinh-anh` — tải byte ảnh JPEG, PNG hoặc WebP (giới hạn mặc định 5 MiB, có thể đặt `MAX_IMAGE_BYTES`); Worker kiểm tra chữ ký byte, MIME khai báo và kích thước trước khi lưu R2.
- `GET/DELETE /hinh-anh/{id-or-object-key}` — xóa nhận ID bản ghi; đọc nhận object key.

`GET /san-pham` hỗ trợ tìm tên, mã, sê-ri/mã cá thể; lọc `danh_muc_id`, `thuong_hieu`, `tinh_trang` (`moi`, `con_bhh`, `cu`), `ton=con|thap|het`, `gia_tu`, `gia_den`; sắp xếp `sap_xep=ten|gia_tang|gia_giam|ton|ngay_nhap`; và phân trang bằng `trang`, `kich_thuoc`. API tạo/sửa sản phẩm chỉ chấp nhận ba giá trị tình trạng này.

`POST /danh-muc` và `PUT/PATCH /danh-muc/{id}` không nhận hoặc ghi trường thuộc tính kỹ thuật; dữ liệu `thuoc_tinh` hiện có trong D1 được giữ nguyên và API danh sách không còn trả trường này.

`GET /san-pham/{id}` trả thông tin sản phẩm, ảnh, cá thể/giá vốn và bảo hành theo cá thể, tồn theo lô, 30 biến động tồn gần nhất và tối đa 100 giao dịch nhập/bán mỗi loại. Mỗi biến động tồn có `ton_truoc` và `ton_sau`; điều chỉnh thủ công ghi delta bằng `so_luong`. Quản trị viên nhận thêm tối đa 100 bản ghi `lich_su_sua_so_seri`; nhân viên không nhận nhật ký này. Tình trạng lịch sử lấy từ snapshot; nếu snapshot giao dịch không có và phiếu nhập là đồng nhất, có thể dùng `loai_tong_hop`. Không thay snapshot lịch sử thiếu bằng tình trạng hiện tại của sản phẩm.

`GET /san-pham` bổ sung `so_luong_dang_ve` và hỗ trợ `trang_thai_hang=co_san|dang_ve|het_hang`. `GET /san-pham/{id}` trả `hang_dang_ve` gồm đợt còn hiệu lực và đã xử lý. `GET /san-pham/thong-ke` trả `tong_dang_ve` và `so_san_pham_dang_ve`.

`PUT/PATCH /hang-dang-ve/{id}` cập nhật giá nhập/bán dự kiến theo đúng đợt. Giá 0 hợp lệ; chuỗi trống/null hoặc số không nguyên/âm bị từ chối. API trả 409 khi đợt thay đổi đồng thời và không ghi đè giá sản phẩm có sẵn hoặc đợt khác.

`PUT/PATCH /san-pham/{id}` cho phép gửi `ton_kho` là số nguyên không âm. Khi thay đổi, Worker cập nhật `san_pham.ton_kho`, điều chỉnh tồn lô tương ứng và ghi `lich_su_ton` với số lượng trước/sau; không tạo phiếu nhập/bán hoặc thay đổi doanh thu/lợi nhuận. Sản phẩm quản lý theo sê-ri chỉ đồng bộ tồn với số lượng cá thể thực tế, không tự tạo/xóa sê-ri. Nếu API không nhận `ngoai_hinh`, dữ liệu ngoại hình đã lưu được giữ nguyên.

`PUT /san-pham/{id}/ca-the/{unitId}` sửa sê-ri tùy chọn theo ID cá thể ổn định. Backend trim khoảng trắng ngoài, chuẩn hóa chuỗi trống thành `NULL`, kiểm tra trùng chỉ khi có giá trị, giữ nguyên chữ hoa/thường và ký tự còn lại, trả 409 khi xung đột. Nhân viên chỉ được sửa cá thể sẵn sàng; hiệu chỉnh cá thể đã bán hoặc có hồ sơ bảo hành chỉ dành cho quản trị viên. Mỗi thay đổi được ghi vào `lich_su_sua_so_seri`; snapshot hóa đơn/bảo hành, tồn kho, giá, mã cá thể và thời hạn bảo hành không đổi. Tra cứu bảo hành theo sê-ri khớp cả snapshot cũ và sê-ri hiện tại.

`DELETE /san-pham/{id}` chỉ dành cho quản trị viên. Xóa sản phẩm và ngắt các tham chiếu lịch sử trong một D1 batch; snapshot mã/tên/danh mục/tình trạng, giá giao dịch, sê-ri, phiếu và bảo hành được giữ lại. Lô còn tồn được đánh dấu hết khả dụng; sê-ri còn sẵn không thể bán tiếp. Ảnh R2 được đưa vào hàng đợi bền vững và chỉ xóa khi không còn bản ghi nào tham chiếu; phản hồi nêu số ảnh còn chờ nếu R2 tạm thời lỗi.

`GET /nhap-hang` hỗ trợ tìm mã phiếu, sản phẩm, sê-ri/mã nội bộ và người bán bằng `q`, lọc `tu_ngay`, `den_ngay`, phân trang bằng `trang`, `kich_thuoc`; kết quả có `loai_tong_hop` là `moi`, `con_bhh`, `cu` hoặc `hon_hop`, được xác định từ tình trạng từng sản phẩm trong phiếu. Giao diện hiện hiển thị `con_bhh` là Hàng lướt; dữ liệu `nguon_nhap` cũ vẫn được tìm và hiển thị để bảo toàn lịch sử.

`GET /san-pham/ma-moi` dựa trên bộ đếm D1 và mã số lớn nhất còn có trong bảng sản phẩm; mã có dạng `SP00001` đến `SP99999`. Đây chỉ là dự báo, không giữ chỗ. Khi `POST /nhap-hang` tạo sản phẩm mới, bộ đếm và toàn bộ giao dịch được cập nhật trong cùng D1 batch; mã đã xóa không được tái sử dụng. Nếu mã dự kiến đã cũ, API cấp mã chính thức kế tiếp và trả `ma_du_kien` cùng `ma_da_cap_nhat=true` để giao diện thông báo. Bộ đếm D1 chặn giá trị vượt 99999; cần thống nhất định dạng mở rộng trước khi hết mã.

`POST /nhap-hang` nhận sản phẩm có sẵn qua `san_pham_id`, hoặc sản phẩm mới qua `san_pham_moi` (tên, danh mục, tình trạng `moi|con_bhh|cu`, giá bán, bảo hành, ghi chú và `anh_object_keys`). Dòng sản phẩm mới có thể gửi `ma_du_kien` để phát hiện dự báo đã cũ. Không cần gửi loại phiếu: Backend tổng hợp tình trạng thành hàng mới, Hàng lướt, hàng cũ hoặc hỗn hợp. Sản phẩm mới cần từ 1 đến 5 ảnh; nhập bổ sung sản phẩm có sẵn không cần tải ảnh lại. Ảnh phải được Frontend giải mã và nén trước khi upload; API chỉ nhận byte ảnh đã xử lý và xác thực chữ ký byte/MIME/kích thước. Từng dòng có thể khai báo `bao_hanh_thang` và `ca_the` (sê-ri tùy chọn); mã nội bộ cá thể được Backend tự sinh, hàng không sê-ri được ghi nhận vào lô tồn. Form nhập hàng không gửi mã cá thể, ngoại hình, nguồn nhập riêng hoặc ghi chú phiếu; cột lịch sử tương ứng trong D1 vẫn được giữ nguyên. Ảnh mới được upload lên R2 trước; sản phẩm, liên kết ảnh, phiếu nhập, chi tiết, tồn lô/cá thể và lịch sử được ghi cùng một D1 batch.

Khi dòng nhập gửi `hang_dang_ve_id`, API kiểm tra đợt còn hiệu lực, cùng sản phẩm và số lượng còn về; cập nhật `so_luong_da_nhan`, trạng thái đợt, tồn kho, lô/cá thể, chi tiết phiếu và lịch sử trong cùng D1 batch. Dùng `Idempotency-Key` để chống xác nhận lặp. Không nhận vượt số còn về hoặc nhận cùng đợt hai lần trong một phiếu.

`GET /khach-hang` tìm theo mã, tên hoặc điện thoại, phân trang như trên và mặc định chỉ liệt kê khách có giao dịch mua hợp lệ. `bao_gom_chua_mua=1` dùng cho gợi ý khách khi bán hàng. Trường `tong_don` loại trừ đơn hoàn tiền toàn bộ. `GET /khach-hang/{id}` trả lịch sử đơn, báo giá và bảo hành.

`POST /ban-hang` nhận `san_pham` với `san_pham_id`, `so_luong`, tùy chọn `linh_kien_id`, `gia_ban_luc_ban` và `tinh_trang_luc_ban`. Nếu gửi tình trạng đã hiển thị, Backend xác minh nó vẫn khớp tình trạng hiện tại; nếu đã thay đổi, trả 409 để chọn lại. Tình trạng tại thời điểm bán được lưu trên dòng giao dịch và bản ghi bảo hành. Backend luôn xác minh giá hiện hành, tồn lô/cá thể, giá vốn và thời hạn bảo hành; giá đã đổi trả 409 để giao diện xác nhận lại. Có thể gửi `khach_hang_id` để liên kết khách đã có hoặc tên/điện thoại để tìm/tạo khách trong cùng batch với đơn. Trường hợp trùng điện thoại nhưng khác tên cần xác nhận rõ bằng `xac_nhan_khach_hang_id`.

`POST/PUT /bao-gia` nhận `tinh_trang` tùy chọn trên từng dòng báo giá (`moi`, `con_bhh`, `cu`); giá trị khác bị từ chối. Tình trạng được lưu độc lập với `ngoai_hinh`, giữ nguyên khi đọc/sửa báo giá và được chuyển làm tình trạng đã hiển thị khi báo giá được chuyển thành đơn. Các dòng lịch sử trước migration có tình trạng null nếu không có giá trị `ngoai_hinh` khớp chính xác một trong ba mã.

`POST /bao-gia` hỗ trợ `Idempotency-Key` hoặc `khoa_yeu_cau`; key đã dùng trả lại báo giá hiện có với `da_ton_tai=true`, không tạo bản ghi trùng. Key chỉ gồm chữ/số, `.`, `_`, `:` hoặc `-`, tối đa 128 ký tự.

`POST/PUT /bao-gia` nhận `nguon_ton=ton_kho|hang_dang_ve`. Với hàng đang về phải gửi `hang_dang_ve_id`, `gia_nhap_du_kien`, `gia_ban_du_kien`; Worker kiểm tra đợt còn hiệu lực, cùng sản phẩm, số lượng còn và giá khớp. Dòng báo giá lưu nguồn tồn, batch id, ngày dự kiến, giá bán dự kiến và số lượng còn tại thời điểm báo giá. Báo giá incoming không được chuyển thành đơn bán trước khi nhập kho.

`GET /tong-quan` nhận `khoang=ngay|tuan|thang|nam`; khoảng tùy chọn dùng `khoang=tuy_chon&tu_ngay=YYYY-MM-DD&den_ngay=YYYY-MM-DD`. Ngày và biên tuần được tính theo múi giờ Việt Nam; tuần bắt đầu thứ Hai. Chỉ đơn hoàn thành và hoàn tiền một phần được tính vào doanh thu. `danh_muc_ban_chay` tổng hợp số lượng bán thuần theo tên danh mục snapshot (ưu tiên) hoặc danh mục sản phẩm hiện còn; trừ số lượng đổi trả đã hoàn tất, loại đơn đã hủy/hoàn tiền toàn bộ và bỏ qua dòng thiếu dữ liệu danh mục. Không dùng tồn kho. `tong_linh_kien_ban` và `tong_linh_kien_theo_danh_muc` lần lượt cho biết tổng số lượng bán thuần và phần có thể phân loại. Tỷ lệ trên biểu đồ lấy số lượng từng danh mục chia cho tổng số lượng bán thuần; vì vậy tỷ lệ các danh mục có thể cộng lại dưới 100% khi thiếu thông tin lịch sử danh mục.

Để dọn ảnh đã upload nhưng chưa gắn vào hồ sơ, dùng `DELETE /hinh-anh/{id}?anh_tam=1`; API từ chối xóa ảnh đã liên kết.

Request nhập hàng, bán hàng và đổi trả có thể gửi header `Idempotency-Key` để chống tạo giao dịch trùng khi retry. Mã phải có tối đa 128 ký tự, chỉ gồm chữ-số, dấu chấm, gạch dưới, hai chấm hoặc gạch ngang.

Phản hồi thành công: `{ "thanh_cong": true, "du_lieu": ... }`. Phản hồi lỗi: `{ "thanh_cong": false, "du_lieu": "Thông báo", "thong_bao": "Thông báo" }`.

## Đổi trả, bảo hành và khách hàng

POST /api/ban-hang nhận bao_hanh_thang tùy chọn trên dòng, số nguyên 0–1200. Khi thiếu SĐT và có tên, tạo hồ sơ không SĐT theo đơn, trừ khi đã chọn ID. GET /api/ban-hang/{id} trả so_luong_da_tra, da_hoan theo dòng.

POST /api/doi-tra ghi phiếu hoàn thành, cần Idempotency-Key, don_hang_id, loai=hoan_tien, ly_do, xac_nhan_da_nhan=true, xac_nhan_hoan_tien=true. Mỗi phần tử chi_tiet gồm chi_tiet_don_hang_id, da_tra_truoc bằng so_luong_da_tra vừa đọc, so_luong, so_tien_hoan, dua_vao_ton (boolean). Retry giữ khóa. Trả 409 khi dòng cũ, vượt giới hạn hoặc không phân bổ được bảo hành. Phiếu Trả hàng không cho cập nhật. Không có API sửa thời hạn sau bán.
