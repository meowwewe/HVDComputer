import { json, loi, laySo } from "./tien-ich/phan-hoi.js";
import { bamMatKhau, taoMuoi } from "./bao-mat/mat-khau.js";
import { ngayVietNam, laNgayISO, khoangNgayTongQuan } from "./tien-ich/ngay-thang.js";
import { chuanHoaDienThoai, chuanHoaTenTimKiem, trungTenKhach } from "./tien-ich/dien-thoai.js";
import {
  docNoiDungAnhGioiHan,
  loiSoLuongAnhSanPham,
  loaiAnhSanPhamTuBytes,
  MAX_PRODUCT_IMAGE_BYTES,
  MAX_PRODUCT_IMAGES
} from "./tien-ich/anh-san-pham.js";
import { loaiTongHopNhap } from "./tien-ich/loai-nhap.js";
import { GIOI_HAN_MA_SAN_PHAM, taoMaSanPham, thongBaoHetMaSanPham } from "./tien-ich/ma-san-pham.js";

const TINH_TRANG_SAN_PHAM = new Set(["moi", "con_bhh", "cu"]);
const TRANG_THAI_HANG_DANG_VE = new Set(["dang_ve", "da_nhan_mot_phan", "da_nhap_du", "da_huy"]);

function soNguyenKhongAm(value) {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value >= 0 ? value : null;
  }
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const number = Number(value.trim());
    return Number.isSafeInteger(number) ? number : null;
  }
  return null;
}

async function validateIncomingQuoteItem(env, item) {
  const source = item.nguon_ton || "ton_kho";
  if (!["ton_kho","hang_dang_ve"].includes(source)) {
    return { error: "Nguồn tồn trong báo giá không hợp lệ." };
  }
  if (source === "ton_kho") return { source };
  const batchId = Number(item.hang_dang_ve_id);
  if (!Number.isSafeInteger(batchId) || batchId < 1) {
    return { error: "Đợt hàng đang về trong báo giá không hợp lệ." };
  }
  const batch = await env.DB.prepare(
    `SELECT h.*, (h.so_luong_du_kien-h.so_luong_da_nhan) AS so_luong_dang_ve
     FROM hang_dang_ve h WHERE h.id=?`
  ).bind(batchId).first();
  const quantity = Number(item.so_luong ?? 1);
  if (!batch || !["dang_ve","da_nhan_mot_phan"].includes(batch.trang_thai) ||
      Number(batch.san_pham_id) !== Number(item.san_pham_id)) {
    return { error: "Đợt hàng đang về không còn hiệu lực hoặc không thuộc sản phẩm." };
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > Number(batch.so_luong_dang_ve)) {
    return { error: "Số lượng báo giá vượt quá hàng đang về còn lại." };
  }
  const cost = soNguyenKhongAm(item.gia_nhap_du_kien ?? item.gia_von);
  const sale = soNguyenKhongAm(item.gia_ban_du_kien ?? item.gia_ban);
  if (cost === null || sale === null ||
      cost !== Number(batch.gia_nhap_du_kien) ||
      sale !== Number(batch.gia_ban_du_kien)) {
    return { error: "Giá báo giá không khớp với đợt hàng đang về đã chọn." };
  }
  return { source, batch };
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  return origin && originAllowed(request, env) ? {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin"
  } : {};
}

function addCorsHeaders(request, env, response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(corsHeaders(request, env))) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function originAllowed(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  const allowed = String(env.CORS_ORIGINS || "http://localhost:8080,http://127.0.0.1:8080")
    .split(",").map(value => value.trim()).filter(Boolean);
  return allowed.includes(origin);
}

function cookieId(request, env) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${env.COOKIE_NAME || "hvd_session"}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

async function authenticated(request, env) {
  const id = cookieId(request, env);
  if (!id) return null;
  const row = await env.DB.prepare(
    `SELECT p.id,p.het_han,t.id AS tai_khoan_id,t.ho_ten,t.email,t.trang_thai,t.vai_tro
     FROM phien_dang_nhap p JOIN tai_khoan t ON t.id=p.tai_khoan_id
     WHERE p.id=? AND p.het_han > datetime('now')`
  ).bind(id).first();
  return row?.trang_thai === "hoat_dong" ? row : null;
}

function requireAuth(request, env) {
  return authenticated(request, env);
}

function paged(url, rows, total) {
  const page = Math.max(1, laySo(url.searchParams.get("trang"), 1));
  const size = Math.min(100, Math.max(1, laySo(url.searchParams.get("kich_thuoc"), 20)));
  return { du_lieu: rows, trang: page, kich_thuoc: size, tong: total };
}

async function countDB(db, sql, values) {
  const row = await db.prepare(sql).bind(...values).first();
  return row?.tong || 0;
}

async function donAnhR2(db, bucket, limit = 50) {
  if (!bucket) throw new Error("Thiếu binding R2 IMAGES để dọn ảnh.");
  const rows = await db.prepare(
    "SELECT object_key FROM anh_r2_can_don ORDER BY ngay_cap_nhat,object_key LIMIT ?"
  ).bind(limit).all();
  const failures = [];
  for (const { object_key: objectKey } of rows.results || []) {
    const referenced = await db.prepare("SELECT id FROM hinh_anh WHERE object_key=? LIMIT 1").bind(objectKey).first();
    if (referenced) {
      await db.prepare("DELETE FROM anh_r2_can_don WHERE object_key=?").bind(objectKey).run();
      continue;
    }
    try {
      await bucket.delete(objectKey);
      await db.prepare(
        "DELETE FROM anh_r2_can_don WHERE object_key=? AND NOT EXISTS(SELECT 1 FROM hinh_anh WHERE object_key=?)"
      ).bind(objectKey,objectKey).run();
    } catch (error) {
      console.error("Không thể dọn ảnh R2 đã xếp hàng.", error);
      await db.prepare(
        "UPDATE anh_r2_can_don SET so_lan_thu=so_lan_thu+1,loi_cuoi='R2 cleanup failed',ngay_cap_nhat=datetime('now') WHERE object_key=?"
      ).bind(objectKey).run();
      failures.push(objectKey);
    }
  }
  const pending = await db.prepare("SELECT COUNT(*) AS tong FROM anh_r2_can_don").first();
  return { da_xu_ly: (rows.results || []).length - failures.length, con_lai: Number(pending?.tong || 0), that_bai: failures.length };
}

function taoMa(prefix) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const ymd = `${parts.find(part => part.type === "year").value}${parts.find(part => part.type === "month").value}${parts.find(part => part.type === "day").value}`;
  return `${prefix}-${ymd}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function maSanPhamSql(total, index) {
  return `(SELECT 'SP'||printf('%05d',gia_tri-${total}+${index}) FROM bo_dem_ma WHERE khoa='san_pham')`;
}

const MAX_MA_SAN_PHAM_SQL = `COALESCE(MAX(CASE
  WHEN substr(ma,1,2)='SP' AND length(substr(ma,3))>0 AND substr(ma,3) NOT GLOB '*[^0-9]*'
  THEN CAST(substr(ma,3) AS INTEGER)
  ELSE 0 END),0)`;

const DASHBOARD_CATEGORY_SALES_SQL = `WITH returned_units AS (
  SELECT ct.chi_tiet_don_hang_id,SUM(ct.so_luong) AS so_luong_tra
  FROM chi_tiet_doi_tra ct
  JOIN doi_tra r ON r.id=ct.doi_tra_id
  WHERE r.trang_thai='hoan_thanh'
  GROUP BY ct.chi_tiet_don_hang_id
), eligible_sales AS (
  SELECT COALESCE(NULLIF(TRIM(c.san_pham_danh_muc_snapshot),''),dm.ten) AS danh_muc,
    CASE WHEN c.so_luong>COALESCE(r.so_luong_tra,0)
      THEN c.so_luong-COALESCE(r.so_luong_tra,0) ELSE 0 END AS so_luong
  FROM chi_tiet_don_hang c
  JOIN don_hang d ON d.id=c.don_hang_id
  LEFT JOIN san_pham s ON s.id=c.san_pham_id
  LEFT JOIN danh_muc dm ON dm.id=s.danh_muc_id
  LEFT JOIN returned_units r ON r.chi_tiet_don_hang_id=c.id
  WHERE d.trang_thai IN ('hoan_thanh','hoan_tien_mot_phan') AND d.ngay BETWEEN ? AND ?
), category_totals AS (
  SELECT danh_muc,SUM(so_luong) AS so_luong
  FROM eligible_sales
  WHERE danh_muc IS NOT NULL AND so_luong>0
  GROUP BY danh_muc
), totals AS (
  SELECT COALESCE(SUM(so_luong),0) AS tong_linh_kien_ban,
    COALESCE(SUM(CASE WHEN danh_muc IS NOT NULL THEN so_luong ELSE 0 END),0) AS tong_linh_kien_theo_danh_muc
  FROM eligible_sales
)
SELECT c.danh_muc,c.so_luong,t.tong_linh_kien_ban,t.tong_linh_kien_theo_danh_muc,0 AS is_summary
FROM category_totals c CROSS JOIN totals t
UNION ALL
SELECT NULL,NULL,t.tong_linh_kien_ban,t.tong_linh_kien_theo_danh_muc,1
FROM totals t WHERE NOT EXISTS (SELECT 1 FROM category_totals)
ORDER BY is_summary,so_luong DESC,danh_muc`;

function loiHetMaSanPham() {
  return loi(`Đã dùng hết mã SP${GIOI_HAN_MA_SAN_PHAM}. Cần thống nhất cách mở rộng định dạng trước khi tiếp tục.`, 409);
}

async function handle(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  const headers = corsHeaders(request, env);

  if (!originAllowed(request, env)) return loi("Nguồn truy cập không được phép.", 403);
  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { ...headers, "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key" } });
  }
  if (path === "/api/health") return json({ trang_thai: "tot", dich_vu: "HVDComputer API" }, 200, headers);

  if (path === "/api/dang-nhap" && method === "POST") {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const lock = await env.DB.prepare("SELECT khoa_den FROM gioi_han_dang_nhap WHERE dia_chi_ip=? AND khoa_den>datetime('now')").bind(ip).first();
    if (lock) return loi("Bạn đã đăng nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.", 429);
    const b = await request.json();
    const row = await env.DB.prepare("SELECT * FROM tai_khoan WHERE lower(email)=lower(?)").bind(String(b.email || "").trim()).first();
    const bam = row ? await bamMatKhau(String(b.mat_khau || ""), row.muoi) : "";
    if (!row || bam !== row.mat_khau_bam) {
      await env.DB.prepare(
        `INSERT INTO gioi_han_dang_nhap(dia_chi_ip,so_lan_sai,khoa_den)
         VALUES(?,1,NULL)
         ON CONFLICT(dia_chi_ip) DO UPDATE SET
           so_lan_sai=CASE WHEN gioi_han_dang_nhap.khoa_den IS NOT NULL AND gioi_han_dang_nhap.khoa_den<=datetime('now') THEN 1 ELSE gioi_han_dang_nhap.so_lan_sai+1 END,
           khoa_den=CASE WHEN (CASE WHEN gioi_han_dang_nhap.khoa_den IS NOT NULL AND gioi_han_dang_nhap.khoa_den<=datetime('now') THEN 1 ELSE gioi_han_dang_nhap.so_lan_sai+1 END)>=5 THEN datetime('now','+15 minutes') ELSE NULL END,
           ngay_cap_nhat=datetime('now')`
      ).bind(ip).run();
      return loi("Email hoặc mật khẩu không đúng.", 401);
    }
    await env.DB.prepare("DELETE FROM gioi_han_dang_nhap WHERE dia_chi_ip=?").bind(ip).run();
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO phien_dang_nhap(id,tai_khoan_id,het_han) VALUES(?,?,datetime('now','+12 hours'))")
      .bind(id, row.id).run();
    const secure = url.protocol === "https:" ? " Secure;" : "";
    const sameSite = url.protocol === "https:" ? "SameSite=None" : "SameSite=Lax";
    const cookie = `${env.COOKIE_NAME || "hvd_session"}=${encodeURIComponent(id)}; HttpOnly;${secure} ${sameSite}; Path=/; Max-Age=43200`;
    return json({ tai_khoan: { id: row.id, ho_ten: row.ho_ten, email: row.email, vai_tro: row.vai_tro } }, 200, { ...headers, "Set-Cookie": cookie });
  }

  if (path === "/api/dang-xuat" && method === "POST") {
    const id = cookieId(request, env);
    if (id) await env.DB.prepare("DELETE FROM phien_dang_nhap WHERE id=?").bind(id).run();
    const secure = url.protocol === "https:" ? " Secure;" : "";
    const sameSite = url.protocol === "https:" ? "SameSite=None" : "SameSite=Lax";
    return json({ da_dang_xuat: true }, 200, { ...headers, "Set-Cookie": `${env.COOKIE_NAME || "hvd_session"}=; HttpOnly;${secure} ${sameSite}; Path=/; Max-Age=0` });
  }

  if (path === "/api/cai-dat/khoi-tao-quan-tri" && method === "POST") {
    const existing = await env.DB.prepare("SELECT id FROM tai_khoan LIMIT 1").first();
    if (existing) return loi("Tài khoản quản trị đã tồn tại.", 409);
    if (!env.SETUP_SECRET) return loi("Thiếu khóa thiết lập một lần.", 403);
    const b = await request.json();
    if (!b.khoa_thiet_lap || b.khoa_thiet_lap !== env.SETUP_SECRET) return loi("Khóa thiết lập không đúng.", 403);
    const email = String(b.email || "").trim();
    const matKhau = String(b.mat_khau || "");
    if (!email || matKhau.length < 12) return loi("Email và mật khẩu quản trị không hợp lệ.", 400);
    const muoi = await taoMuoi();
    const bam = await bamMatKhau(matKhau, muoi);
    await env.DB.prepare("INSERT INTO tai_khoan(ho_ten,email,mat_khau_bam,muoi,vai_tro) VALUES(?,?,?,?, 'quan_tri')")
      .bind("Quản trị HVDComputer", email, bam, muoi).run();
    return json({ da_tao: true });
  }

  const auth = await requireAuth(request, env);
  if (!auth) return loi("Vui lòng đăng nhập.", 401);

  if (path === "/api/tai-khoan" && method === "GET") return json({ id: auth.tai_khoan_id, ho_ten: auth.ho_ten, email: auth.email, vai_tro: auth.vai_tro }, 200, headers);

  if (path === "/api/quan-tri/don-anh-r2" && method === "POST") {
    if (auth.vai_tro !== "quan_tri") return loi("Chỉ quản trị viên được dọn ảnh R2.", 403);
    const result = await donAnhR2(env.DB, env.IMAGES);
    return json(result, result.that_bai ? 503 : 200, headers);
  }

  if (path === "/api/tai-khoan/doi-mat-khau" && method === "POST") {
    const b = await request.json();
    if (String(b.mat_khau_moi || "").length < 12) return loi("Mật khẩu mới ít nhất 12 ký tự.", 400);
    const row = await env.DB.prepare("SELECT * FROM tai_khoan WHERE id=?").bind(auth.tai_khoan_id).first();
    const oldHash = await bamMatKhau(String(b.mat_khau_cu || ""), row.muoi);
    if (oldHash !== row.mat_khau_bam) return loi("Mật khẩu cũ không đúng.", 400);
    const muoi = await taoMuoi();
    const bam = await bamMatKhau(String(b.mat_khau_moi), muoi);
    await env.DB.prepare("UPDATE tai_khoan SET mat_khau_bam=?,muoi=?,ngay_cap_nhat=datetime('now') WHERE id=?").bind(bam, muoi, row.id).run();
    await env.DB.prepare("DELETE FROM phien_dang_nhap WHERE tai_khoan_id=?").bind(row.id).run();
    return json({ da_doi: true });
  }

  if (path === "/api/tong-quan" && method === "GET") {
    const range = url.searchParams.get("khoang") || "thang";
    const dates = khoangNgayTongQuan(
      range,
      url.searchParams.get("tu_ngay"),
      url.searchParams.get("den_ngay"),
      ngayVietNam()
    );
    if (!dates) {
      return loi("Khoảng ngày tổng quan không hợp lệ.", 400);
    }
    const { tu_ngay: tuNgay, den_ngay: denNgay } = dates;
    const [doanhThu, von, giaVonTon, ton, don, khach, tonCanhBao, sanPhamMoi, sanPhamConBhh, sanPhamCu, incomingQuantity, incomingProducts, chart, banChay, donGan, nhapGan, tonLau, categorySales] = await Promise.all([
      env.DB.prepare("SELECT COALESCE(SUM(tong_thanh_toan),0) tong FROM don_hang WHERE trang_thai IN ('hoan_thanh','hoan_tien_mot_phan') AND ngay BETWEEN ? AND ?").bind(tuNgay, denNgay).first(),
      env.DB.prepare("SELECT COALESCE(SUM(tong_von),0) tong FROM don_hang WHERE trang_thai IN ('hoan_thanh','hoan_tien_mot_phan') AND ngay BETWEEN ? AND ?").bind(tuNgay, denNgay).first(),
      env.DB.prepare(`SELECT
        COALESCE((SELECT SUM(so_luong_con_lai*gia_von) FROM ton_kho_lo),0)+
        COALESCE((SELECT SUM(gia_von) FROM linh_kien WHERE trang_thai='san_sang'),0) tong`).first(),
      env.DB.prepare("SELECT COALESCE(SUM(ton_kho),0) tong FROM san_pham").first(),
      env.DB.prepare("SELECT COUNT(*) tong FROM don_hang WHERE trang_thai IN ('hoan_thanh','hoan_tien_mot_phan') AND ngay BETWEEN ? AND ?").bind(tuNgay, denNgay).first(),
      env.DB.prepare("SELECT COUNT(*) tong FROM khach_hang").first(),
      env.DB.prepare("SELECT COUNT(*) tong FROM san_pham WHERE ton_kho <= ton_toi_thieu AND trang_thai='dang_ban'").first(),
      env.DB.prepare("SELECT COALESCE(SUM(ton_kho),0) tong FROM san_pham WHERE tinh_trang='moi'").first(),
      env.DB.prepare("SELECT COALESCE(SUM(ton_kho),0) tong FROM san_pham WHERE tinh_trang='con_bhh'").first(),
      env.DB.prepare("SELECT COALESCE(SUM(ton_kho),0) tong FROM san_pham WHERE tinh_trang='cu'").first(),
      env.DB.prepare(
        `SELECT COALESCE(SUM(h.so_luong_du_kien-h.so_luong_da_nhan),0) tong
         FROM hang_dang_ve h WHERE h.trang_thai IN ('dang_ve','da_nhan_mot_phan')`
      ).first(),
      env.DB.prepare(
        `SELECT COUNT(DISTINCT h.san_pham_id) tong FROM hang_dang_ve h
         WHERE h.trang_thai IN ('dang_ve','da_nhan_mot_phan')`
      ).first(),
      env.DB.prepare(`SELECT ngay,SUM(doanh_thu) doanh_thu,SUM(loi_nhuan) loi_nhuan,SUM(tien_nhap) tien_nhap,SUM(so_ban) so_ban
        FROM (
          SELECT ngay,SUM(tong_thanh_toan) doanh_thu,SUM(loi_nhuan_gop) loi_nhuan,0 tien_nhap,0 so_ban
          FROM don_hang WHERE trang_thai IN ('hoan_thanh','hoan_tien_mot_phan') AND ngay BETWEEN ? AND ? GROUP BY ngay
          UNION ALL
          SELECT ngay,0,0,SUM(tong_tien),0 FROM phieu_nhap WHERE trang_thai='hoan_thanh' AND ngay BETWEEN ? AND ? GROUP BY ngay
          UNION ALL
          SELECT d.ngay,0,0,0,SUM(c.so_luong-c.so_luong_da_tra) FROM chi_tiet_don_hang c JOIN don_hang d ON d.id=c.don_hang_id
          WHERE d.trang_thai IN ('hoan_thanh','hoan_tien_mot_phan') AND d.ngay BETWEEN ? AND ? GROUP BY d.ngay
        ) GROUP BY ngay ORDER BY ngay`).bind(tuNgay, denNgay, tuNgay, denNgay, tuNgay, denNgay).all(),
      env.DB.prepare(
          `SELECT COALESCE(s.ten,c.san_pham_ten_snapshot,'Sản phẩm đã xóa') AS ten,SUM(c.so_luong-c.so_luong_da_tra) AS so_luong
           FROM chi_tiet_don_hang c JOIN don_hang d ON d.id=c.don_hang_id
           LEFT JOIN san_pham s ON s.id=c.san_pham_id
           WHERE d.trang_thai IN ('hoan_thanh','hoan_tien_mot_phan') AND d.ngay BETWEEN ? AND ?
           GROUP BY COALESCE(s.id,c.san_pham_id,c.san_pham_ma_snapshot,c.san_pham_ten_snapshot),
             COALESCE(s.ten,c.san_pham_ten_snapshot,'Sản phẩm đã xóa')
           HAVING SUM(c.so_luong-c.so_luong_da_tra)>0 ORDER BY so_luong DESC LIMIT 10`
      ).bind(tuNgay,denNgay).all(),
      env.DB.prepare("SELECT d.ma,d.ngay,d.tong_thanh_toan,COALESCE(NULLIF(d.ten_khach,''),k.ho_ten) ten_khach FROM don_hang d LEFT JOIN khach_hang k ON k.id=d.khach_hang_id WHERE d.trang_thai IN ('hoan_thanh','hoan_tien_mot_phan') AND d.ngay BETWEEN ? AND ? ORDER BY d.id DESC LIMIT 5").bind(tuNgay, denNgay).all(),
      env.DB.prepare("SELECT ma,ngay,tong_tien,nguoi_ban FROM phieu_nhap WHERE trang_thai='hoan_thanh' AND ngay BETWEEN ? AND ? ORDER BY id DESC LIMIT 5").bind(tuNgay, denNgay).all(),
      env.DB.prepare("SELECT ma,ten,ton_kho,ngay_cap_nhat FROM san_pham WHERE ton_kho>0 ORDER BY ngay_cap_nhat ASC LIMIT 10").all(),
      env.DB.prepare(DASHBOARD_CATEGORY_SALES_SQL).bind(tuNgay,denNgay).all()
    ]);
    const categorySalesRows = categorySales.results || [];
    const categorySummary = categorySalesRows[0] || {};
    return json({
      tu_ngay: tuNgay, den_ngay: denNgay,
      doanh_thu: doanhThu?.tong || 0, gia_von: giaVonTon?.tong || 0,
      loi_nhuan: (doanhThu?.tong || 0) - (von?.tong || 0), gia_von_ban_ra: von?.tong || 0,
      ton_kho: ton?.tong || 0, so_don: don?.tong || 0, so_khach: khach?.tong || 0,
      hang_dang_ve: incomingQuantity?.tong || 0, so_san_pham_dang_ve: incomingProducts?.tong || 0,
      canh_bao_ton: tonCanhBao?.tong || 0, linh_kien_moi: sanPhamMoi?.tong || 0,
      linh_kien_con_bhh: sanPhamConBhh?.tong || 0,
      linh_kien_cu: sanPhamCu?.tong || 0, bieu_do: chart.results || [],
      danh_muc_ban_chay: categorySalesRows.filter(row => row.danh_muc != null),
      tong_linh_kien_ban: categorySummary.tong_linh_kien_ban || 0,
      tong_linh_kien_theo_danh_muc: categorySummary.tong_linh_kien_theo_danh_muc || 0,
      ban_chay: banChay.results || [], don_gan: donGan.results || [],
      nhap_gan: nhapGan.results || [], ton_lau: tonLau.results || []
    }, 200, headers);
  }

  if (path === "/api/danh-muc") {
    if (method === "GET") {
      const q = url.searchParams.get("q") || "";
      const rows = await env.DB.prepare(
        `SELECT d.id,d.ten,d.thu_tu,d.trang_thai,d.ngay_tao,d.ngay_cap_nhat,COUNT(s.id) AS so_san_pham,
          COALESCE((SELECT SUM(h.so_luong_du_kien-h.so_luong_da_nhan)
            FROM hang_dang_ve h JOIN san_pham p ON p.id=h.san_pham_id
            WHERE p.danh_muc_id=d.id AND h.trang_thai IN ('dang_ve','da_nhan_mot_phan')),0) AS so_luong_dang_ve
         FROM danh_muc d LEFT JOIN san_pham s ON s.danh_muc_id=d.id
         WHERE d.ten LIKE ? GROUP BY d.id ORDER BY d.thu_tu,d.ten`
      ).bind(`%${q}%`).all();
      return json(rows.results || [], 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      if (!String(b.ten || "").trim()) return loi("Tên danh mục không được để trống.", 400);
      try {
        await env.DB.prepare("INSERT INTO danh_muc(ten,thu_tu,trang_thai) VALUES(?,?,?)")
          .bind(b.ten.trim(), laySo(b.thu_tu), b.trang_thai || "dang_su_dung").run();
        return json({ da_tao: true }, 201);
      } catch (error) {
        if (String(error.message).includes("UNIQUE constraint failed")) return loi("Danh mục đã tồn tại.", 409);
        throw error;
      }
    }
  }

  if (path.startsWith("/api/danh-muc/") && ["PUT","PATCH","DELETE"].includes(method)) {
    const id = Number(path.split("/").pop());
    if (method === "DELETE") {
      const used = await env.DB.prepare("SELECT COUNT(*) tong FROM san_pham WHERE danh_muc_id=?").bind(id).first();
      if ((used?.tong || 0) > 0) return loi("Không thể xóa danh mục đang được liên kết với sản phẩm.", 409);
      await env.DB.prepare("DELETE FROM danh_muc WHERE id=?").bind(id).run();
      return json({ da_xoa: true });
    }
    const b = await request.json();
    await env.DB.prepare("UPDATE danh_muc SET ten=?,thu_tu=?,trang_thai=?,ngay_cap_nhat=datetime('now') WHERE id=?")
      .bind(b.ten, laySo(b.thu_tu), b.trang_thai || "dang_su_dung", id).run();
    return json({ da_cap_nhat: true });
  }

  if (path === "/api/hang-dang-ve" || path.startsWith("/api/hang-dang-ve/")) {
    const parts = path.split("/").filter(Boolean);
    const id = parts.length === 3 ? Number(parts[2]) : null;
    if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return loi("Mã đợt hàng đang về không hợp lệ.", 400);
    if (method === "GET" && parts.length === 2) {
      const q = url.searchParams.get("q") || "";
      const sanPhamId = url.searchParams.get("san_pham_id");
      const trangThai = url.searchParams.get("trang_thai");
      const page = Math.max(1, laySo(url.searchParams.get("trang"), 1));
      const size = Math.min(100, Math.max(1, laySo(url.searchParams.get("kich_thuoc"), 20)));
      if (trangThai && !TRANG_THAI_HANG_DANG_VE.has(trangThai)) return loi("Trạng thái hàng đang về không hợp lệ.", 400);
      const conditions = ["(s.ten LIKE ? OR s.ma LIKE ?)"];
      const values = [`%${q}%`,`%${q}%`];
      if (sanPhamId) {
        const productId = Number(sanPhamId);
        if (!Number.isSafeInteger(productId) || productId < 1) return loi("Mã sản phẩm không hợp lệ.", 400);
        conditions.push("h.san_pham_id=?");
        values.push(productId);
      }
      if (trangThai) {
        conditions.push("h.trang_thai=?");
        values.push(trangThai);
      }
      const where = conditions.join(" AND ");
      const [rows,total] = await Promise.all([
        env.DB.prepare(
          `SELECT h.*,s.ma AS san_pham_ma,s.ten AS san_pham_ten,s.danh_muc_id,d.ten AS danh_muc,
            (h.so_luong_du_kien-h.so_luong_da_nhan) AS so_luong_dang_ve
           FROM hang_dang_ve h JOIN san_pham s ON s.id=h.san_pham_id
           LEFT JOIN danh_muc d ON d.id=s.danh_muc_id
           WHERE ${where} ORDER BY h.id DESC LIMIT ? OFFSET ?`
        ).bind(...values,size,(page-1)*size).all(),
        countDB(env.DB, `SELECT COUNT(*) tong FROM hang_dang_ve h JOIN san_pham s ON s.id=h.san_pham_id WHERE ${where}`, values)
      ]);
      return json(paged(url, rows.results || [], total), 200, headers);
    }
    if (method === "GET" && parts.length === 3) {
      const row = await env.DB.prepare(
        `SELECT h.*,s.ma AS san_pham_ma,s.ten AS san_pham_ten,s.danh_muc_id,d.ten AS danh_muc,
          (h.so_luong_du_kien-h.so_luong_da_nhan) AS so_luong_dang_ve
         FROM hang_dang_ve h JOIN san_pham s ON s.id=h.san_pham_id
         LEFT JOIN danh_muc d ON d.id=s.danh_muc_id WHERE h.id=?`
      ).bind(id).first();
      if (!row) return loi("Không tìm thấy đợt hàng đang về.", 404);
      return json(row, 200, headers);
    }
    if (auth.vai_tro !== "quan_tri") return loi("Chỉ quản trị viên được quản lý hàng đang về.", 403);
    if (method === "POST" && parts.length === 2) {
      const b = await request.json();
      if (!b || typeof b !== "object" || Array.isArray(b)) return loi("Dữ liệu hàng đang về không hợp lệ.", 400);
      const expectedQuantity = Number(b.so_luong_du_kien);
      const expectedCost = soNguyenKhongAm(b.gia_nhap_du_kien);
      const expectedSale = soNguyenKhongAm(b.gia_ban_du_kien);
      if (!Number.isSafeInteger(expectedQuantity) || expectedQuantity < 1 ||
          !Number.isSafeInteger(expectedCost) || expectedCost < 0 ||
          !Number.isSafeInteger(expectedSale) || expectedSale < 0) {
        return loi("Số lượng hoặc giá dự kiến không hợp lệ.", 400);
      }
      const arrivalDate = b.ngay_du_kien == null || b.ngay_du_kien === "" ? null : String(b.ngay_du_kien);
      if (arrivalDate && !laNgayISO(arrivalDate)) return loi("Ngày về dự kiến không hợp lệ.", 400);
      if (b.ghi_chu != null && (typeof b.ghi_chu !== "string" || b.ghi_chu.length > 2000)) {
        return loi("Ghi chú hàng đang về không hợp lệ.", 400);
      }
      const khoa = request.headers.get("Idempotency-Key") || b.khoa_yeu_cau || null;
      if (khoa && (khoa.length > 128 || !/^[a-zA-Z0-9._:-]+$/.test(khoa))) {
        return loi("Mã chống gửi trùng không hợp lệ.", 400);
      }
      if (khoa) {
        const existing = await env.DB.prepare(
          "SELECT id FROM hang_dang_ve WHERE khoa_yeu_cau=?"
        ).bind(khoa).first();
        if (existing) return json({ da_tao: true, da_ton_tai: true, id: existing.id });
      }
      const existingProductId = b.san_pham_id == null || b.san_pham_id === "" ? null : Number(b.san_pham_id);
      const newProduct = b.san_pham_moi;
      if ((existingProductId === null) === (newProduct == null)) return loi("Chọn sản phẩm có sẵn hoặc cung cấp sản phẩm mới.", 400);
      let productId = existingProductId;
      const statements = [];
      let productInsertIndex = -1;
      let incomingInsertIndex = -1;
      if (existingProductId !== null) {
        if (!Number.isSafeInteger(existingProductId) || existingProductId < 1) return loi("Mã sản phẩm không hợp lệ.", 400);
        const product = await env.DB.prepare("SELECT id FROM san_pham WHERE id=?").bind(existingProductId).first();
        if (!product) return loi("Sản phẩm không tồn tại.", 404);
      } else {
        if (typeof newProduct !== "object" || Array.isArray(newProduct)) return loi("Thông tin sản phẩm mới không hợp lệ.", 400);
        const ten = typeof newProduct.ten === "string" ? newProduct.ten.trim() : "";
        const danhMucId = Number(newProduct.danh_muc_id);
        const tinhTrang = newProduct.tinh_trang;
        const thuongHieu = typeof newProduct.thuong_hieu === "string" ? newProduct.thuong_hieu.trim() : "";
        const baoHanh = Number(newProduct.bao_hanh_thang || 0);
        const ghiChu = typeof newProduct.ghi_chu === "string" ? newProduct.ghi_chu.trim() : "";
        if (!ten || ten.length > 200 || !TINH_TRANG_SAN_PHAM.has(tinhTrang) ||
            !Number.isSafeInteger(danhMucId) || danhMucId < 1 ||
            !Number.isSafeInteger(baoHanh) || baoHanh < 0 || baoHanh > 1200 ||
            thuongHieu.length > 120 || ghiChu.length > 1000) {
          return loi("Thông tin sản phẩm mới không hợp lệ.", 400);
        }
        if (!await env.DB.prepare("SELECT id FROM danh_muc WHERE id=? AND trang_thai='dang_su_dung'").bind(danhMucId).first()) {
          return loi("Danh mục sản phẩm mới không tồn tại hoặc không còn sử dụng.", 400);
        }
        const candidates = await env.DB.prepare(
          "SELECT ma,ten,thuong_hieu FROM san_pham WHERE danh_muc_id=? AND tinh_trang=?"
        ).bind(danhMucId,tinhTrang).all();
        const normalizedName = chuanHoaTenTimKiem(ten);
        const normalizedBrand = chuanHoaTenTimKiem(thuongHieu);
        const duplicate = (candidates.results || []).find(item =>
          chuanHoaTenTimKiem(item.ten) === normalizedName &&
          chuanHoaTenTimKiem(item.thuong_hieu) === normalizedBrand
        );
        if (duplicate) return loi(`Sản phẩm đã tồn tại (${duplicate.ma}); hãy chọn sản phẩm đó.`, 409);
        const imageKeys = Array.isArray(newProduct.anh_object_keys) ? newProduct.anh_object_keys : [];
        if (imageKeys.length > MAX_PRODUCT_IMAGES ||
            new Set(imageKeys).size !== imageKeys.length ||
            imageKeys.some(key => typeof key !== "string" || !key.startsWith("san-pham/"))) {
          return loi("Danh sách ảnh sản phẩm mới không hợp lệ.", 400);
        }
        for (const key of imageKeys) {
          const image = await env.DB.prepare(
            "SELECT id FROM hinh_anh WHERE object_key=? AND san_pham_id IS NULL AND bao_hanh_id IS NULL"
          ).bind(key).first();
          if (!image) return loi("Ảnh sản phẩm đã dùng hoặc không tồn tại.", 409);
        }
        statements.push(env.DB.prepare(
          `UPDATE bo_dem_ma SET gia_tri=MAX(gia_tri,
            (SELECT ${MAX_MA_SAN_PHAM_SQL} FROM san_pham))+1 WHERE khoa='san_pham'`
        ));
        productInsertIndex = statements.length;
        statements.push(env.DB.prepare(
          `INSERT INTO san_pham(ma,ten,danh_muc_id,thuong_hieu,tinh_trang,ton_kho,ton_toi_thieu,gia_nhap,gia_ban,bao_hanh_thang,ngoai_hinh,ghi_chu,trang_thai)
           SELECT 'SP'||printf('%05d',gia_tri),?,?,?,?,0,0,0,?,?,?,?,'dang_ban'
           FROM bo_dem_ma WHERE khoa='san_pham'`
        ).bind(ten,danhMucId,thuongHieu||null,tinhTrang,expectedSale,baoHanh,null,ghiChu||null));
        for (const key of imageKeys) {
          statements.push(env.DB.prepare(
            `UPDATE hinh_anh SET san_pham_id=(SELECT id FROM san_pham WHERE ma=
              (SELECT 'SP'||printf('%05d',gia_tri) FROM bo_dem_ma WHERE khoa='san_pham'))
             WHERE object_key=? AND san_pham_id IS NULL`
          ).bind(key));
        }
      }
      incomingInsertIndex = statements.length;
      if (existingProductId !== null) {
        statements.push(env.DB.prepare(
          `INSERT INTO hang_dang_ve(san_pham_id,so_luong_du_kien,so_luong_da_nhan,gia_nhap_du_kien,gia_ban_du_kien,ngay_du_kien,trang_thai,ghi_chu,khoa_yeu_cau)
           VALUES(?,?,0,?,?,?,'dang_ve',?,?)`
        ).bind(existingProductId,expectedQuantity,expectedCost,expectedSale,arrivalDate,b.ghi_chu || null,khoa));
      } else {
        statements.push(env.DB.prepare(
          `INSERT INTO hang_dang_ve(san_pham_id,so_luong_du_kien,so_luong_da_nhan,gia_nhap_du_kien,gia_ban_du_kien,ngay_du_kien,trang_thai,ghi_chu,khoa_yeu_cau)
           SELECT id,?,0,?,?,?,'dang_ve',?,? FROM san_pham WHERE ma=
             (SELECT 'SP'||printf('%05d',gia_tri) FROM bo_dem_ma WHERE khoa='san_pham')`
        ).bind(expectedQuantity,expectedCost,expectedSale,arrivalDate,b.ghi_chu || null,khoa));
      }
      try {
        const results = await env.DB.batch(statements);
        if (existingProductId === null) {
          const createdProductId = results[productInsertIndex]?.meta?.last_row_id;
          if (!createdProductId) throw new Error("Không truy xuất được sản phẩm mới.");
          productId = createdProductId;
        }
        const incomingId = results[incomingInsertIndex]?.meta?.last_row_id;
        if (!incomingId) throw new Error("Không tạo được đợt hàng đang về.");
        return json({ da_tao: true, id: incomingId, san_pham_id: productId }, 201);
      } catch (error) {
        if (khoa) {
          const existing = await env.DB.prepare("SELECT id FROM hang_dang_ve WHERE khoa_yeu_cau=?").bind(khoa).first();
          if (existing) return json({ da_tao: true, da_ton_tai: true, id: existing.id });
        }
        if (String(error.message).includes("UNIQUE constraint failed")) return loi("Sản phẩm hoặc mã chống gửi trùng.", 409);
        throw error;
      }
    }
    if (["PUT","PATCH"].includes(method) && parts.length === 3) {
      const current = await env.DB.prepare(
        "SELECT * FROM hang_dang_ve WHERE id=?"
      ).bind(id).first();
      if (!current) return loi("Không tìm thấy đợt hàng đang về.", 404);
      if (!["dang_ve","da_nhan_mot_phan"].includes(current.trang_thai)) {
        return loi("Chỉ có thể sửa đợt hàng đang về hoặc đã nhận một phần.", 409);
      }
      const b = await request.json();
      const expectedQuantity = b.so_luong_du_kien == null ? current.so_luong_du_kien : Number(b.so_luong_du_kien);
      const hasExpectedCost = Object.hasOwn(b, "gia_nhap_du_kien");
      const hasExpectedSale = Object.hasOwn(b, "gia_ban_du_kien");
      const expectedCost = hasExpectedCost
        ? soNguyenKhongAm(b.gia_nhap_du_kien)
        : Number(current.gia_nhap_du_kien);
      const expectedSale = hasExpectedSale
        ? soNguyenKhongAm(b.gia_ban_du_kien)
        : Number(current.gia_ban_du_kien);
      const arrivalDate = b.ngay_du_kien === undefined ? current.ngay_du_kien :
        (b.ngay_du_kien == null || b.ngay_du_kien === "" ? null : String(b.ngay_du_kien));
      const note = b.ghi_chu === undefined ? current.ghi_chu : b.ghi_chu;
      if (!Number.isSafeInteger(expectedQuantity) || expectedQuantity < 1 ||
          expectedQuantity < current.so_luong_da_nhan ||
          expectedCost === null || expectedSale === null ||
          (arrivalDate && !laNgayISO(arrivalDate)) ||
          (note != null && (typeof note !== "string" || note.length > 2000))) {
        return loi("Dữ liệu sửa hàng đang về không hợp lệ.", 400);
      }
      const status = expectedQuantity === current.so_luong_da_nhan ? "da_nhap_du" :
        current.so_luong_da_nhan > 0 ? "da_nhan_mot_phan" : "dang_ve";
      const result = await env.DB.prepare(
        `UPDATE hang_dang_ve SET so_luong_du_kien=?,gia_nhap_du_kien=?,gia_ban_du_kien=?,
          ngay_du_kien=?,trang_thai=?,ghi_chu=?,ngay_cap_nhat=datetime('now')
         WHERE id=? AND so_luong_da_nhan=? AND trang_thai=?`
      ).bind(expectedQuantity,expectedCost,expectedSale,arrivalDate,status,note,id,
        current.so_luong_da_nhan,current.trang_thai).run();
      if (!result?.meta?.changes) return loi("Đợt hàng đã thay đổi đồng thời; hãy tải lại rồi thử lại.", 409);
      return json({ da_cap_nhat: true });
    }
    if (method === "DELETE" && parts.length === 3) {
      const current = await env.DB.prepare(
        "SELECT id,so_luong_da_nhan,trang_thai FROM hang_dang_ve WHERE id=?"
      ).bind(id).first();
      if (!current) return loi("Không tìm thấy đợt hàng đang về.", 404);
      if (!["dang_ve","da_nhan_mot_phan"].includes(current.trang_thai)) {
        return loi("Chỉ có thể hủy đợt hàng đang về hoặc đã nhận một phần.", 409);
      }
      const result = await env.DB.prepare(
        `UPDATE hang_dang_ve SET trang_thai='da_huy',ngay_cap_nhat=datetime('now')
         WHERE id=? AND so_luong_da_nhan=? AND trang_thai=?`
      ).bind(id,current.so_luong_da_nhan,current.trang_thai).run();
      if (!result?.meta?.changes) return loi("Đợt hàng đã thay đổi đồng thời; hãy tải lại rồi thử lại.", 409);
      return json({ da_huy: true, da_nhan: current.so_luong_da_nhan });
    }
    return loi("Yêu cầu hàng đang về không hợp lệ.", 404);
  }

  if (path === "/api/san-pham/thong-ke" && method === "GET") {
    const stats = await env.DB.prepare(
      `SELECT COUNT(*) AS tong_san_pham,COALESCE(SUM(s.ton_kho),0) AS tong_ton_kho,
       COALESCE(SUM(CASE WHEN s.tinh_trang='moi' THEN s.ton_kho ELSE 0 END),0) AS so_luong_moi,
     COALESCE(SUM(CASE WHEN s.tinh_trang='con_bhh' THEN s.ton_kho ELSE 0 END),0) AS so_luong_con_bhh,
       COALESCE(SUM(CASE WHEN s.tinh_trang='cu' THEN s.ton_kho ELSE 0 END),0) AS so_luong_cu,
       COALESCE(SUM(CASE WHEN s.ton_kho=0 THEN 1 ELSE 0 END),0) AS so_san_pham_het_hang,
       (SELECT COALESCE(SUM(h.so_luong_du_kien-h.so_luong_da_nhan),0)
        FROM hang_dang_ve h WHERE h.trang_thai IN ('dang_ve','da_nhan_mot_phan')) AS tong_dang_ve,
       (SELECT COUNT(DISTINCT h.san_pham_id) FROM hang_dang_ve h
        WHERE h.trang_thai IN ('dang_ve','da_nhan_mot_phan')) AS so_san_pham_dang_ve,
       COALESCE(SUM(MAX(s.ton_kho-COALESCE(l.so_luong,0),0)*s.gia_nhap+COALESCE(l.gia_von,0)),0) AS gia_von_ton_kho
       FROM san_pham s LEFT JOIN (
         SELECT san_pham_id,COUNT(*) AS so_luong,SUM(gia_von) AS gia_von
         FROM linh_kien WHERE trang_thai='san_sang' GROUP BY san_pham_id
       ) l ON l.san_pham_id=s.id`
    ).first();
    return json(stats || {}, 200, headers);
  }

  if (path === "/api/san-pham/thuong-hieu" && method === "GET") {
    const brands = await env.DB.prepare(
      "SELECT DISTINCT trim(thuong_hieu) AS thuong_hieu FROM san_pham WHERE thuong_hieu IS NOT NULL AND trim(thuong_hieu)<>'' ORDER BY thuong_hieu COLLATE NOCASE"
    ).all();
    return json((brands.results || []).map(row => row.thuong_hieu), 200, headers);
  }

  if (path === "/api/san-pham/ma-moi" && method === "GET") {
    const soLuong = url.searchParams.has("so_luong") ? Number(url.searchParams.get("so_luong")) : 1;
    if (!Number.isSafeInteger(soLuong) || soLuong < 1 || soLuong > 100) {
      return loi("Số lượng mã cần xem trước phải từ 1 đến 100.", 400);
    }
    const [sequence, existing] = await Promise.all([
      env.DB.prepare("SELECT gia_tri FROM bo_dem_ma WHERE khoa='san_pham'").first(),
      env.DB.prepare(`SELECT ${MAX_MA_SAN_PHAM_SQL} AS gia_tri FROM san_pham`).first()
    ]);
    const next = Math.max(Number(sequence?.gia_tri) || 0, Number(existing?.gia_tri) || 0) + 1;
    if (next + soLuong - 1 > GIOI_HAN_MA_SAN_PHAM) return loiHetMaSanPham();
    const danhSach = Array.from({ length: soLuong }, (_, index) => taoMaSanPham(next + index));
    return json({ ma: danhSach[0], danh_sach: danhSach }, 200, headers);
  }

  if (path === "/api/san-pham") {
    if (method === "GET") {
      const q = url.searchParams.get("q") || "";
      const tinhTrang = url.searchParams.get("tinh_trang");
      const trangThai = url.searchParams.get("trang_thai");
      const danhMuc = url.searchParams.get("danh_muc_id");
      const thuongHieu = url.searchParams.get("thuong_hieu");
      const ton = url.searchParams.get("ton");
      const trangThaiHang = url.searchParams.get("trang_thai_hang");
      const giaTu = url.searchParams.get("gia_tu");
      const giaDen = url.searchParams.get("gia_den");
      if (tinhTrang && !TINH_TRANG_SAN_PHAM.has(tinhTrang)) return loi("Tình trạng sản phẩm không hợp lệ.", 400);
      const page = Math.max(1, laySo(url.searchParams.get("trang"), 1));
      const size = Math.min(100, Math.max(1, laySo(url.searchParams.get("kich_thuoc"), 20)));
      const conditions = ["(s.ten LIKE ? OR s.ma LIKE ? OR EXISTS(SELECT 1 FROM linh_kien l WHERE l.san_pham_id=s.id AND l.so_seri LIKE ?))"];
      const filters = [`%${q}%`,`%${q}%`,`%${q}%`];
      if (trangThai === "dang_ban" || trangThai === "ngung_ban") {
        conditions.push("s.trang_thai=?");
        filters.push(trangThai);
      } else if (trangThai !== "tat_ca") {
        conditions.push("s.trang_thai='dang_ban'");
      }
      if (tinhTrang) { conditions.push("s.tinh_trang=?"); filters.push(tinhTrang); }
      if (danhMuc) { conditions.push("s.danh_muc_id=?"); filters.push(Number(danhMuc)); }
      if (thuongHieu) { conditions.push("s.thuong_hieu LIKE ?"); filters.push(`%${thuongHieu}%`); }
      if (ton === "het") conditions.push("s.ton_kho=0");
      if (ton === "thap") conditions.push("s.ton_kho>0 AND s.ton_kho<=s.ton_toi_thieu");
      if (ton === "con") conditions.push("s.ton_kho>s.ton_toi_thieu");
      if (trangThaiHang === "co_san") conditions.push("s.ton_kho>0");
      if (trangThaiHang === "dang_ve") {
        conditions.push(`EXISTS(SELECT 1 FROM hang_dang_ve h
          WHERE h.san_pham_id=s.id AND h.trang_thai IN ('dang_ve','da_nhan_mot_phan'))`);
      }
      if (trangThaiHang === "het_hang") {
        conditions.push(`s.ton_kho=0 AND NOT EXISTS(SELECT 1 FROM hang_dang_ve h
          WHERE h.san_pham_id=s.id AND h.trang_thai IN ('dang_ve','da_nhan_mot_phan'))`);
      }
      if (trangThaiHang && !["co_san","dang_ve","het_hang"].includes(trangThaiHang)) {
        return loi("Trạng thái hàng hóa không hợp lệ.", 400);
      }
      if (giaTu !== null) { conditions.push("s.gia_ban>=?"); filters.push(laySo(giaTu)); }
      if (giaDen !== null) { conditions.push("s.gia_ban<=?"); filters.push(laySo(giaDen)); }
      const where = conditions.join(" AND ");
      const sapXep = {
        moi:"s.id DESC",
        ten:"s.ten COLLATE NOCASE ASC",
        ton:"s.ton_kho ASC",
        gia_tang:"s.gia_ban ASC",
        gia_giam:"s.gia_ban DESC",
        ngay_nhap:"COALESCE((SELECT MAX(p.ngay) FROM chi_tiet_phieu_nhap c JOIN phieu_nhap p ON p.id=c.phieu_nhap_id WHERE c.san_pham_id=s.id),s.ngay_tao) DESC"
      }[url.searchParams.get("sap_xep")] || "s.id DESC";
      const rows = await env.DB.prepare(`SELECT s.*,d.ten AS danh_muc,
        (SELECT h.object_key FROM hinh_anh h WHERE h.san_pham_id=s.id ORDER BY h.id LIMIT 1) AS anh_dai_dien,
        COALESCE((SELECT SUM(h.so_luong_du_kien-h.so_luong_da_nhan)
          FROM hang_dang_ve h WHERE h.san_pham_id=s.id
          AND h.trang_thai IN ('dang_ve','da_nhan_mot_phan')),0) AS so_luong_dang_ve
        FROM san_pham s LEFT JOIN danh_muc d ON d.id=s.danh_muc_id WHERE ${where} ORDER BY ${sapXep} LIMIT ? OFFSET ?`)
        .bind(...filters,size,(page-1)*size).all();
      const countRow = await env.DB.prepare(`SELECT COUNT(*) tong FROM san_pham s WHERE ${where}`).bind(...filters).first();
      return json(paged(url, rows.results || [], countRow?.tong || 0), 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      if (!String(b.ten || "").trim() || !TINH_TRANG_SAN_PHAM.has(b.tinh_trang)) return loi("Tên hoặc tình trạng sản phẩm không hợp lệ.", 400);
      if (!["dang_ban","ngung_ban"].includes(b.trang_thai || "dang_ban")) return loi("Trạng thái sản phẩm không hợp lệ.", 400);
      try {
        const results = await env.DB.batch([
          env.DB.prepare(`UPDATE bo_dem_ma SET gia_tri=MAX(gia_tri,
            (SELECT ${MAX_MA_SAN_PHAM_SQL} FROM san_pham))+1 WHERE khoa='san_pham'`),
          env.DB.prepare(
            `INSERT INTO san_pham(ma,ten,danh_muc_id,thuong_hieu,tinh_trang,ton_kho,ton_toi_thieu,gia_nhap,gia_ban,bao_hanh_thang,ngoai_hinh,ghi_chu,trang_thai)
             SELECT 'SP'||printf('%05d',gia_tri),?,?,?,?,0,?,0,?,?,?,?,'dang_ban'
             FROM bo_dem_ma WHERE khoa='san_pham'`
          ).bind(b.ten.trim(), b.danh_muc_id || null, b.thuong_hieu || null, b.tinh_trang, laySo(b.ton_toi_thieu),
            laySo(b.gia_ban), laySo(b.bao_hanh_thang), b.ngoai_hinh || null, b.ghi_chu || null)
        ]);
        const id = results[1]?.meta?.last_row_id;
        const created = id ? await env.DB.prepare("SELECT id,ma FROM san_pham WHERE id=?").bind(id).first() : null;
        if (!created) throw new Error("Không truy xuất được sản phẩm vừa tạo.");
        return json({ da_tao: true, id: created.id, ma: created.ma }, 201);
      } catch (error) {
        if (thongBaoHetMaSanPham(error)) return loiHetMaSanPham();
        if (String(error.message).includes("UNIQUE constraint failed")) return loi("Mã sản phẩm đã tồn tại.", 409);
        throw error;
      }
    }
  }

  if (path.startsWith("/api/san-pham/")) {
    const parts = path.split("/").filter(Boolean);
    const id = Number(parts[2]);
    if (parts.length === 3 && method === "GET") {
      const row = await env.DB.prepare(
        "SELECT s.*,d.ten AS danh_muc FROM san_pham s LEFT JOIN danh_muc d ON d.id=s.danh_muc_id WHERE s.id=?"
      ).bind(id).first();
      if (!row) return loi("Không tìm thấy sản phẩm.", 404);
      const anh = await env.DB.prepare("SELECT * FROM hinh_anh WHERE san_pham_id=? ORDER BY id").bind(id).all();
      const caThe = await env.DB.prepare(
        `SELECT l.id,l.san_pham_id,l.ma_ca_the,l.so_seri,l.ngoai_hinh,l.gia_von,l.trang_thai,l.bao_hanh_thang,l.san_pham_tinh_trang_snapshot,
          p.ngay AS ngay_nhap,p.nguon_nhap,p.nguoi_ban,p.dien_thoai,p.thanh_toan,
          c.don_gia AS gia_nhap_thuc_te
         FROM linh_kien l
         LEFT JOIN chi_tiet_phieu_nhap c ON c.linh_kien_id=l.id
         LEFT JOIN phieu_nhap p ON p.id=c.phieu_nhap_id
         WHERE l.san_pham_id=? ORDER BY l.id DESC`
      ).bind(id).all();
      const lichSu = await env.DB.prepare(
        `SELECT *,CASE WHEN loai='ban' THEN ton_sau+so_luong ELSE ton_sau-so_luong END AS ton_truoc
         FROM lich_su_ton WHERE san_pham_id=? ORDER BY id DESC LIMIT 30`
      ).bind(id).all();
      const hangDangVe = await env.DB.prepare(
        `SELECT *, (so_luong_du_kien-so_luong_da_nhan) AS so_luong_dang_ve
         FROM hang_dang_ve WHERE san_pham_id=? ORDER BY id DESC`
      ).bind(id).all();
      const lichSuNhap = await env.DB.prepare(
        `        SELECT p.id AS phieu_nhap_id,p.ma,p.ngay,p.loai_tong_hop AS loai,
        CASE WHEN c.san_pham_tinh_trang_snapshot IS NOT NULL THEN c.san_pham_tinh_trang_snapshot
          WHEN p.loai_tong_hop IN ('moi','con_bhh','cu') THEN p.loai_tong_hop END AS tinh_trang,
        p.nguon_nhap,p.nguoi_ban,p.dien_thoai,p.thanh_toan,
        c.bao_hanh_thang,GROUP_CONCAT(DISTINCT l.so_seri) AS so_seri,
        SUM(c.so_luong) AS so_luong,SUM(c.thanh_tien) AS tong_tien,
          ROUND(SUM(c.thanh_tien)*1.0/SUM(c.so_luong)) AS don_gia
         FROM chi_tiet_phieu_nhap c JOIN phieu_nhap p ON p.id=c.phieu_nhap_id
         LEFT JOIN linh_kien l ON l.id=c.linh_kien_id
         WHERE c.san_pham_id=? GROUP BY p.id,c.bao_hanh_thang,c.san_pham_tinh_trang_snapshot ORDER BY p.id DESC LIMIT 100`
      ).bind(id).all();
      const tonCacLo = await env.DB.prepare(
        `SELECT l.*,p.ma AS ma_phieu_nhap,p.nguon_nhap,p.nguoi_ban,p.dien_thoai,p.thanh_toan,
        c.don_gia AS don_gia_nhap,c.thanh_tien AS thanh_tien_nhap
         FROM ton_kho_lo l
         LEFT JOIN phieu_nhap p ON p.id=l.phieu_nhap_id
         LEFT JOIN chi_tiet_phieu_nhap c ON c.id=l.chi_tiet_phieu_nhap_id
         WHERE l.san_pham_id=? AND l.so_luong_con_lai>0
         ORDER BY l.ngay_nhap,l.id`
      ).bind(id).all();
      const lichSuBan = await env.DB.prepare(
        `SELECT d.id AS don_hang_id,d.ma,d.ngay,COALESCE(NULLIF(d.ten_khach,''),k.ho_ten) AS ten_khach,
          c.san_pham_tinh_trang_snapshot AS tinh_trang,
          c.so_luong,c.gia_ban_luc_ban,c.giam_gia,c.thanh_tien
         FROM chi_tiet_don_hang c JOIN don_hang d ON d.id=c.don_hang_id
         LEFT JOIN khach_hang k ON k.id=d.khach_hang_id
         WHERE c.san_pham_id=? ORDER BY d.id DESC LIMIT 100`
      ).bind(id).all();
      const lichSuSuaSoSeri = auth.vai_tro === "quan_tri"
        ? await env.DB.prepare(
          `SELECT h.id,h.linh_kien_id,l.ma_ca_the,h.so_seri_cu,h.so_seri_moi,h.ngay_tao,t.ho_ten AS nguoi_sua
           FROM lich_su_sua_so_seri h
           JOIN linh_kien l ON l.id=h.linh_kien_id
           LEFT JOIN tai_khoan t ON t.id=h.tai_khoan_id
           WHERE l.san_pham_id=? ORDER BY h.id DESC LIMIT 100`
        ).bind(id).all()
        : { results: [] };
      const serialsReady = (caThe.results || []).filter(item => item.trang_thai === "san_sang").length;
      return json({
        ...row,
        hinh_anh: anh.results || [],
        ca_the: caThe.results || [],
        ton_theo_lo: Math.max(0, row.ton_kho - serialsReady),
        ton_cac_lo: tonCacLo.results || [],
        lich_su: lichSu.results || [],
        hang_dang_ve: hangDangVe.results || [],
        lich_su_nhap: lichSuNhap.results || [],
        lich_su_ban: lichSuBan.results || [],
        lich_su_sua_so_seri: lichSuSuaSoSeri.results || []
      });
    }
    if (["PUT","PATCH"].includes(method) && parts.length === 3) {
      const b = await request.json();
      if (method === "PATCH" && b.trang_thai) {
        if (!["dang_ban","ngung_ban"].includes(b.trang_thai)) return loi("Trạng thái sản phẩm không hợp lệ.", 400);
        await env.DB.prepare("UPDATE san_pham SET trang_thai=?,ngay_cap_nhat=datetime('now') WHERE id=?").bind(b.trang_thai,id).run();
        return json({ da_cap_nhat: true });
      }
      if (!String(b.ten || "").trim() || !TINH_TRANG_SAN_PHAM.has(b.tinh_trang)) return loi("Dữ liệu sản phẩm không hợp lệ.", 400);
      const giaBan = Number(b.gia_ban), baoHanh = Number(b.bao_hanh_thang);
      if (!Number.isSafeInteger(giaBan) || giaBan < 0 || !Number.isSafeInteger(baoHanh) || baoHanh < 0 || baoHanh > 1200) {
        return loi("Giá bán hoặc thời hạn bảo hành không hợp lệ.", 400);
      }
      if (b.trang_thai && !["dang_ban","ngung_ban"].includes(b.trang_thai)) return loi("Trạng thái sản phẩm không hợp lệ.", 400);
      const ten = String(b.ten).trim();
      if (ten.length > 200) return loi("Tên sản phẩm không được vượt quá 200 ký tự.", 400);
      for (const [field,maxLength] of [["thuong_hieu",120],["ngoai_hinh",2000],["ghi_chu",2000]]) {
        if (b[field] != null && (typeof b[field] !== "string" || b[field].length > maxLength)) {
          return loi("Thông tin sản phẩm vượt quá giới hạn cho phép.", 400);
        }
      }
      if (b.danh_muc_id != null && b.danh_muc_id !== "") {
        const category = await env.DB.prepare("SELECT id FROM danh_muc WHERE id=?").bind(Number(b.danh_muc_id)).first();
        if (!category) return loi("Danh mục sản phẩm không tồn tại.", 400);
      }
      const existing = await env.DB.prepare(
        `SELECT s.id,s.trang_thai,s.ton_kho,s.gia_nhap,s.bao_hanh_thang,s.tinh_trang,s.ngoai_hinh,
          (SELECT COUNT(*) FROM linh_kien l WHERE l.san_pham_id=s.id) AS tong_ca_the,
          (SELECT COUNT(*) FROM linh_kien l WHERE l.san_pham_id=s.id AND l.trang_thai='san_sang') AS so_ca_the,
          (SELECT COALESCE(SUM(t.so_luong_con_lai),0) FROM ton_kho_lo t WHERE t.san_pham_id=s.id) AS ton_lo
         FROM san_pham s WHERE s.id=?`
      ).bind(id).first();
      if (!existing) return loi("Không tìm thấy sản phẩm.", 404);
      let stockAdjustment = null;
      const stockCurrent = Number(existing.ton_kho) || 0;
      const serialCount = Number(existing.so_ca_the) || 0;
      const serialManaged = Number(existing.tong_ca_the) > 0;
      if (b.ton_kho != null) {
        const stockRaw = String(b.ton_kho).trim();
        const stockTarget = Number(stockRaw);
        if (!stockRaw || typeof b.ton_kho === "boolean" || !Number.isSafeInteger(stockTarget) || stockTarget < 0) {
          return loi("Số lượng tồn kho không hợp lệ.", 400);
        }
        if (serialManaged && stockTarget !== serialCount) {
          return loi("Sản phẩm quản lý theo sê-ri: tồn kho phải khớp số lượng cá thể thực tế.", 400);
        }
        if (stockTarget !== stockCurrent) {
          const lotTotal = Number(existing.ton_lo) || 0;
          if (!serialManaged && lotTotal !== stockCurrent) {
            return loi("Dữ liệu tồn kho lô không đồng nhất; hãy tải lại sản phẩm rồi thử lại.", 409);
          }
          stockAdjustment = {
            target: stockTarget,
            delta: stockTarget - stockCurrent,
            serialManaged
          };
        }
      }
      if (serialManaged && b.ton_kho == null && stockCurrent !== serialCount) {
        stockAdjustment = {
          target: serialCount,
          delta: serialCount - stockCurrent,
          serialManaged: true
        };
      }
      if (stockAdjustment && !stockAdjustment.serialManaged && stockAdjustment.delta < 0) {
        const lotRows = await env.DB.prepare(
          `SELECT id,so_luong_con_lai FROM ton_kho_lo
           WHERE san_pham_id=? AND so_luong_con_lai>0 ORDER BY ngay_nhap,id`
        ).bind(id).all();
        let remaining = -stockAdjustment.delta;
        const lotUpdates = [];
        for (const lot of lotRows.results || []) {
          const available = Number(lot.so_luong_con_lai) || 0;
          const reduced = Math.min(available, remaining);
          if (reduced > 0) {
            lotUpdates.push({ id: lot.id, before: available, after: available - reduced });
            remaining -= reduced;
          }
          if (remaining === 0) break;
        }
        if (remaining !== 0) return loi("Không đủ tồn kho lô để giảm số lượng.", 409);
        stockAdjustment.lotUpdates = lotUpdates;
      }
      const newImageIds = b.hinh_anh_them === undefined ? [] : b.hinh_anh_them;
      const removedImageIds = b.hinh_anh_go === undefined ? [] : b.hinh_anh_go;
      if (!Array.isArray(newImageIds) || !Array.isArray(removedImageIds) ||
          newImageIds.length > MAX_PRODUCT_IMAGES || removedImageIds.length > MAX_PRODUCT_IMAGES ||
          [...newImageIds, ...removedImageIds].some(imageId => !Number.isSafeInteger(imageId) || imageId < 1) ||
          new Set(newImageIds).size !== newImageIds.length || new Set(removedImageIds).size !== removedImageIds.length) {
        return loi("Danh sách ảnh sản phẩm không hợp lệ.", 400);
      }
      const currentImages = await env.DB.prepare(
        "SELECT id,object_key FROM hinh_anh WHERE san_pham_id=? ORDER BY id"
      ).bind(id).all();
      const currentImageRows = currentImages.results || [];
      const currentImageById = new Map(currentImageRows.map(image => [Number(image.id), image]));
      if (removedImageIds.some(imageId => !currentImageById.has(imageId))) {
        return loi("Ảnh cần gỡ không thuộc sản phẩm này.", 409);
      }
      const newImages = newImageIds.length
        ? await env.DB.prepare(
          `SELECT id,object_key,loai,noi_luu,kich_thuoc,san_pham_id,bao_hanh_id
           FROM hinh_anh WHERE id IN (${newImageIds.map(() => "?").join(",")})`
        ).bind(...newImageIds).all()
        : { results: [] };
      const newImageRows = newImages.results || [];
      if (newImageRows.length !== newImageIds.length || newImageRows.some(image =>
        image.san_pham_id != null || image.bao_hanh_id != null || image.loai !== "san-pham" ||
        image.noi_luu !== "r2" || !String(image.object_key || "").startsWith("san-pham/") ||
        !String(image.object_key || "").endsWith(".webp") || Number(image.kich_thuoc) < 1 ||
        Number(image.kich_thuoc) > MAX_PRODUCT_IMAGE_BYTES)) {
        return loi("Chỉ có thể gắn ảnh WebP tạm hợp lệ vào sản phẩm.", 409);
      }
      for (const image of newImageRows) {
        const object = await env.IMAGES.head(image.object_key);
        if (!object || object.httpMetadata?.contentType !== "image/webp" ||
            Number(object.size) !== Number(image.kich_thuoc) || Number(object.size) > MAX_PRODUCT_IMAGE_BYTES) {
          return loi("Ảnh WebP tạm không còn hợp lệ trong R2.", 409);
        }
      }
      const finalImageCount = currentImageRows.length - removedImageIds.length + newImageIds.length;
      if (finalImageCount > MAX_PRODUCT_IMAGES) return loi("Sản phẩm không được có quá 5 ảnh.", 400);
      const updateProductSql = stockAdjustment
        ? `UPDATE san_pham SET ten=?,danh_muc_id=?,thuong_hieu=?,tinh_trang=?,gia_ban=?,
           bao_hanh_thang=?,ngoai_hinh=COALESCE(?,ngoai_hinh),ghi_chu=?,trang_thai=?,ngay_cap_nhat=datetime('now')
           WHERE id=? AND ton_kho=?`
        : `UPDATE san_pham SET ten=?,danh_muc_id=?,thuong_hieu=?,tinh_trang=?,gia_ban=?,
           bao_hanh_thang=?,ngoai_hinh=COALESCE(?,ngoai_hinh),ghi_chu=?,trang_thai=?,ngay_cap_nhat=datetime('now')
           WHERE id=?`;
      const updateProductValues = [
        ten, b.danh_muc_id || null, b.thuong_hieu || null, b.tinh_trang, giaBan, baoHanh,
        b.ngoai_hinh ?? null, b.ghi_chu || null, b.trang_thai || existing.trang_thai, id
      ];
      if (stockAdjustment) updateProductValues.push(stockAdjustment.target);
      const updateProduct = env.DB.prepare(updateProductSql).bind(...updateProductValues);
      const statements = [];
      let stockUpdateIndex = -1;
      if (stockAdjustment) {
        stockUpdateIndex = statements.length;
        statements.push(env.DB.prepare(
          "UPDATE san_pham SET ton_kho=?,ngay_cap_nhat=datetime('now') WHERE id=? AND ton_kho=?"
        ).bind(stockAdjustment.target, id, Number(existing.ton_kho) || 0));
      }
      const updateProductIndex = statements.length;
      statements.push(updateProduct);
      let historyIndex = -1;
      const lotAdjustmentIndexes = [];
      if (stockAdjustment) {
        historyIndex = statements.length;
        statements.push(env.DB.prepare(
          `INSERT INTO lich_su_ton(san_pham_id,loai,so_luong,ton_sau,ma_chung_tu,ghi_chu,san_pham_tinh_trang_snapshot)
           SELECT ?, 'dieu_chinh', ?, ?, NULL, 'Điều chỉnh tồn kho thủ công', ?
           WHERE changes()=1`
        ).bind(id, stockAdjustment.delta, stockAdjustment.target, existing.tinh_trang));
        if (!stockAdjustment.serialManaged && stockAdjustment.delta > 0) {
          lotAdjustmentIndexes.push(statements.length);
          statements.push(env.DB.prepare(
            `INSERT INTO ton_kho_lo(san_pham_id,so_luong_nhap,so_luong_con_lai,gia_von,bao_hanh_thang,tinh_trang,ngay_nhap,san_pham_tinh_trang_snapshot)
             SELECT ?,?,?,?,?,?,datetime('now'),?
             WHERE EXISTS(SELECT 1 FROM san_pham WHERE id=? AND ton_kho=?)`
          ).bind(id, stockAdjustment.delta, stockAdjustment.delta, Number(existing.gia_nhap) || 0,
            Number(existing.bao_hanh_thang) || 0, existing.tinh_trang, existing.tinh_trang,
            id, stockAdjustment.target));
        } else if (!stockAdjustment.serialManaged) {
          for (const lot of stockAdjustment.lotUpdates || []) {
            lotAdjustmentIndexes.push(statements.length);
            statements.push(env.DB.prepare(
              `UPDATE ton_kho_lo SET so_luong_con_lai=?
               WHERE id=? AND san_pham_id=? AND so_luong_con_lai=? AND
                 EXISTS(SELECT 1 FROM san_pham WHERE id=? AND ton_kho=?)`
            ).bind(lot.after, lot.id, id, lot.before, id, stockAdjustment.target));
          }
        }
      }
      if (!newImageIds.length && !removedImageIds.length) {
        if (!stockAdjustment) {
          await updateProduct.run();
        } else {
          const results = await env.DB.batch(statements);
          if (Number(results[stockUpdateIndex]?.meta?.changes) !== 1 ||
              Number(results[updateProductIndex]?.meta?.changes) !== 1 ||
              Number(results[historyIndex]?.meta?.changes) !== 1 ||
              lotAdjustmentIndexes.some(index => Number(results[index]?.meta?.changes) !== 1)) {
            return loi("Tồn kho đã thay đổi đồng thời; hãy tải lại sản phẩm rồi thử lại.", 409);
          }
        }
        return json({ da_cap_nhat: true });
      }
      let attachIndex = -1;
      if (newImageIds.length) {
        attachIndex = statements.length;
        const ids = newImageIds.map(() => "?").join(",");
        statements.push(env.DB.prepare(
          `UPDATE hinh_anh SET san_pham_id=?
           WHERE id IN (${ids}) AND san_pham_id IS NULL AND bao_hanh_id IS NULL AND loai='san-pham'
             AND (SELECT COUNT(*) FROM hinh_anh WHERE id IN (${ids})
               AND san_pham_id IS NULL AND bao_hanh_id IS NULL AND loai='san-pham')=?
             AND (SELECT COUNT(*) FROM hinh_anh WHERE san_pham_id=?)-?+?<=?`
        ).bind(id, ...newImageIds, ...newImageIds, newImageIds.length, id,
          removedImageIds.length, newImageIds.length, MAX_PRODUCT_IMAGES));
      }
      let removeIndex = -1;
      if (removedImageIds.length) {
        removeIndex = statements.length;
        const ids = removedImageIds.map(() => "?").join(",");
        const addedCondition = newImageIds.length
          ? `(SELECT COUNT(*) FROM hinh_anh WHERE id IN (${newImageIds.map(() => "?").join(",")}) AND san_pham_id=?)=?`
          : "?=0";
        const addedConditionValues = newImageIds.length
          ? [...newImageIds, id, newImageIds.length]
          : [0];
        statements.push(env.DB.prepare(
          `DELETE FROM hinh_anh WHERE id IN (${ids}) AND san_pham_id=? AND ${addedCondition}`
        ).bind(...removedImageIds, id, ...addedConditionValues));
      }
      const results = await env.DB.batch(statements);
      if (stockAdjustment && (
        Number(results[stockUpdateIndex]?.meta?.changes) !== 1 ||
        Number(results[updateProductIndex]?.meta?.changes) !== 1 ||
        Number(results[historyIndex]?.meta?.changes) !== 1 ||
        lotAdjustmentIndexes.some(index => Number(results[index]?.meta?.changes) !== 1))) {
        return loi("Tồn kho đã thay đổi đồng thời; hãy tải lại sản phẩm rồi thử lại.", 409);
      }
      if ((attachIndex >= 0 && Number(results[attachIndex]?.meta?.changes) !== newImageIds.length) ||
          (removeIndex >= 0 && Number(results[removeIndex]?.meta?.changes) !== removedImageIds.length)) {
        return loi("Ảnh sản phẩm đã thay đổi đồng thời; hãy tải lại sản phẩm rồi thử lại.", 409);
      }
      const warnings = [];
      const removedObjectKeys = new Set(removedImageIds.map(imageId => currentImageById.get(imageId).object_key));
      for (const objectKey of removedObjectKeys) {
        const stillReferenced = await env.DB.prepare("SELECT id FROM hinh_anh WHERE object_key=? LIMIT 1").bind(objectKey).first();
        if (stillReferenced) continue;
        try {
          await env.IMAGES.delete(objectKey);
        } catch (error) {
          console.error("Không thể dọn ảnh R2 sau khi cập nhật sản phẩm.", error);
          warnings.push("Đã cập nhật sản phẩm nhưng chưa thể dọn một ảnh cũ khỏi R2.");
        }
      }
      return json({ da_cap_nhat: true, canh_bao: warnings[0] || null });
    }
    if (parts.length === 5 && parts[3] === "ca-the" && method === "PUT") {
      const b = await request.json();
      if (b.so_seri != null && (typeof b.so_seri !== "string" || b.so_seri.trim().length > 100)) {
        return loi("Sê-ri không hợp lệ.", 400);
      }
      const serial = String(b.so_seri || "").trim() || null;
      const unitId = Number(parts[4]);
      if (!Number.isSafeInteger(unitId) || unitId < 1) return loi("Mã cá thể không hợp lệ.", 400);
      const unit = await env.DB.prepare("SELECT id,so_seri,trang_thai FROM linh_kien WHERE id=? AND san_pham_id=?").bind(unitId,id).first();
      if (!unit) return loi("Không tìm thấy linh kiện của sản phẩm.", 404);
      const history = await env.DB.prepare(
        `SELECT
          EXISTS(SELECT 1 FROM chi_tiet_don_hang WHERE linh_kien_id=?) AS da_ban,
          EXISTS(SELECT 1 FROM bao_hanh WHERE linh_kien_id=?) AS co_bao_hanh`
      ).bind(unitId,unitId).first();
      const canHieuChinhLichSu = unit.trang_thai !== "san_sang" || Boolean(history?.da_ban || history?.co_bao_hanh);
      if (canHieuChinhLichSu && auth.vai_tro !== "quan_tri") {
        return loi("Chỉ quản trị viên được hiệu chỉnh sê-ri của cá thể đã bán hoặc có hồ sơ bảo hành.", 403);
      }
      if (serial === unit.so_seri) {
        return json({ da_cap_nhat: true, so_seri: serial, can_hieu_chinh_lich_su: canHieuChinhLichSu });
      }
      if (serial) {
        const duplicate = await env.DB.prepare("SELECT id FROM linh_kien WHERE so_seri=? AND id<>?").bind(serial,unitId).first();
        if (duplicate) return loi("Sê-ri đã được sử dụng cho linh kiện khác.", 409);
      }
      try {
        const results = await env.DB.batch([
          env.DB.prepare(
            "UPDATE linh_kien SET so_seri=? WHERE id=? AND san_pham_id=? AND so_seri IS ?"
          ).bind(serial,unitId,id,unit.so_seri),
          env.DB.prepare(
            `INSERT INTO lich_su_sua_so_seri(linh_kien_id,so_seri_cu,so_seri_moi,tai_khoan_id)
             SELECT id,?,?,? FROM linh_kien
             WHERE id=? AND san_pham_id=? AND so_seri IS ? AND changes()=1`
          ).bind(unit.so_seri,serial,auth.tai_khoan_id,unitId,id,serial)
        ]);
        if (Number(results[0]?.meta?.changes) !== 1 || Number(results[1]?.meta?.changes) !== 1) {
          return loi("Sê-ri đã được thay đổi đồng thời; hãy tải lại sản phẩm rồi thử lại.", 409);
        }
      } catch (error) {
        if (String(error.message).includes("UNIQUE constraint failed")) return loi("Sê-ri đã được sử dụng cho linh kiện khác.", 409);
        throw error;
      }
      return json({ da_cap_nhat: true, so_seri: serial, can_hieu_chinh_lich_su: canHieuChinhLichSu });
    }
    if (parts.length === 3 && method === "DELETE") {
      if (auth.vai_tro !== "quan_tri") return loi("Chỉ quản trị viên được xóa sản phẩm.", 403);
      const product = await env.DB.prepare(
        `SELECT s.id,s.ma,s.ten,s.tinh_trang,d.ten AS danh_muc
         FROM san_pham s LEFT JOIN danh_muc d ON d.id=s.danh_muc_id WHERE s.id=?`
      ).bind(id).first();
      if (!product) return loi("Không tìm thấy sản phẩm.", 404);
      const activeIncoming = await env.DB.prepare(
        `SELECT COUNT(*) AS tong FROM hang_dang_ve
         WHERE san_pham_id=? AND trang_thai IN ('dang_ve','da_nhan_mot_phan')`
      ).bind(id).first();
      if ((activeIncoming?.tong || 0) > 0) {
        return loi("Không thể xóa sản phẩm đang có đợt hàng đang về chưa xử lý.", 409);
      }
      const imageRows = await env.DB.prepare("SELECT object_key FROM hinh_anh WHERE san_pham_id=?").bind(id).all();
      const statements = [];
      for (const objectKey of new Set((imageRows.results || []).map(image => image.object_key))) {
        statements.push(env.DB.prepare(
          `INSERT OR IGNORE INTO anh_r2_can_don(object_key)
           SELECT ? WHERE NOT EXISTS(
             SELECT 1 FROM hinh_anh WHERE object_key=? AND (san_pham_id IS NULL OR san_pham_id<>?)
           )`
        ).bind(objectKey,objectKey,id));
      }
      statements.push(
        env.DB.prepare(
          `UPDATE chi_tiet_phieu_nhap
           SET san_pham_ma_snapshot=COALESCE(san_pham_ma_snapshot,?),
               san_pham_ten_snapshot=COALESCE(san_pham_ten_snapshot,?),
               san_pham_danh_muc_snapshot=COALESCE(san_pham_danh_muc_snapshot,?),
               san_pham_tinh_trang_snapshot=COALESCE(san_pham_tinh_trang_snapshot,?),
               san_pham_id=NULL WHERE san_pham_id=?`
        ).bind(product.ma,product.ten,product.danh_muc,product.tinh_trang,id),
        env.DB.prepare(
          `UPDATE chi_tiet_don_hang
           SET san_pham_ma_snapshot=COALESCE(san_pham_ma_snapshot,?),
               san_pham_ten_snapshot=COALESCE(san_pham_ten_snapshot,?),
               san_pham_danh_muc_snapshot=COALESCE(san_pham_danh_muc_snapshot,?),
               san_pham_tinh_trang_snapshot=COALESCE(san_pham_tinh_trang_snapshot,?),
               san_pham_id=NULL WHERE san_pham_id=?`
        ).bind(product.ma,product.ten,product.danh_muc,product.tinh_trang,id),
        env.DB.prepare(
          "UPDATE linh_kien SET trang_thai='khong_the_ban' WHERE san_pham_id=? AND trang_thai='san_sang'"
        ).bind(id),
        env.DB.prepare(
          `UPDATE linh_kien
           SET san_pham_ma_snapshot=COALESCE(san_pham_ma_snapshot,?),
               san_pham_ten_snapshot=COALESCE(san_pham_ten_snapshot,?),
               san_pham_danh_muc_snapshot=COALESCE(san_pham_danh_muc_snapshot,?),
               san_pham_tinh_trang_snapshot=COALESCE(san_pham_tinh_trang_snapshot,?),
               san_pham_id=NULL WHERE san_pham_id=?`
        ).bind(product.ma,product.ten,product.danh_muc,product.tinh_trang,id),
        env.DB.prepare(
          `UPDATE ton_kho_lo
           SET san_pham_ma_snapshot=COALESCE(san_pham_ma_snapshot,?),
               san_pham_ten_snapshot=COALESCE(san_pham_ten_snapshot,?),
               san_pham_danh_muc_snapshot=COALESCE(san_pham_danh_muc_snapshot,?),
               san_pham_tinh_trang_snapshot=COALESCE(san_pham_tinh_trang_snapshot,?),
               so_luong_con_lai=0,san_pham_id=NULL WHERE san_pham_id=?`
        ).bind(product.ma,product.ten,product.danh_muc,product.tinh_trang,id),
        env.DB.prepare(
          `UPDATE lich_su_ton
           SET san_pham_ma_snapshot=COALESCE(san_pham_ma_snapshot,?),
               san_pham_ten_snapshot=COALESCE(san_pham_ten_snapshot,?),
               san_pham_danh_muc_snapshot=COALESCE(san_pham_danh_muc_snapshot,?),
               san_pham_tinh_trang_snapshot=COALESCE(san_pham_tinh_trang_snapshot,?),
               san_pham_id=NULL WHERE san_pham_id=?`
        ).bind(product.ma,product.ten,product.danh_muc,product.tinh_trang,id),
        env.DB.prepare(
          `UPDATE bao_hanh
           SET san_pham_ma_snapshot=COALESCE(san_pham_ma_snapshot,?),
               san_pham_ten_snapshot=COALESCE(san_pham_ten_snapshot,?),
               san_pham_danh_muc_snapshot=COALESCE(san_pham_danh_muc_snapshot,?),
               san_pham_tinh_trang_snapshot=COALESCE(san_pham_tinh_trang_snapshot,?),
               san_pham_id=NULL WHERE san_pham_id=?`
        ).bind(product.ma,product.ten,product.danh_muc,product.tinh_trang,id),
        env.DB.prepare("UPDATE chi_tiet_bao_gia SET san_pham_id=NULL WHERE san_pham_id=?").bind(id),
        env.DB.prepare("DELETE FROM hinh_anh WHERE san_pham_id=?").bind(id),
        env.DB.prepare("DELETE FROM san_pham WHERE id=?").bind(id)
      );
      const deleted = await env.DB.batch(statements);
      if (!deleted[deleted.length - 1]?.meta?.changes) return loi("Sản phẩm đã bị xóa hoặc thay đổi đồng thời.", 409);
      const cleanup = await donAnhR2(env.DB, env.IMAGES);
      return json({
        da_xoa: true,
        da_xoa_vinh_vien: true,
        anh_r2_con_lai: cleanup.con_lai,
        canh_bao: cleanup.con_lai ? "Đã xóa sản phẩm; một số ảnh đang chờ dọn khỏi R2." : null
      }, 200, headers);
    }
  }

  if (path === "/api/khach-hang/thong-ke" && method === "GET") {
    const today = ngayVietNam();
    const [year, month] = today.split("-").map(Number);
    const monthStart = `${year}-${String(month).padStart(2,"0")}-01`;
    const nextMonth = new Date(Date.UTC(year,month,1)).toISOString().slice(0,10);
    const stats = await env.DB.prepare(`SELECT COUNT(*) AS tong,
      SUM(CASE WHEN (SELECT COUNT(*) FROM don_hang d
        WHERE d.khach_hang_id=k.id AND d.trang_thai IN ('hoan_thanh','hoan_tien_mot_phan'))>=2 THEN 1 ELSE 0 END) AS khach_mua_lai,
      SUM(CASE WHEN date(k.ngay_tao,'+7 hours')>=? AND date(k.ngay_tao,'+7 hours')<? THEN 1 ELSE 0 END) AS khach_moi_thang
      FROM khach_hang k`).bind(monthStart,nextMonth).first();
    return json({
      tong:stats?.tong||0,
      khach_mua_lai:stats?.khach_mua_lai||0,
      khach_moi_thang:stats?.khach_moi_thang||0
    },200,headers);
  }

  if (path === "/api/khach-hang") {
    if (method === "GET") {
      const q = url.searchParams.get("q") || "";
      const phoneQuery = chuanHoaDienThoai(q) || q.replace(/\D/g, "");
      const page = Math.max(1, laySo(url.searchParams.get("trang"), 1));
      const size = Math.min(100, Math.max(1, laySo(url.searchParams.get("kich_thuoc"), 20)));
      const phoneCondition = phoneQuery ? " OR k.dien_thoai_chuan LIKE ?" : "";
      const recentOnly = url.searchParams.get("bao_gom_chua_mua") === "1" ? "" : ` AND EXISTS(
        SELECT 1 FROM don_hang d WHERE d.khach_hang_id=k.id AND d.trang_thai IN ('hoan_thanh','hoan_tien_mot_phan')
      )`;
      const conditions = `(
        k.ho_ten LIKE ? OR k.dien_thoai LIKE ? OR k.dien_thoai_chuan LIKE ? OR k.ma LIKE ?${phoneCondition}
      )${recentOnly}`;
      const values = [`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`];
      if (phoneQuery) values.push(`%${phoneQuery}%`);
      const rows = await env.DB.prepare(
        `SELECT k.*,
          (SELECT COUNT(*) FROM don_hang d WHERE d.khach_hang_id=k.id AND d.trang_thai IN ('hoan_thanh','hoan_tien_mot_phan')) AS tong_don,
          (SELECT COALESCE(SUM(d.tong_thanh_toan),0) FROM don_hang d WHERE d.khach_hang_id=k.id AND d.trang_thai IN ('hoan_thanh','hoan_tien_mot_phan')) AS tong_chi_tieu,
          (SELECT MAX(d.ngay) FROM don_hang d WHERE d.khach_hang_id=k.id AND d.trang_thai IN ('hoan_thanh','hoan_tien_mot_phan')) AS ngay_mua_gan_nhat
         FROM khach_hang k WHERE ${conditions}
         ORDER BY ngay_mua_gan_nhat DESC,k.id ASC LIMIT ? OFFSET ?`
      ).bind(...values, size, (page - 1) * size).all();
      const total = await countDB(env.DB, `SELECT COUNT(*) tong FROM khach_hang k WHERE ${conditions}`, values);
      return json(paged(url, rows.results || [], total), 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      const phone = chuanHoaDienThoai(b.dien_thoai);
      if (!String(b.ho_ten || "").trim() || !phone) return loi("Thiếu họ tên hoặc số điện thoại Việt Nam hợp lệ.", 400);
      const ma = b.ma || taoMa("KH");
      try {
        const ten = String(b.ho_ten).trim();
        await env.DB.prepare("INSERT INTO khach_hang(ma,ho_ten,ho_ten_tim_kiem,dien_thoai,dien_thoai_chuan,dia_chi,zalo,ghi_chu) VALUES(?,?,?,?,?,?,?,?)")
          .bind(ma, ten, chuanHoaTenTimKiem(ten), String(b.dien_thoai).trim(), phone, b.dia_chi || null, b.zalo || null, b.ghi_chu || null).run();
        return json({ da_tao: true, ma }, 201);
      } catch (error) {
        if (String(error.message).includes("UNIQUE constraint failed")) return loi("Số điện thoại hoặc mã khách hàng đã tồn tại.", 409);
        throw error;
      }
    }
  }

  if (path.startsWith("/api/khach-hang/") && ["GET","PUT","PATCH"].includes(method)) {
    const id = Number(path.split("/").pop());
    if (method === "GET") {
      const row = await env.DB.prepare("SELECT * FROM khach_hang WHERE id=?").bind(id).first();
      if (!row) return loi("Không tìm thấy khách hàng.", 404);
      const don = await env.DB.prepare("SELECT * FROM don_hang WHERE khach_hang_id=? ORDER BY id DESC").bind(id).all();
      const baoGia = await env.DB.prepare("SELECT * FROM bao_gia WHERE khach_hang_id=? AND trang_thai!='da_xoa' ORDER BY id DESC").bind(id).all();
      const baoHanh = await env.DB.prepare(
        `SELECT b.*,COALESCE(s.ten,b.san_pham_ten_snapshot,'Sản phẩm đã xóa') AS ten_san_pham
         FROM bao_hanh b LEFT JOIN san_pham s ON s.id=b.san_pham_id
         WHERE b.khach_hang_id=? ORDER BY b.id DESC`
      ).bind(id).all();
      return json({ ...row, don_hang: don.results || [], bao_gia: baoGia.results || [], bao_hanh: baoHanh.results || [] });
    }
    const b = await request.json();
    const phone = chuanHoaDienThoai(b.dien_thoai);
    if (!String(b.ho_ten || "").trim() || !phone) return loi("Tên hoặc số điện thoại Việt Nam không hợp lệ.", 400);
    const ten = String(b.ho_ten).trim();
    await env.DB.prepare("UPDATE khach_hang SET ho_ten=?,ho_ten_tim_kiem=?,dien_thoai=?,dien_thoai_chuan=?,dia_chi=?,zalo=?,ghi_chu=?,ngay_cap_nhat=datetime('now') WHERE id=?")
      .bind(ten, chuanHoaTenTimKiem(ten), String(b.dien_thoai).trim(), phone, b.dia_chi || null, b.zalo || null, b.ghi_chu || null, id).run();
    return json({ da_cap_nhat: true });
  }

  if (path === "/api/nhap-hang") {
    if (method === "GET") {
      const q = url.searchParams.get("q") || "";
      const from = url.searchParams.get("tu_ngay");
      const to = url.searchParams.get("den_ngay");
      const page = Math.max(1, laySo(url.searchParams.get("trang"), 1));
      const size = Math.min(100, Math.max(1, laySo(url.searchParams.get("kich_thuoc"), 20)));
      if ((from && !laNgayISO(from)) || (to && !laNgayISO(to)) || (from && to && from > to)) {
        return loi("Khoảng ngày lịch sử nhập hàng không hợp lệ.", 400);
      }
      const conditions = [
        `(p.ma LIKE ? OR p.nguon_nhap LIKE ? OR p.nguoi_ban LIKE ? OR p.dien_thoai LIKE ? OR EXISTS(
          SELECT 1 FROM chi_tiet_phieu_nhap c LEFT JOIN san_pham s ON s.id=c.san_pham_id
          LEFT JOIN linh_kien l ON l.id=c.linh_kien_id
          WHERE c.phieu_nhap_id=p.id AND (COALESCE(s.ma,c.san_pham_ma_snapshot) LIKE ?
            OR COALESCE(s.ten,c.san_pham_ten_snapshot) LIKE ? OR l.so_seri LIKE ?)
        ))`
      ];
      const values = Array(7).fill(`%${q}%`);
      if (from) { conditions.push("p.ngay>=?"); values.push(from); }
      if (to) { conditions.push("p.ngay<=?"); values.push(to); }
      const where = conditions.join(" AND ");
      const [rows, total] = await Promise.all([
        env.DB.prepare(
          `SELECT p.*,
            GROUP_CONCAT(DISTINCT COALESCE(s.ten,c.san_pham_ten_snapshot,'Sản phẩm đã xóa') || ' · ' || c.so_luong || ' × ' || c.don_gia || ' đ') AS hang_hoa,
            COALESCE(SUM(c.so_luong),0) AS so_luong
           FROM phieu_nhap p
           LEFT JOIN chi_tiet_phieu_nhap c ON c.phieu_nhap_id=p.id
           LEFT JOIN san_pham s ON s.id=c.san_pham_id
           WHERE ${where}
           GROUP BY p.id ORDER BY p.id DESC LIMIT ? OFFSET ?`
        ).bind(...values, size, (page - 1) * size).all(),
        countDB(env.DB, `SELECT COUNT(*) tong FROM phieu_nhap p WHERE ${where}`, values)
      ]);
      return json(paged(url, rows.results || [], total), 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      if (!b || typeof b !== "object" || Array.isArray(b)) return loi("Dữ liệu phiếu nhập không hợp lệ.", 400);
      const items = Array.isArray(b.san_pham) ? b.san_pham : [];
      if (!items.length) return loi("Phiếu nhập phải có ít nhất một linh kiện.", 400);
      const khoa = request.headers.get("Idempotency-Key") || b.khoa_yeu_cau || null;
      if (khoa && (khoa.length > 128 || !/^[a-zA-Z0-9._:-]+$/.test(khoa))) return loi("Mã chống gửi trùng không hợp lệ.", 400);
      if (khoa) {
        const daCo = await env.DB.prepare("SELECT ma FROM phieu_nhap WHERE khoa_yeu_cau=?").bind(khoa).first();
        if (daCo) return json({ da_tao: true, da_ton_tai: true, ma: daCo.ma });
      }
      const ma = b.ma || taoMa("PN");
      if (await env.DB.prepare("SELECT id FROM phieu_nhap WHERE ma=?").bind(ma).first()) return loi("Phiếu nhập trùng yêu cầu.", 409);
      const ngayNhap = b.ngay || ngayVietNam();
      const chiPhi = Number(b.chi_phi_phat_sinh || 0);
      if (!laNgayISO(ngayNhap) || !Number.isSafeInteger(chiPhi) || chiPhi < 0) return loi("Ngày nhập hoặc chi phí phát sinh không hợp lệ.", 400);
      if (!["tien_mat", "chuyen_khoan"].includes(b.thanh_toan || "tien_mat")) return loi("Phương thức thanh toán không hợp lệ.", 400);
      const sanPhamDaDoc = new Map();
      const sanPhamMoi = new Map();
      const danhTinhSanPhamMoi = new Set();
      const incomingSeen = new Set();
      const keHoach = [];
      const anhDaDung = new Set();
      let tongHang = 0;
      for (const [itemIndex, x] of items.entries()) {
        if (!x || typeof x !== "object" || Array.isArray(x)) return loi("Dòng sản phẩm trong phiếu nhập không hợp lệ.", 400);
        const soLuong = Number(x.so_luong ?? 1);
        const donGia = Number(x.don_gia);
        if (!Number.isSafeInteger(soLuong) || soLuong < 1) return loi("Số lượng nhập phải là số nguyên dương.", 400);
        if (!Number.isSafeInteger(donGia) || donGia < 0) return loi("Đơn giá nhập phải là số nguyên không âm.", 400);
        const laSanPhamMoi = x.san_pham_moi !== undefined && x.san_pham_moi !== null;
        const coMaSanPham = x.san_pham_id !== undefined && x.san_pham_id !== null && x.san_pham_id !== "";
        if (laSanPhamMoi === coMaSanPham) return loi("Chọn một sản phẩm có sẵn hoặc cung cấp thông tin sản phẩm mới.", 400);
        if (laSanPhamMoi && x.hang_dang_ve_id != null) {
          return loi("Không thể liên kết hàng đang về với sản phẩm mới.", 400);
        }
        if (laSanPhamMoi && (typeof x.san_pham_moi !== "object" || Array.isArray(x.san_pham_moi))) {
          return loi("Thông tin sản phẩm mới không hợp lệ.", 400);
        }
        let sp;
        let khoaSanPham;
        let taoSanPhamMoi = false;
        let hangDangVe = null;
        if (laSanPhamMoi) {
          const duLieuMoi = x.san_pham_moi;
          const ten = typeof duLieuMoi.ten === "string" ? duLieuMoi.ten.trim() : "";
          const tinhTrang = duLieuMoi.tinh_trang;
          const danhMucId = duLieuMoi.danh_muc_id ? Number(duLieuMoi.danh_muc_id) : null;
          const giaBan = Number(duLieuMoi.gia_ban);
          const baoHanh = Number(duLieuMoi.bao_hanh_thang || 0);
          const tonToiThieu = Number(duLieuMoi.ton_toi_thieu ?? 0);
          const thuongHieu = duLieuMoi.thuong_hieu ?? "";
          const ghiChu = duLieuMoi.ghi_chu ?? "";
          if (!ten || ten.length > 200 || !TINH_TRANG_SAN_PHAM.has(tinhTrang)) return loi("Tên và tình trạng sản phẩm mới không hợp lệ.", 400);
          if (!Number.isSafeInteger(giaBan) || giaBan < 0 || !Number.isSafeInteger(baoHanh) || baoHanh < 0) {
            return loi("Giá bán hoặc thời gian bảo hành sản phẩm mới không hợp lệ.", 400);
          }
          if (!Number.isSafeInteger(tonToiThieu) || tonToiThieu < 0 ||
              typeof thuongHieu !== "string" || thuongHieu.length > 120 ||
              typeof ghiChu !== "string" || ghiChu.length > 1000) {
            return loi("Thông tin sản phẩm mới vượt quá giới hạn hoặc không hợp lệ.", 400);
          }
          if (!Number.isSafeInteger(danhMucId) || danhMucId < 1 ||
              !await env.DB.prepare("SELECT id FROM danh_muc WHERE id=? AND trang_thai='dang_su_dung'").bind(danhMucId).first()) {
            return loi("Vui lòng chọn danh mục đang sử dụng.", 400);
          }
          const danhTinh = JSON.stringify([
            danhMucId,tinhTrang,chuanHoaTenTimKiem(ten),
            chuanHoaTenTimKiem(thuongHieu)
          ]);
          if (x.ma_du_kien != null && !/^SP\d{5}$/.test(String(x.ma_du_kien))) {
            return loi("Mã sản phẩm dự kiến không hợp lệ.", 400);
          }
          if (danhTinhSanPhamMoi.has(danhTinh)) {
            return loi("Sản phẩm mới này đã có trong phiếu; hãy tăng số lượng ở dòng hiện có.", 400);
          }
          danhTinhSanPhamMoi.add(danhTinh);
          khoaSanPham = `new:${danhTinh}`;
          if (!sanPhamMoi.has(khoaSanPham)) {
            const ungVienTrung = await env.DB.prepare(
              "SELECT ma,ten,thuong_hieu FROM san_pham WHERE danh_muc_id=? AND tinh_trang=?"
            ).bind(danhMucId,tinhTrang).all();
            const tenDaChuanHoa = chuanHoaTenTimKiem(ten);
            const thuongHieuDaChuanHoa = chuanHoaTenTimKiem(thuongHieu);
            const trungTen = (ungVienTrung.results || []).find(item =>
              chuanHoaTenTimKiem(item.ten) === tenDaChuanHoa &&
              chuanHoaTenTimKiem(item.thuong_hieu) === thuongHieuDaChuanHoa
            );
            if (trungTen) {
              return loi(`Sản phẩm đã tồn tại (${trungTen.ma}); hãy chọn sản phẩm đó trong danh sách gợi ý.`, 409);
            }
            sp = {
              id:null,ma:null,ten,danh_muc_id:danhMucId,
              thuong_hieu:thuongHieu.trim() || null,
              tinh_trang:tinhTrang,ton_kho:0,gia_nhap:0,gia_ban:giaBan,
              ton_toi_thieu:tonToiThieu,
              bao_hanh_thang:baoHanh,
              ngoai_hinh:null,
              ghi_chu:ghiChu.trim() || null
            };
            const anhKeys = duLieuMoi.anh_object_keys;
            const loiSoLuongAnh = loiSoLuongAnhSanPham(anhKeys);
            if (loiSoLuongAnh) return loi(loiSoLuongAnh, 400);
            if (anhKeys.some(key => typeof key !== "string" || !key.startsWith("san-pham/"))) {
              return loi("Ảnh sản phẩm không hợp lệ.", 400);
            }
            for (const key of anhKeys) {
              if (anhDaDung.has(key)) return loi("Không thể gắn cùng một ảnh cho nhiều sản phẩm mới.", 400);
              anhDaDung.add(key);
              const image = await env.DB.prepare(
                "SELECT id FROM hinh_anh WHERE object_key=? AND san_pham_id IS NULL AND bao_hanh_id IS NULL"
              ).bind(key).first();
              if (!image) return loi("Ảnh sản phẩm đã dùng hoặc không tồn tại; hãy tải ảnh lên lại.", 409);
            }
            sanPhamMoi.set(khoaSanPham,{san_pham:sp,anhKeys,ma_du_kien:x.ma_du_kien || null});
          } else {
            sp = sanPhamMoi.get(khoaSanPham).san_pham;
          }
          taoSanPhamMoi = true;
        } else {
          const productId = Number(x.san_pham_id);
          if (!Number.isSafeInteger(productId) || productId < 1) return loi("Mã sản phẩm không hợp lệ.", 400);
          sp = await env.DB.prepare("SELECT * FROM san_pham WHERE id=?").bind(productId).first();
          if (!sp) return loi("Sản phẩm trong phiếu nhập không tồn tại.", 400);
          khoaSanPham = `id:${sp.id}`;
          if (x.hang_dang_ve_id != null && x.hang_dang_ve_id !== "") {
            const incomingId = Number(x.hang_dang_ve_id);
            if (!Number.isSafeInteger(incomingId) || incomingId < 1 || incomingSeen.has(incomingId)) {
              return loi("Đợt hàng đang về không hợp lệ hoặc đã được nhận trong phiếu này.", 400);
            }
            incomingSeen.add(incomingId);
            hangDangVe = await env.DB.prepare(
              `SELECT h.*, (h.so_luong_du_kien-h.so_luong_da_nhan) AS so_luong_dang_ve
               FROM hang_dang_ve h WHERE h.id=?`
            ).bind(incomingId).first();
            if (!hangDangVe || !["dang_ve","da_nhan_mot_phan"].includes(hangDangVe.trang_thai) ||
                Number(hangDangVe.san_pham_id) !== productId ||
                soLuong > Number(hangDangVe.so_luong_dang_ve)) {
              return loi("Đợt hàng đang về không còn hiệu lực hoặc không đủ số lượng.", 409);
            }
          }
        }
        const baoHanh = Number(x.bao_hanh_thang ?? sp.bao_hanh_thang);
        if (!Number.isSafeInteger(baoHanh) || baoHanh < 0) return loi("Thời gian bảo hành phải là số tháng không âm.", 400);
        const caThe = Array.isArray(x.ca_the) ? x.ca_the : (x.so_seri ? [{ so_seri: x.so_seri }] : []);
        if (caThe.length && caThe.length !== soLuong) return loi("Số sê-ri phải bằng số lượng nhập.", 400);
        if (caThe.some(item => !item || typeof item !== "object" || Array.isArray(item) ||
            (item.so_seri != null && (typeof item.so_seri !== "string" || item.so_seri.length > 100)))) {
          return loi("Số sê-ri không hợp lệ.", 400);
        }
        if (!sanPhamDaDoc.has(khoaSanPham)) sanPhamDaDoc.set(khoaSanPham,{...sp,la_san_pham_moi:taoSanPhamMoi});
        keHoach.push({x,sp:sanPhamDaDoc.get(khoaSanPham),khoaSanPham,soLuong,donGia,caThe,
          laSanPhamMoi:taoSanPhamMoi,baoHanh,itemIndex,hangDangVe});
        tongHang += soLuong * donGia;
      }
      const tong = tongHang + chiPhi;
      const loaiTongHop = loaiTongHopNhap(keHoach.map(({sp}) => sp.tinh_trang));
      if (!loaiTongHop) return loi("Tình trạng sản phẩm trong phiếu nhập không hợp lệ.", 400);
      const statements = [];
      const incomingUpdateIndexes = [];
      const newProducts = [...sanPhamMoi.entries()];
      const newProductIndex = new Map(newProducts.map(([key], index) => [key, index + 1]));
      if (newProducts.length) {
        statements.push(env.DB.prepare(
          `UPDATE bo_dem_ma SET gia_tri=MAX(gia_tri,
            (SELECT ${MAX_MA_SAN_PHAM_SQL} FROM san_pham)
          )+? WHERE khoa='san_pham'`
        ).bind(newProducts.length));
      }
      const productIdSql = (key, product) => product.la_san_pham_moi
        ? `(SELECT id FROM san_pham WHERE ma=${maSanPhamSql(newProducts.length,newProductIndex.get(key))})`
        : "?";
      const productIdValues = (key, product) => product.la_san_pham_moi ? [] : [product.id];
      const productInsertIndexes = [];
      for (const [key,{san_pham:sp,anhKeys}] of newProducts) {
        const statementIndex = statements.length;
        const index = newProductIndex.get(key);
        statements.push(env.DB.prepare(
          `INSERT INTO san_pham(ma,ten,danh_muc_id,thuong_hieu,tinh_trang,ton_kho,ton_toi_thieu,gia_nhap,gia_ban,bao_hanh_thang,ngoai_hinh,ghi_chu,trang_thai)
           SELECT 'SP'||printf('%05d',gia_tri-?+?),?,?,?,?,0,?,0,?,?,?,?,'dang_ban'
           FROM bo_dem_ma WHERE khoa='san_pham'`
        ).bind(newProducts.length,index,sp.ten,sp.danh_muc_id,sp.thuong_hieu,sp.tinh_trang,sp.ton_toi_thieu,sp.gia_ban,sp.bao_hanh_thang,sp.ngoai_hinh,sp.ghi_chu));
        productInsertIndexes.push(statementIndex);
        const productId = productIdSql(key,{la_san_pham_moi:true});
        for (const imageKey of anhKeys) {
          statements.push(env.DB.prepare(
            `UPDATE hinh_anh SET san_pham_id=${productId} WHERE object_key=? AND san_pham_id IS NULL`
          ).bind(imageKey));
        }
      }
      statements.push(env.DB.prepare(
        "INSERT INTO phieu_nhap(ma,ngay,loai,loai_tong_hop,nguon_nhap,nguoi_ban,dien_thoai,chi_phi_phat_sinh,tong_tien,thanh_toan,ghi_chu,trang_thai,khoa_yeu_cau) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)"
      ).bind(ma,ngayNhap,loaiTongHop,loaiTongHop,null,b.nguoi_ban||null,b.dien_thoai||null,chiPhi,tong,b.thanh_toan||"tien_mat",b.ghi_chu||null,"hoan_thanh",khoa));
      const soLuongTheoSp = new Map();
      const giaVonTheoSp = new Map();
      for (const [khoaSanPham,sp] of sanPhamDaDoc) {
        soLuongTheoSp.set(khoaSanPham, sp.ton_kho);
        giaVonTheoSp.set(khoaSanPham, sp.gia_nhap);
      }
      for (const {x,sp,khoaSanPham,soLuong,donGia,caThe,laSanPhamMoi,baoHanh,itemIndex,hangDangVe} of keHoach) {
        const thanhTien = soLuong * donGia;
        const phiPhanBo = tongHang ? Math.round(chiPhi * thanhTien / tongHang) : 0;
        const tonTruoc = soLuongTheoSp.get(khoaSanPham);
        const vonTruoc = giaVonTheoSp.get(khoaSanPham);
        const vonMoi = Math.round((tonTruoc * vonTruoc + thanhTien + phiPhanBo) / (tonTruoc + soLuong));
        soLuongTheoSp.set(khoaSanPham, tonTruoc + soLuong);
        giaVonTheoSp.set(khoaSanPham, vonMoi);
        const sanPhamRef = productIdSql(khoaSanPham,sp);
        const sanPhamValues = productIdValues(khoaSanPham,sp);
        const giaVonDonVi = donGia + Math.round(phiPhanBo / soLuong);
        if (hangDangVe) {
          incomingUpdateIndexes.push(statements.length);
          statements.push(env.DB.prepare(
            `UPDATE hang_dang_ve SET so_luong_da_nhan=so_luong_da_nhan+?,
              trang_thai=CASE WHEN so_luong_da_nhan+? >= so_luong_du_kien THEN 'da_nhap_du' ELSE 'da_nhan_mot_phan' END,
              ngay_cap_nhat=datetime('now')
             WHERE id=? AND san_pham_id=? AND so_luong_da_nhan=? AND trang_thai=? AND so_luong_da_nhan+?<=so_luong_du_kien`
          ).bind(soLuong,soLuong,hangDangVe.id,hangDangVe.san_pham_id,
            hangDangVe.so_luong_da_nhan,hangDangVe.trang_thai,soLuong));
        }
        if (caThe.length) {
          for (const [serialIndex,item] of caThe.entries()) {
            const maCaThe = `LK-${crypto.randomUUID().toUpperCase()}`;
            statements.push(env.DB.prepare(
              `INSERT INTO linh_kien(san_pham_id,ma_ca_the,so_seri,ngoai_hinh,gia_von,bao_hanh_thang,san_pham_tinh_trang_snapshot) VALUES(${sanPhamRef},?,?,?,?,?,?)`
            ).bind(...sanPhamValues,maCaThe,item.so_seri?.trim()||null,null,giaVonDonVi,baoHanh,sp.tinh_trang));
            const lineKey = `${ma}:${itemIndex}:${serialIndex}`;
            statements.push(env.DB.prepare(
              `INSERT INTO chi_tiet_phieu_nhap(phieu_nhap_id,san_pham_id,linh_kien_id,so_luong,don_gia,thanh_tien,bao_hanh_thang,khoa_dong,san_pham_tinh_trang_snapshot,hang_dang_ve_id,so_luong_nhan_hang_dang_ve)
               VALUES((SELECT id FROM phieu_nhap WHERE ma=?),${sanPhamRef},(SELECT id FROM linh_kien WHERE ma_ca_the=?),1,?,?,?,?,?,?,?)`
            ).bind(ma,...sanPhamValues,maCaThe,donGia,donGia,baoHanh,lineKey,sp.tinh_trang,
              hangDangVe?.id || null,hangDangVe ? 1 : null));
          }
        } else {
          const lineKey = `${ma}:${itemIndex}`;
          statements.push(env.DB.prepare(
            `INSERT INTO chi_tiet_phieu_nhap(phieu_nhap_id,san_pham_id,so_luong,don_gia,thanh_tien,bao_hanh_thang,khoa_dong,san_pham_tinh_trang_snapshot,hang_dang_ve_id,so_luong_nhan_hang_dang_ve)
             VALUES((SELECT id FROM phieu_nhap WHERE ma=?),${sanPhamRef},?,?,?,?,?,?,?,?)`
          ).bind(ma,...sanPhamValues,soLuong,donGia,thanhTien,baoHanh,lineKey,sp.tinh_trang,
            hangDangVe?.id || null,hangDangVe ? soLuong : null));
          statements.push(env.DB.prepare(
            `INSERT INTO ton_kho_lo(san_pham_id,phieu_nhap_id,chi_tiet_phieu_nhap_id,so_luong_nhap,so_luong_con_lai,gia_von,bao_hanh_thang,tinh_trang,ngay_nhap,san_pham_tinh_trang_snapshot)
             VALUES(${sanPhamRef},(SELECT id FROM phieu_nhap WHERE ma=?),(SELECT id FROM chi_tiet_phieu_nhap WHERE khoa_dong=?),?,?,?,?,?,?,?)`
          ).bind(...sanPhamValues,ma,lineKey,soLuong,soLuong,giaVonDonVi,baoHanh,sp.tinh_trang,ngayNhap,sp.tinh_trang));
        }
        statements.push(env.DB.prepare(
          `UPDATE san_pham SET ton_kho=ton_kho+?,gia_nhap=?,ngay_cap_nhat=datetime('now') WHERE id=${sanPhamRef}`
        ).bind(soLuong,vonMoi,...sanPhamValues));
        statements.push(env.DB.prepare(
          `INSERT INTO lich_su_ton(san_pham_id,loai,so_luong,ton_sau,ma_chung_tu,ghi_chu,san_pham_tinh_trang_snapshot)
           VALUES(${sanPhamRef},'nhap',?,(SELECT ton_kho FROM san_pham WHERE id=${sanPhamRef}),?,'Phiếu nhập hàng',?)`
        ).bind(...sanPhamValues,soLuong,...sanPhamValues,ma,sp.tinh_trang));
      }
      try {
        const results = await env.DB.batch(statements);
        if (incomingUpdateIndexes.some(index => Number(results[index]?.meta?.changes) !== 1)) {
          return loi("Hàng đang về đã thay đổi đồng thời hoặc đã được nhận; hãy tải lại rồi thử lại.", 409);
        }
        const createdProducts = await Promise.all(productInsertIndexes.map(async statementIndex => {
          const id = results[statementIndex]?.meta?.last_row_id;
          if (!id) throw new Error("Không truy xuất được sản phẩm vừa tạo.");
          const product = await env.DB.prepare("SELECT id,ma,ten FROM san_pham WHERE id=?").bind(id).first();
          if (!product) throw new Error("Không truy xuất được sản phẩm vừa tạo.");
          return product;
        }));
        const sanPhamMoiDaCap = createdProducts.map((product, index) => {
          const maDuKien = newProducts[index][1].ma_du_kien;
          return { ...product, ma_du_kien: maDuKien, ma_da_cap_nhat: Boolean(maDuKien && maDuKien !== product.ma) };
        });
        return json({ da_tao: true, ma, tong, san_pham_moi: sanPhamMoiDaCap }, 201);
      } catch (error) {
        if (khoa) {
          const daCo = await env.DB.prepare("SELECT ma FROM phieu_nhap WHERE khoa_yeu_cau=?").bind(khoa).first();
          if (daCo) return json({ da_tao: true, da_ton_tai: true, ma: daCo.ma });
        }
        if (thongBaoHetMaSanPham(error)) return loiHetMaSanPham();
        if (String(error.message).includes("UNIQUE constraint failed")) return loi("Mã sản phẩm hoặc sê-ri đã được sử dụng.", 409);
        throw error;
      }
    }
  }

  if (path.startsWith("/api/nhap-hang/") && method === "GET") {
    const id = Number(path.split("/").pop());
    const receipt = await env.DB.prepare("SELECT * FROM phieu_nhap WHERE id=?").bind(id).first();
    if (!receipt) return loi("Không tìm thấy phiếu nhập.", 404);
    const lines = await env.DB.prepare(
      `SELECT c.*,COALESCE(s.ma,c.san_pham_ma_snapshot) AS ma,
        COALESCE(s.ten,c.san_pham_ten_snapshot,'Sản phẩm đã xóa') AS ten,
        CASE WHEN c.san_pham_tinh_trang_snapshot IS NOT NULL THEN c.san_pham_tinh_trang_snapshot
          WHEN p.loai_tong_hop IN ('moi','con_bhh','cu') THEN p.loai_tong_hop END AS tinh_trang,
        COALESCE(d.ten,c.san_pham_danh_muc_snapshot) AS danh_muc,l.so_seri,
        COALESCE(l.bao_hanh_thang,c.bao_hanh_thang) AS bao_hanh_thang,
        (SELECT h.object_key FROM hinh_anh h WHERE h.san_pham_id=s.id ORDER BY h.id LIMIT 1) AS anh_dai_dien
       FROM chi_tiet_phieu_nhap c LEFT JOIN san_pham s ON s.id=c.san_pham_id
       LEFT JOIN phieu_nhap p ON p.id=c.phieu_nhap_id
       LEFT JOIN danh_muc d ON d.id=s.danh_muc_id
       LEFT JOIN linh_kien l ON l.id=c.linh_kien_id WHERE c.phieu_nhap_id=? ORDER BY c.id`
    ).bind(id).all();
    return json({ ...receipt, chi_tiet: lines.results || [] });
  }

  if (path === "/api/ban-hang") {
    if (method === "GET") {
      const rows = await env.DB.prepare(
        `SELECT d.*,COALESCE(NULLIF(d.ten_khach,''),k.ho_ten) AS ten_khach,COALESCE(d.dien_thoai,k.dien_thoai) AS dien_thoai
         FROM don_hang d LEFT JOIN khach_hang k ON k.id=d.khach_hang_id ORDER BY d.id DESC LIMIT 100`
      ).all();
      return json(rows.results || [], 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      const items = Array.isArray(b.san_pham) ? b.san_pham : [];
      if (!items.length) return loi("Đơn bán phải có ít nhất một linh kiện.", 400);
      const khoa = request.headers.get("Idempotency-Key") || b.khoa_yeu_cau || null;
      if (khoa && (khoa.length > 128 || !/^[a-zA-Z0-9._:-]+$/.test(khoa))) return loi("Mã chống gửi trùng không hợp lệ.", 400);
      if (khoa) {
        const daCo = await env.DB.prepare("SELECT ma FROM don_hang WHERE khoa_yeu_cau=?").bind(khoa).first();
        if (daCo) return json({ da_tao: true, da_ton_tai: true, ma: daCo.ma });
      }
      const ngayBan = b.ngay || ngayVietNam();
      const phiDichVu = Number(b.phi_dich_vu || 0);
      const giamDon = Number(b.giam_gia || 0);
      if (!laNgayISO(ngayBan) || !Number.isSafeInteger(phiDichVu) || phiDichVu < 0 ||
          !Number.isSafeInteger(giamDon) || giamDon < 0 ||
          !["tien_mat", "chuyen_khoan"].includes(b.phuong_thuc || "tien_mat")) {
        return loi("Ngày bán, phương thức thanh toán hoặc số tiền không hợp lệ.", 400);
      }

      const tenNhap = String(b.ten_khach || "").trim();
      const dienThoaiNhap = String(b.dien_thoai || "").trim();
      const phone = dienThoaiNhap ? chuanHoaDienThoai(dienThoaiNhap) : "";
      if (dienThoaiNhap && !phone) return loi("Số điện thoại khách hàng không hợp lệ.", 400);
      if (phone && !tenNhap && !b.khach_hang_id) return loi("Nhập tên khách hàng để liên kết số điện thoại.", 400);
      let customer = null;
      let customerMoi = false;
      if (b.khach_hang_id) {
        customer = await env.DB.prepare("SELECT id,ma,ho_ten,dien_thoai,dien_thoai_chuan FROM khach_hang WHERE id=?")
          .bind(Number(b.khach_hang_id)).first();
        if (!customer) return loi("Khách hàng đã chọn không tồn tại.", 404);
        if (phone && customer.dien_thoai_chuan && customer.dien_thoai_chuan !== phone) return loi("Số điện thoại không khớp khách hàng đã chọn.", 409);
        if (tenNhap && !trungTenKhach(tenNhap,customer.ho_ten) && Number(b.xac_nhan_khach_hang_id) !== customer.id) {
          return json({
            ma: "KHACH_HANG_CAN_XAC_NHAN",
            khach_hang: { id: customer.id, ma: customer.ma, ho_ten: customer.ho_ten, dien_thoai: customer.dien_thoai },
            ten_moi: tenNhap
          }, 409);
        }
        if (b.xac_nhan_khach_hang_id && Number(b.xac_nhan_khach_hang_id) !== customer.id) {
          return loi("Khách hàng xác nhận không khớp khách đã chọn.", 409);
        }
      } else if (phone) {
        const matches = await env.DB.prepare(
          "SELECT id,ma,ho_ten,dien_thoai,dien_thoai_chuan FROM khach_hang WHERE dien_thoai_chuan=? ORDER BY id LIMIT 2"
        ).bind(phone).all();
        const found = matches.results || [];
        if (found.length > 1) return json({
          ma: "KHACH_HANG_TRUNG_DIEN_THOAI",
          dien_thoai: phone,
          thong_bao: "Có nhiều khách hàng cũ cùng số điện thoại; cần xử lý dữ liệu trước khi bán."
        }, 409);
        if (found.length) {
          customer = found[0];
          if (!trungTenKhach(tenNhap, customer.ho_ten) && Number(b.xac_nhan_khach_hang_id) !== customer.id) {
            return json({
              ma: "KHACH_HANG_CAN_XAC_NHAN",
              khach_hang: { id: customer.id, ma: customer.ma, ho_ten: customer.ho_ten, dien_thoai: customer.dien_thoai },
              ten_moi: tenNhap
            }, 409);
          }
          if (b.xac_nhan_khach_hang_id && Number(b.xac_nhan_khach_hang_id) !== customer.id) {
            return loi("Khách hàng xác nhận không khớp số điện thoại.", 409);
          }
        } else {
          if (b.xac_nhan_khach_hang_id) return loi("Khách hàng xác nhận không còn tồn tại.", 409);
          customer = {
            id: null,
            ma: taoMa("KH"),
            ho_ten: tenNhap,
            dien_thoai: dienThoaiNhap,
            dien_thoai_chuan: phone
          };
          customerMoi = true;
        }
      } else if (b.xac_nhan_khach_hang_id) {
        return loi("Yêu cầu xác nhận khách hàng không hợp lệ.", 400);
      }

      if (!customer && tenNhap) {
        customer = { ma: taoMa("KH"), ho_ten: tenNhap, dien_thoai: null, dien_thoai_chuan: null };
        customerMoi = true;
      }
      const sanPhamDaDoc = new Map();
      const khoTheoLo = new Map();
      const soLuongDaChon = new Map();
      const serialDaChon = new Set();
      const keHoach = [];
      let tongTruocGiam = 0;
      let tongGiamDong = 0;
      let tongVon = 0;
      for (const x of items) {
        const productId = Number(x.san_pham_id);
        let sp = sanPhamDaDoc.get(productId);
        if (!sp) sp = await env.DB.prepare("SELECT * FROM san_pham WHERE id=? AND trang_thai='dang_ban'").bind(productId).first();
        if (!sp) return loi("Sản phẩm không tồn tại.", 400);
        const sl = Number(x.so_luong ?? 1);
        if (!Number.isSafeInteger(sl) || sl < 1) return loi("Số lượng bán phải là số nguyên dương.", 400);
        const daChon = (soLuongDaChon.get(sp.id) || 0) + sl;
        if (daChon > sp.ton_kho) return loi(`Không đủ tồn kho cho ${sp.ten}.`, 409);
        soLuongDaChon.set(sp.id, daChon);
        if (x.gia_ban_luc_ban !== undefined && Number(x.gia_ban_luc_ban) !== sp.gia_ban) {
          return loi(`Giá bán ${sp.ten} đã thay đổi thành ${sp.gia_ban} đ. Hãy xác nhận lại giá mới.`, 409);
        }
        if (x.tinh_trang_luc_ban !== undefined &&
            (!TINH_TRANG_SAN_PHAM.has(x.tinh_trang_luc_ban) || x.tinh_trang_luc_ban !== sp.tinh_trang)) {
          return loi(`Tình trạng ${sp.ten} đã thay đổi. Hãy tải lại sản phẩm trước khi bán.`, 409);
        }
        const giaBan = sp.gia_ban;
        const giam = Number(x.giam_gia || 0);
        if (!Number.isSafeInteger(giam) || giam < 0 || giam > giaBan * sl) return loi("Giảm giá dòng sản phẩm không hợp lệ.", 400);
        const segments = [];
        if (x.linh_kien_id) {
          if (sl !== 1) return loi("Mỗi linh kiện chỉ được bán với số lượng một.", 400);
          const serialId = Number(x.linh_kien_id);
          if (serialDaChon.has(serialId)) return loi("Không thể bán trùng một linh kiện trong cùng đơn hàng.", 409);
          serialDaChon.add(serialId);
          const lk = await env.DB.prepare(
            "SELECT * FROM linh_kien WHERE id=? AND san_pham_id=? AND trang_thai='san_sang'"
          ).bind(serialId, sp.id).first();
          if (!lk) return loi("Linh kiện hoặc sê-ri không còn khả dụng.", 409);
          segments.push({
            so_luong: 1, gia_von: lk.gia_von, bao_hanh_thang: lk.bao_hanh_thang,
            linh_kien_id: lk.id, lo_san_pham_id: null, so_seri: lk.so_seri
          });
        } else {
          let lots = khoTheoLo.get(sp.id);
          if (!lots) {
            const result = await env.DB.prepare(
              "SELECT id,so_luong_con_lai,gia_von,bao_hanh_thang FROM ton_kho_lo WHERE san_pham_id=? AND so_luong_con_lai>0 ORDER BY ngay_nhap,id"
            ).bind(sp.id).all();
            lots = (result.results || []).map(lot => ({ ...lot, con_lai: lot.so_luong_con_lai }));
            khoTheoLo.set(sp.id, lots);
          }
          let conCan = sl;
          for (const lot of lots) {
            const soLuong = Math.min(conCan, lot.con_lai);
            if (!soLuong) continue;
            lot.con_lai -= soLuong;
            conCan -= soLuong;
            segments.push({
              so_luong: soLuong, gia_von: lot.gia_von, bao_hanh_thang: lot.bao_hanh_thang,
              linh_kien_id: null, lo_san_pham_id: lot.id
            });
            if (!conCan) break;
          }
          if (conCan) return loi(`Tồn kho theo lô của ${sp.ten} không đủ; cần đồng bộ tồn trước khi bán.`, 409);
        }
        if (x.bao_hanh_thang !== undefined) {
          if (!Number.isSafeInteger(x.bao_hanh_thang) || x.bao_hanh_thang < 0 || x.bao_hanh_thang > 1200)
            return loi("Bảo hành phải là số nguyên từ 0 đến 1200 tháng.", 400);
          for (const segment of segments) segment.bao_hanh_thang = x.bao_hanh_thang;
        }
        sanPhamDaDoc.set(sp.id, sp);
        const giaVonDong = segments.reduce((sum, segment) => sum + segment.gia_von * segment.so_luong, 0);
        tongVon += giaVonDong;
        tongTruocGiam += giaBan * sl;
        tongGiamDong += giam;
        keHoach.push({ sp, so_luong: sl, gia_ban: giaBan, giam_gia: giam, segments });
      }
      const tongThanhToan = tongTruocGiam + phiDichVu - tongGiamDong - giamDon;
      if (!Number.isSafeInteger(tongThanhToan) || tongThanhToan < 0) return loi("Tổng giảm giá vượt tổng tiền đơn hàng.", 400);
      const ma = b.ma || taoMa("DH");
      if (await env.DB.prepare("SELECT id FROM don_hang WHERE ma=?").bind(ma).first()) return loi("Đơn bán trùng yêu cầu.", 409);
      const loiNhuan = tongThanhToan - tongVon;
      const tenKhach = customer?.ho_ten || tenNhap || null;
      const dienThoai = customer?.dien_thoai || dienThoaiNhap || null;
      const customerIdSql = customerMoi ? "(SELECT id FROM khach_hang WHERE ma=?)" : "?";
      const customerIdValues = customerMoi ? [customer.ma] : [customer?.id || null];
      const statements = [];
      if (customer?.id && phone && !customer.dien_thoai_chuan) {
        statements.push(env.DB.prepare("UPDATE khach_hang SET dien_thoai=?,dien_thoai_chuan=?,ngay_cap_nhat=datetime('now') WHERE id=? AND dien_thoai_chuan IS NULL")
          .bind(dienThoaiNhap,phone,customer.id));
      }
      if (customerMoi) {
        statements.push(env.DB.prepare(
          "INSERT INTO khach_hang(ma,ho_ten,ho_ten_tim_kiem,dien_thoai,dien_thoai_chuan) VALUES(?,?,?,?,?)"
        ).bind(customer.ma,customer.ho_ten,chuanHoaTenTimKiem(customer.ho_ten),customer.dien_thoai,customer.dien_thoai_chuan));
      }
      statements.push(env.DB.prepare(
        `INSERT INTO don_hang(ma,ngay,khach_hang_id,ten_khach,dien_thoai,giam_gia,tong_thanh_toan,tong_von,loi_nhuan_gop,phuong_thuc,ghi_chu,trang_thai,khoa_yeu_cau,phi_dich_vu)
         VALUES(?,?,${customerIdSql},?,?,?,?,?,?,?,?,?,?,?)`
      ).bind(ma,ngayBan,...customerIdValues,tenKhach,dienThoai,giamDon,tongThanhToan,tongVon,loiNhuan,
        b.phuong_thuc||"tien_mat",b.ghi_chu||null,"hoan_thanh",khoa,phiDichVu));

      let detailIndex = 0;
      for (const line of keHoach) {
        let giamDaPhanBo = 0;
        for (const [segmentIndex,segment] of line.segments.entries()) {
          const giam = segmentIndex === line.segments.length - 1
            ? line.giam_gia - giamDaPhanBo
            : Math.floor(line.giam_gia * segment.so_luong / line.so_luong);
          giamDaPhanBo += giam;
          const thanhTien = line.gia_ban * segment.so_luong - giam;
          statements.push(env.DB.prepare(
            `INSERT INTO chi_tiet_don_hang(don_hang_id,san_pham_id,linh_kien_id,lo_san_pham_id,so_luong,gia_von_luc_ban,gia_ban_luc_ban,giam_gia,thanh_tien,bao_hanh_thang,so_seri_luc_ban,da_chup_snapshot_so_seri,san_pham_tinh_trang_snapshot)
             VALUES((SELECT id FROM don_hang WHERE ma=?),?,?,?,?,?,?,?,?,?,?,?,?)`
          ).bind(ma,line.sp.id,segment.linh_kien_id,segment.lo_san_pham_id,segment.so_luong,segment.gia_von,line.gia_ban,giam,thanhTien,
            segment.bao_hanh_thang,segment.so_seri ?? null,segment.linh_kien_id ? 1 : 0,line.sp.tinh_trang));
          if (segment.linh_kien_id) {
            statements.push(env.DB.prepare("UPDATE linh_kien SET trang_thai='da_ban' WHERE id=? AND trang_thai='san_sang'")
              .bind(segment.linh_kien_id));
          } else {
            statements.push(env.DB.prepare(
              "UPDATE ton_kho_lo SET so_luong_con_lai=so_luong_con_lai-? WHERE id=? AND so_luong_con_lai>=?"
            ).bind(segment.so_luong,segment.lo_san_pham_id,segment.so_luong));
          }
          for (let unit = 0; unit < segment.so_luong; unit++) {
            const warrantyCode = `BH-${ma}-${++detailIndex}`;
            let expiry = null;
            if (segment.bao_hanh_thang > 0) {
              const date = new Date(`${ngayBan}T12:00:00+07:00`);
              date.setMonth(date.getMonth() + segment.bao_hanh_thang);
              expiry = date.toISOString().slice(0, 10);
            }
            statements.push(env.DB.prepare(
              `INSERT INTO bao_hanh(ma,don_hang_id,san_pham_id,linh_kien_id,khach_hang_id,ngay_bat_dau,ngay_het_han,trang_thai,bao_hanh_thang_luc_ban,chi_tiet_don_hang_id,san_pham_tinh_trang_snapshot)
               VALUES(?,(SELECT id FROM don_hang WHERE ma=?),?,?,${customerIdSql},?,?,?,?,
                 (SELECT max(c.id) FROM chi_tiet_don_hang c JOIN don_hang d ON d.id=c.don_hang_id WHERE d.ma=?),?)`
            ).bind(warrantyCode,ma,line.sp.id,segment.linh_kien_id,...customerIdValues,ngayBan,expiry,"Chờ tiếp nhận",segment.bao_hanh_thang,ma,line.sp.tinh_trang));
          }
        }
      }
      for (const [productId,quantity] of soLuongDaChon) {
        statements.push(env.DB.prepare(
          "UPDATE san_pham SET ton_kho=ton_kho-?,ngay_cap_nhat=datetime('now') WHERE id=? AND ton_kho>=?"
        ).bind(quantity,productId,quantity));
        statements.push(env.DB.prepare(
          "INSERT INTO lich_su_ton(san_pham_id,loai,so_luong,ton_sau,ma_chung_tu,ghi_chu,san_pham_tinh_trang_snapshot) VALUES(?,'ban',?,(SELECT ton_kho FROM san_pham WHERE id=?),?,'Xuất bán',?)"
        ).bind(productId,quantity,productId,ma,sanPhamDaDoc.get(productId).tinh_trang));
      }
      try {
        await env.DB.batch(statements);
      } catch (error) {
        if (khoa) {
          const daCo = await env.DB.prepare("SELECT ma FROM don_hang WHERE khoa_yeu_cau=?").bind(khoa).first();
          if (daCo) return json({ da_tao: true, da_ton_tai: true, ma: daCo.ma });
        }
        if (String(error.message).includes("TON_KHO_AM")) return loi("Tồn kho vừa thay đổi; không đủ số lượng để hoàn thành đơn.", 409);
        if (String(error.message).includes("TON_LO_KHONG_DU") || String(error.message).includes("TON_LO_AM")) return loi("Tồn kho theo lô vừa thay đổi; hãy tải lại sản phẩm trước khi bán.", 409);
        if (String(error.message).includes("LINH_KIEN_KHONG_SAN_SANG")) return loi("Linh kiện đã được bán hoặc không còn khả dụng.", 409);
        if (String(error.message).includes("chi_tiet_don_hang.linh_kien_id")) return loi("Cá thể đã có đơn bán đang hiệu lực.", 409);
        if (String(error.message).includes("UNIQUE constraint failed") && (customerMoi || phone)) return loi("Số điện thoại vừa được liên kết với khách hàng khác; hãy thử hoàn thành đơn lại.", 409);
        if (String(error.message).includes("UNIQUE constraint failed")) return loi("Mã giao dịch hoặc sê-ri đã được sử dụng.", 409);
        throw error;
      }
      return json({ da_tao: true, ma, tong_truoc_giam: tongTruocGiam+phiDichVu, tong_thanh_toan: tongThanhToan, loi_nhuan_gop: loiNhuan }, 201);
    }
  }

  if (path.startsWith("/api/ban-hang/") && method === "GET") {
    const id = Number(path.split("/").pop());
    const row = await env.DB.prepare(
      `SELECT d.*,COALESCE(NULLIF(d.ten_khach,''),k.ho_ten) AS ten_khach,COALESCE(d.dien_thoai,k.dien_thoai) AS dien_thoai,k.dia_chi
       FROM don_hang d LEFT JOIN khach_hang k ON k.id=d.khach_hang_id WHERE d.id=?`
    ).bind(id).first();
    if (!row) return loi("Không tìm thấy đơn hàng.", 404);
    const ct = await env.DB.prepare(
      `SELECT c.*,COALESCE(s.ma,c.san_pham_ma_snapshot) AS ma,
        COALESCE(s.ten,c.san_pham_ten_snapshot,'Sản phẩm đã xóa') AS ten,
        c.san_pham_tinh_trang_snapshot AS tinh_trang,
        l.so_seri,
        (SELECT coalesce(sum(t.so_tien_hoan),0) FROM chi_tiet_doi_tra t JOIN doi_tra r ON r.id=t.doi_tra_id
         WHERE t.chi_tiet_don_hang_id=c.id AND r.trang_thai='hoan_thanh') AS da_hoan,
        CASE WHEN c.da_chup_snapshot_so_seri=1 THEN c.so_seri_luc_ban ELSE l.so_seri END AS so_seri_hien_thi
       FROM chi_tiet_don_hang c LEFT JOIN san_pham s ON s.id=c.san_pham_id
       LEFT JOIN linh_kien l ON l.id=c.linh_kien_id WHERE c.don_hang_id=?`
    ).bind(id).all();
    return json({ ...row, chi_tiet: ct.results || [] });
  }

  if (path === "/api/doi-tra") {
    if (method === "GET") {
      const rows = await env.DB.prepare(
        "SELECT r.*,d.ma AS ma_don FROM doi_tra r JOIN don_hang d ON d.id=r.don_hang_id ORDER BY r.id DESC LIMIT 100"
      ).all();
      return json(rows.results || [], 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      const items = Array.isArray(b.chi_tiet) ? b.chi_tiet : [];
      if (!items.length) return loi("Phiếu đổi trả phải có ít nhất một sản phẩm.", 400);
      const khoa = request.headers.get("Idempotency-Key") || b.khoa_yeu_cau || null;
      if (khoa && (khoa.length > 128 || !/^[a-zA-Z0-9._:-]+$/.test(khoa))) return loi("Mã chống gửi trùng không hợp lệ.", 400);
      if (khoa) {
        const daCo = await env.DB.prepare("SELECT ma FROM doi_tra WHERE khoa_yeu_cau=?").bind(khoa).first();
        if (daCo) return json({ da_tao: true, da_ton_tai: true, ma: daCo.ma });
      }
      if (!khoa || b.xac_nhan_da_nhan !== true || b.xac_nhan_hoan_tien !== true ||
          !String(b.ly_do || "").trim() || b.loai !== "hoan_tien")
        return loi("Cần mã yêu cầu, lý do, xác nhận nhận hàng và số tiền đã hoàn.", 400);
      const order = await env.DB.prepare("SELECT * FROM don_hang WHERE id=? AND trang_thai IN ('hoan_thanh','hoan_tien_mot_phan')").bind(Number(b.don_hang_id)).first();
      if (!order) return loi("Đơn hàng không tồn tại hoặc không thể đổi trả.", 404);
      let tongHoan = 0, tongVonHoan = 0;
      const chiTietDaDoc = [];
      for (const item of items) {
        const qty = item.so_luong;
        if (!Number.isSafeInteger(qty) || qty < 1) return loi("Số lượng trả phải là số nguyên dương.", 400);
        const line = await env.DB.prepare(
          "SELECT * FROM chi_tiet_don_hang WHERE id=? AND don_hang_id=?"
        ).bind(Number(item.chi_tiet_don_hang_id), order.id).first();
        if (!line) return loi("Sản phẩm không thuộc đơn hàng đã chọn.", 400);
        const returned = await env.DB.prepare(
          "SELECT COALESCE(SUM(ct.so_luong),0) AS so_luong,COALESCE(SUM(ct.so_tien_hoan),0) AS so_tien FROM chi_tiet_doi_tra ct JOIN doi_tra r ON r.id=ct.doi_tra_id WHERE ct.chi_tiet_don_hang_id=? AND r.trang_thai='hoan_thanh'"
        ).bind(line.id).first();
        const availableQty = line.so_luong - (returned?.so_luong || 0);
        const availableAmount = line.thanh_tien - (returned?.so_tien || 0);
        if (qty > availableQty) return loi("Số lượng đổi trả vượt số lượng còn được trả.", 409);
        const refund = item.so_tien_hoan;
        if (!Number.isSafeInteger(refund) || refund < 0 || refund > availableAmount) return loi("Số tiền hoàn không hợp lệ.", 400);
        if (chiTietDaDoc.some(entry => entry.line.id === line.id) || item.da_tra_truoc !== line.so_luong_da_tra)
          return loi("Dòng hàng đã thay đổi hoặc bị lặp. Hãy tải lại đơn.", 409);
        if (typeof item.dua_vao_ton !== "boolean") return loi("Cần xác nhận tình trạng nhập kho.",400);
        if (line.linh_kien_id && qty !== 1) return loi("Mã cá thể chỉ được đổi trả từng chiếc.", 400);
        if (item.dua_vao_ton === true && line.san_pham_id == null) {
          return loi("Sản phẩm đã bị xóa; không thể đưa hàng trả vào tồn kho.", 409);
        }
        tongHoan += refund;
        tongVonHoan += line.gia_von_luc_ban * qty;
        chiTietDaDoc.push({ item, line, qty, refund, duaVaoTon: item.dua_vao_ton === true });
      }
      if (tongHoan > order.tong_thanh_toan || tongVonHoan > order.tong_von) return loi("Giá trị đổi trả vượt phần còn lại của đơn hàng.", 409);
      const ma = taoMa("DT");
      const remaining = await env.DB.prepare("SELECT sum(so_luong-so_luong_da_tra) n FROM chi_tiet_don_hang WHERE don_hang_id=?").bind(order.id).first();
      const returnedQty = chiTietDaDoc.reduce((total, entry) => total + entry.qty, 0);
      if (tongHoan === order.tong_thanh_toan && returnedQty < remaining.n && order.tong_thanh_toan > 0)
        return loi("Còn sản phẩm chưa trả. Hãy kiểm tra lại số tiền hoàn.",409);
      const statements = [
        env.DB.prepare("INSERT INTO doi_tra(ma,don_hang_id,loai,ly_do,so_tien,khoa_yeu_cau,tai_khoan_id) VALUES(?,?,?,?,?,?,?)")
          .bind(ma, order.id, b.loai || "hoan_tien", b.ly_do || null, tongHoan, khoa, auth.tai_khoan_id)
      ];
      for (const { item, line, qty, refund, duaVaoTon } of chiTietDaDoc) {
        statements.push(env.DB.prepare(
          "INSERT INTO chi_tiet_doi_tra(doi_tra_id,chi_tiet_don_hang_id,so_luong,so_tien_hoan,dua_vao_ton,da_tra_truoc) VALUES((SELECT id FROM doi_tra WHERE ma=?),?,?,?,?,?)"
        ).bind(ma, line.id, qty, refund, duaVaoTon ? 1 : 0,line.so_luong_da_tra));
        if (duaVaoTon) {
          statements.push(env.DB.prepare("UPDATE san_pham SET ton_kho=ton_kho+?,ngay_cap_nhat=datetime('now') WHERE id=?")
            .bind(qty, line.san_pham_id));
          if (line.lo_san_pham_id) {
            statements.push(env.DB.prepare("UPDATE ton_kho_lo SET so_luong_con_lai=so_luong_con_lai+? WHERE id=? AND san_pham_id=?")
              .bind(qty,line.lo_san_pham_id,line.san_pham_id));
          } else if (!line.linh_kien_id) {
            statements.push(env.DB.prepare(
              `INSERT INTO ton_kho_lo(san_pham_id,so_luong_nhap,so_luong_con_lai,gia_von,bao_hanh_thang,tinh_trang,ngay_nhap,san_pham_tinh_trang_snapshot)
               SELECT ?,?,?,?,?,tinh_trang,?,tinh_trang FROM san_pham WHERE id=?`
            ).bind(line.san_pham_id,qty,qty,line.gia_von_luc_ban,line.bao_hanh_thang,ngayVietNam(),line.san_pham_id));
          }
          statements.push(env.DB.prepare("INSERT INTO lich_su_ton(san_pham_id,linh_kien_id,loai,so_luong,ton_sau,ma_chung_tu,ghi_chu,san_pham_tinh_trang_snapshot) VALUES(?,?, 'doi_tra', ?, (SELECT ton_kho FROM san_pham WHERE id=?), ?, 'Hàng trả đủ điều kiện nhập lại',(SELECT tinh_trang FROM san_pham WHERE id=?))")
            .bind(line.san_pham_id, line.linh_kien_id, qty, line.san_pham_id, ma, line.san_pham_id));
        }
        if (line.linh_kien_id) {
          statements.push(env.DB.prepare("UPDATE linh_kien SET trang_thai=? WHERE id=? AND trang_thai='da_ban'")
            .bind(duaVaoTon ? "san_sang" : "khong_the_ban",line.linh_kien_id));
        }
      }
      statements.push(env.DB.prepare(
        "UPDATE don_hang SET tong_thanh_toan=tong_thanh_toan-?,tong_von=tong_von-?,loi_nhuan_gop=loi_nhuan_gop-?,trang_thai=CASE WHEN tong_thanh_toan=? AND NOT EXISTS(SELECT 1 FROM chi_tiet_don_hang c WHERE c.don_hang_id=don_hang.id AND c.so_luong>c.so_luong_da_tra) THEN 'da_hoan_tien' ELSE 'hoan_tien_mot_phan' END WHERE id=?"
      ).bind(tongHoan, tongVonHoan, tongHoan - tongVonHoan, tongHoan, order.id));
      try {
        await env.DB.batch(statements);
      } catch (error) {
        if (khoa) {
          const daCo = await env.DB.prepare("SELECT ma FROM doi_tra WHERE khoa_yeu_cau=?").bind(khoa).first();
          if (daCo) return json({ da_tao: true, da_ton_tai: true, ma: daCo.ma });
        }
        if (String(error.message).includes("BAO_HANH_KHONG_RO")) return loi("Không xác định được phiếu bảo hành của hàng trả. Cần đối soát trước khi hoàn.",409);
        if (String(error.message).includes("DOI_TRA_VUOT_GIOI_HAN")) return loi("Số lượng hoặc số tiền đổi trả vừa vượt giới hạn còn lại.", 409);
        if (String(error.message).includes("SO_TIEN_HOAN_VUOT_GIOI_HAN")) return loi("Số tiền hoàn vượt giá trị còn lại của đơn hàng.", 409);
        throw error;
      }
      return json({ da_tao: true, ma, so_tien_hoan: tongHoan }, 201);
    }
  }

  if (path === "/api/bao-gia") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM bao_gia WHERE trang_thai!='da_xoa' ORDER BY id DESC LIMIT 100").all();
      return json(rows.results || [], 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      const items = Array.isArray(b.san_pham) ? b.san_pham : [];
      if (!items.length) return loi("Báo giá phải có ít nhất một linh kiện.", 400);
      const khoa = request.headers.get("Idempotency-Key") || b.khoa_yeu_cau || null;
      if (khoa && (khoa.length > 128 || !/^[a-zA-Z0-9._:-]+$/.test(khoa))) {
        return loi("Mã chống gửi trùng báo giá không hợp lệ.", 400);
      }
      if (khoa) {
        const existing = await env.DB.prepare(
          "SELECT * FROM bao_gia WHERE khoa_yeu_cau=?"
        ).bind(khoa).first();
        if (existing?.trang_thai === "da_xoa") return loi("Báo giá đã bị xóa.", 409);
        if (existing) {
          return json({
            da_tao: true,
            da_ton_tai: true,
            id: existing.id,
            ma: existing.ma,
            tong_tien: existing.tong_tien,
            tong_von: existing.tong_von
          }, 200);
        }
      }
      let tongHang = 0;
      let tongVon = 0;
      for (const x of items) {
        const sl = Number(x.so_luong ?? 1);
        if (!String(x.ten_hang || "").trim() || !Number.isInteger(sl) || sl < 1) return loi("Tên linh kiện và số lượng báo giá không hợp lệ.", 400);
        if (x.tinh_trang != null && !TINH_TRANG_SAN_PHAM.has(x.tinh_trang)) return loi("Tình trạng sản phẩm trong báo giá không hợp lệ.", 400);
        const giaVon = Number(x.gia_von ?? 0);
        const giaBan = Number(x.gia_ban ?? 0);
        if (!Number.isSafeInteger(giaVon) || !Number.isSafeInteger(giaBan) || giaVon < 0 || giaBan < 0) return loi("Giá báo phải là số nguyên không âm.", 400);
        const incomingValidation = await validateIncomingQuoteItem(env, x);
        if (incomingValidation.error) return loi(incomingValidation.error, 409);
        x._nguon_ton = incomingValidation.source;
        x._hang_dang_ve = incomingValidation.batch || null;
        tongVon += giaVon * sl;
        tongHang += giaBan * sl;
      }
      const phiLapRap = laySo(b.phi_lap_rap);
      const phiVanChuyen = laySo(b.phi_van_chuyen);
      const giamGia = laySo(b.giam_gia);
      const tongTien = Math.max(0, tongHang + phiLapRap + phiVanChuyen - giamGia);
      const ma = b.ma || taoMa("BG");
      const statements = [env.DB.prepare(
        "INSERT INTO bao_gia(ma,ngay,khach_hang_id,ten_khach,dien_thoai,phi_lap_rap,phi_van_chuyen,giam_gia,tong_tien,tong_von,ghi_chu,trang_thai,khoa_yeu_cau) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)"
      ).bind(ma, b.ngay || new Date().toISOString().slice(0, 10), b.khach_hang_id || null, b.ten_khach || null, b.dien_thoai || null,
        phiLapRap, phiVanChuyen, giamGia, tongTien, tongVon, b.ghi_chu || null, b.trang_thai || "luu", khoa)];
      for (const x of items) {
        statements.push(env.DB.prepare(
          `INSERT INTO chi_tiet_bao_gia(bao_gia_id,san_pham_id,ten_hang,so_luong,gia_von,gia_ban,bao_hanh_thang,danh_muc,ngoai_hinh,tinh_trang,
             nguon_ton,hang_dang_ve_id,ngay_du_kien_luc_bao_gia,gia_ban_du_kien_luc_bao_gia,so_luong_dang_ve_luc_bao_gia)
           VALUES((SELECT id FROM bao_gia WHERE ma=?),?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
        ).bind(ma, x.san_pham_id || null, x.ten_hang, laySo(x.so_luong, 1), laySo(x.gia_von), laySo(x.gia_ban),
          laySo(x.bao_hanh_thang), x.danh_muc || null, x.ngoai_hinh || null, x.tinh_trang || null,
          x._nguon_ton, x._hang_dang_ve?.id ?? null, x._hang_dang_ve?.ngay_du_kien ?? null,
          x._hang_dang_ve?.gia_ban_du_kien ?? null, x._hang_dang_ve?.so_luong_dang_ve ?? null));
      }
      try {
        const results = await env.DB.batch(statements);
        const id = results[0]?.meta?.last_row_id || null;
        return json({ da_tao: true, id, ma, tong_tien: tongTien, tong_von: tongVon }, 201);
      } catch (error) {
        if (khoa) {
          const existing = await env.DB.prepare(
            "SELECT * FROM bao_gia WHERE khoa_yeu_cau=?"
          ).bind(khoa).first();
          if (existing?.trang_thai === "da_xoa") return loi("Báo giá đã bị xóa.", 409);
          if (existing) {
            return json({
              da_tao: true,
              da_ton_tai: true,
              id: existing.id,
              ma: existing.ma,
              tong_tien: existing.tong_tien,
              tong_von: existing.tong_von
            }, 200);
          }
        }
        throw error;
      }
    }
  }

  if (path.startsWith("/api/bao-gia/")) {
    const parts = path.split("/").filter(Boolean);
    const id = Number(parts[2]);
    if (method === "DELETE" && parts.length === 3) {
      if (auth.vai_tro !== "quan_tri") return loi("Chỉ quản trị viên được xóa báo giá.", 403);
      const ma = url.searchParams.get("ma");
      if (!Number.isSafeInteger(id) || id < 1 || String(id) !== parts[2] || !ma) return loi("Thiếu hoặc sai mã báo giá.", 400);
      const result = await env.DB.prepare(
        "UPDATE bao_gia SET trang_thai='da_xoa' WHERE id=? AND ma=? AND trang_thai!='da_xoa'"
      ).bind(id, ma).run();
      if (!result.meta.changes) return loi("Không tìm thấy báo giá hoặc mã không khớp.", 404);
      return json({ da_xoa: true, id }, 200, headers);
    }
    if (parts.length === 3 && method === "GET") {
      const row = await env.DB.prepare("SELECT * FROM bao_gia WHERE id=? AND trang_thai!='da_xoa'").bind(id).first();
      if (!row) return loi("Không tìm thấy báo giá.", 404);
      const detail = await env.DB.prepare("SELECT * FROM chi_tiet_bao_gia WHERE bao_gia_id=? ORDER BY id").bind(id).all();
      return json({ ...row, chi_tiet: detail.results || [] }, 200, headers);
    }
    if (parts[3] === "chuyen-don" && method === "POST") {
      const quote = await env.DB.prepare("SELECT * FROM bao_gia WHERE id=? AND trang_thai!='da_xoa'").bind(id).first();
      if (!quote) return loi("Không tìm thấy báo giá.", 404);
      if (quote.don_hang_id) return json({ da_tao: true, da_ton_tai: true, don_hang_id: quote.don_hang_id });
      const lines = await env.DB.prepare("SELECT * FROM chi_tiet_bao_gia WHERE bao_gia_id=?").bind(id).all();
      if (!lines.results?.length || lines.results.some(line => !line.san_pham_id)) return loi("Hãy thêm các linh kiện ngoài kho vào danh mục sản phẩm trước khi chuyển đơn.", 409);
      if (lines.results.some(line => line.nguon_ton === "hang_dang_ve")) {
        return loi("Báo giá có hàng đang về không thể chuyển thành đơn bán trước khi nhập kho.", 409);
      }
      const saleRequest = new Request(`${url.origin}/api/ban-hang`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cookie": request.headers.get("Cookie") || "",
          "Idempotency-Key": `quote-${id}`
        },
        body: JSON.stringify({
          khach_hang_id: quote.khach_hang_id,
          ten_khach: quote.ten_khach,
          dien_thoai: quote.dien_thoai,
          ghi_chu: `Chuyển từ báo giá ${quote.ma}`,
          phuong_thuc: "tien_mat",
          giam_gia: quote.giam_gia,
          phi_dich_vu: quote.phi_lap_rap + quote.phi_van_chuyen,
          san_pham: lines.results.map(line => ({
            san_pham_id: line.san_pham_id,
            so_luong: line.so_luong,
            gia_von_luc_ban: line.gia_von,
            gia_ban_luc_ban: line.gia_ban,
            tinh_trang_luc_ban: line.tinh_trang
          }))
        })
      });
      const saleResponse = await handle(saleRequest, env);
      const saleBody = await saleResponse.json();
      if (!saleResponse.ok) return json(saleBody.thong_bao || "Không thể chuyển báo giá thành đơn.", saleResponse.status);
      const sale = await env.DB.prepare("SELECT id FROM don_hang WHERE khoa_yeu_cau=?").bind(`quote-${id}`).first();
      if (!sale) return loi("Đơn bán đã tạo nhưng không truy xuất được mã đơn.", 500);
      await env.DB.prepare("UPDATE bao_gia SET don_hang_id=?,trang_thai=CASE WHEN trang_thai='da_xoa' THEN trang_thai ELSE 'da_chuyen' END WHERE id=? AND don_hang_id IS NULL")
        .bind(sale.id, id).run();
      return json({ da_tao: true, don_hang_id: sale.id, ma_don: saleBody.du_lieu?.ma }, 201);
    }
    if (parts.length === 3 && method === "PUT") {
      const existing = await env.DB.prepare("SELECT trang_thai,don_hang_id FROM bao_gia WHERE id=? AND trang_thai!='da_xoa'").bind(id).first();
      if (!existing) return loi("Không tìm thấy báo giá.", 404);
      if (existing.don_hang_id || existing.trang_thai === "da_chuyen") return loi("Không thể sửa báo giá đã chuyển thành đơn.", 409);
      const b = await request.json();
      const items = Array.isArray(b.san_pham) ? b.san_pham : [];
      if (!items.length) return loi("Báo giá phải có ít nhất một linh kiện.", 400);
      if (items.some(item => item.tinh_trang != null && !TINH_TRANG_SAN_PHAM.has(item.tinh_trang))) {
        return loi("Tình trạng sản phẩm trong báo giá không hợp lệ.", 400);
      }
      for (const item of items) {
        const incomingValidation = await validateIncomingQuoteItem(env, item);
        if (incomingValidation.error) return loi(incomingValidation.error, 409);
        item._nguon_ton = incomingValidation.source;
        item._hang_dang_ve = incomingValidation.batch || null;
      }
      const tongHang = items.reduce((sum, item) => sum + laySo(item.gia_ban) * laySo(item.so_luong, 1), 0);
      const tongVon = items.reduce((sum, item) => sum + laySo(item.gia_von) * laySo(item.so_luong, 1), 0);
      const phiLapRap = laySo(b.phi_lap_rap), phiVanChuyen = laySo(b.phi_van_chuyen), giamGia = laySo(b.giam_gia);
      const statements = [
        env.DB.prepare("UPDATE bao_gia SET ten_khach=?,dien_thoai=?,phi_lap_rap=?,phi_van_chuyen=?,giam_gia=?,tong_tien=?,tong_von=?,ghi_chu=?,ngay=? WHERE id=?")
          .bind(b.ten_khach || null,b.dien_thoai || null,phiLapRap,phiVanChuyen,giamGia,Math.max(0,tongHang+phiLapRap+phiVanChuyen-giamGia),tongVon,b.ghi_chu||null,b.ngay||new Date().toISOString().slice(0,10),id),
        env.DB.prepare("DELETE FROM chi_tiet_bao_gia WHERE bao_gia_id=?").bind(id)
      ];
      statements.push(...items.map(item => env.DB.prepare(
        `INSERT INTO chi_tiet_bao_gia(bao_gia_id,san_pham_id,ten_hang,so_luong,gia_von,gia_ban,bao_hanh_thang,danh_muc,ngoai_hinh,tinh_trang,
          nguon_ton,hang_dang_ve_id,ngay_du_kien_luc_bao_gia,gia_ban_du_kien_luc_bao_gia,so_luong_dang_ve_luc_bao_gia)
         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      ).bind(id,item.san_pham_id||null,item.ten_hang,laySo(item.so_luong,1),laySo(item.gia_von),laySo(item.gia_ban),
        laySo(item.bao_hanh_thang),item.danh_muc||null,item.ngoai_hinh||null,item.tinh_trang||null,
        item._nguon_ton,item._hang_dang_ve?.id||null,item._hang_dang_ve?.ngay_du_kien||null,
        item._hang_dang_ve?.gia_ban_du_kien??null,item._hang_dang_ve?.so_luong_dang_ve??null)));
      await env.DB.batch(statements);
      return json({ da_cap_nhat: true });
    }
  }

  if (path === "/api/bao-hanh") {
    if (method === "GET") {
      const q = String(url.searchParams.get("q") || "").trim();
      const criteria = url.searchParams.get("tieu_chi") || "tat_ca";
      const allowedCriteria = ["tat_ca","dien_thoai","so_seri","ten_khach","ma_bao_hanh"];
      if (!allowedCriteria.includes(criteria)) return loi("Tiêu chí tra cứu bảo hành không hợp lệ.", 400);
      const page = Math.max(1, laySo(url.searchParams.get("trang"), 1));
      const size = Math.min(100, Math.max(1, laySo(url.searchParams.get("kich_thuoc"), 20)));
      const phone = /^[+0-9().\s-]+$/.test(q) ? chuanHoaDienThoai(q) || q.replace(/\D/g, "") : "";
      const digits = column => [" ", ".", "-", "(", ")", "+", "\u00a0"].reduce(
        (sql, separator) => "replace(" + sql + ",'" + separator + "','')", column);
      const phoneVariants = /^0\d{9}$/.test(phone) ? [phone, "84" + phone.slice(1)] : [phone];
      const phoneColumns = ["k.dien_thoai_chuan", digits("k.dien_thoai"), digits("d.dien_thoai")];
      const prefix = q.replace(/[!%_]/g, "!$&") + "%";
      const normalizedName = chuanHoaTenTimKiem(q);
      const nameTokens = normalizedName.split(/\s+/).filter(Boolean);
      const ftsNameQuery = nameTokens.map(token => `"${token.replace(/"/g,'""')}"`).join(" AND ");
      const joins = `FROM bao_hanh b
        LEFT JOIN san_pham s ON s.id=b.san_pham_id
        LEFT JOIN linh_kien l ON l.id=b.linh_kien_id
        LEFT JOIN chi_tiet_don_hang c ON c.don_hang_id=b.don_hang_id
          AND c.linh_kien_id=b.linh_kien_id AND b.linh_kien_id IS NOT NULL
        LEFT JOIN khach_hang k ON k.id=b.khach_hang_id
        LEFT JOIN don_hang d ON d.id=b.don_hang_id`;
      const serial = "CASE WHEN c.da_chup_snapshot_so_seri=1 THEN c.so_seri_luc_ban ELSE l.so_seri END";
      const match = {
        dien_thoai: phone ? {
          sql: "(" + phoneColumns.flatMap(column => phoneVariants.map(() => `instr(${column},?)>0`)).join(" OR ") + ")",
          values: phoneColumns.flatMap(() => phoneVariants)
        } : { sql: "0", values: [] },
        so_seri: { sql: `(instr(lower(${serial}),lower(?))>0 OR instr(lower(l.so_seri),lower(?))>0)`, values: [q,q] },
        ten_khach: ftsNameQuery
          ? { sql: "b.khach_hang_id IN (SELECT rowid FROM khach_hang_ten_fts WHERE khach_hang_ten_fts MATCH ?)", values: [ftsNameQuery] }
          : { sql: "0", values: [] },
        ma_bao_hanh: { sql: "(b.ma=? OR b.ma LIKE ? ESCAPE '!')", values: [q,prefix] }
      };
      let where = "";
      let values = [];
      if (q) {
        if (criteria === "tat_ca") {
          where = `WHERE ${match.dien_thoai.sql} OR ${match.so_seri.sql} OR ${match.ten_khach.sql} OR ${match.ma_bao_hanh.sql}`;
          values = [...match.dien_thoai.values,...match.so_seri.values,...match.ten_khach.values,...match.ma_bao_hanh.values];
        } else {
          where = `WHERE ${match[criteria].sql}`;
          values = match[criteria].values;
        }
      }
      const exactOrder = criteria === "so_seri" ? `CASE WHEN ${serial}=? OR l.so_seri=? THEN 0 ELSE 1 END,` :
        criteria === "ma_bao_hanh" ? "CASE WHEN b.ma=? THEN 0 ELSE 1 END," : "";
      const orderValues = criteria === "so_seri" ? [q,q] : criteria === "ma_bao_hanh" ? [q] : [];
      const select = `SELECT DISTINCT b.*,COALESCE(s.ten,b.san_pham_ten_snapshot,'Sản phẩm đã xóa') AS ten_san_pham,${serial} AS so_seri,
        l.so_seri AS so_seri_hien_tai,
        COALESCE(NULLIF(d.ten_khach,''),k.ho_ten) AS ten_khach,COALESCE(d.dien_thoai,k.dien_thoai) AS dien_thoai,d.ma AS ma_don,d.ngay AS ngay_mua
        ${joins} ${where}`;
      const rows = await env.DB.prepare(`${select}
        ORDER BY ${exactOrder}b.id DESC LIMIT ? OFFSET ?`)
        .bind(...values,...orderValues,size,(page-1)*size).all();
      const total = await countDB(env.DB,`SELECT COUNT(DISTINCT b.id) tong ${joins} ${where}`,values);
      return json(paged(url, rows.results || [], total), 200, headers);
    }
  }

  if (path.startsWith("/api/bao-hanh/")) {
    const id = Number(path.split("/").pop());
    if (method === "GET") {
      const row = await env.DB.prepare(
        `SELECT b.*,COALESCE(s.ten,b.san_pham_ten_snapshot,'Sản phẩm đã xóa') AS ten_san_pham,CASE WHEN c.da_chup_snapshot_so_seri=1 THEN c.so_seri_luc_ban ELSE l.so_seri END AS so_seri,
          COALESCE(NULLIF(d.ten_khach,''),k.ho_ten) AS ten_khach,COALESCE(d.dien_thoai,k.dien_thoai) AS dien_thoai,d.ma AS ma_don,d.ngay AS ngay_mua
         FROM bao_hanh b LEFT JOIN san_pham s ON s.id=b.san_pham_id
         LEFT JOIN linh_kien l ON l.id=b.linh_kien_id
         LEFT JOIN chi_tiet_don_hang c ON c.don_hang_id=b.don_hang_id
          AND c.linh_kien_id=b.linh_kien_id AND b.linh_kien_id IS NOT NULL
         LEFT JOIN khach_hang k ON k.id=b.khach_hang_id
         LEFT JOIN don_hang d ON d.id=b.don_hang_id
         WHERE b.id=?`
      ).bind(id).first();
      if (!row) return loi("Không tìm thấy phiếu bảo hành.", 404);
      const lichSu = await env.DB.prepare("SELECT * FROM lich_su_bao_hanh WHERE bao_hanh_id=? ORDER BY id DESC").bind(id).all();
      const images = await env.DB.prepare("SELECT * FROM hinh_anh WHERE bao_hanh_id=? ORDER BY id DESC").bind(id).all();
      return json({ ...row, lich_su: lichSu.results || [], hinh_anh: images.results || [] });
    }
    if (method === "PATCH" || method === "PUT") {
      const b = await request.json();
      const trangThaiHopLe = ["Chờ tiếp nhận","Đã tiếp nhận","Đang kiểm tra","Đang xử lý","Đã sửa chữa","Đã đổi linh kiện","Hoàn thành","Từ chối bảo hành"];
      if (!trangThaiHopLe.includes(b.trang_thai || "Đã tiếp nhận")) return loi("Trạng thái bảo hành không hợp lệ.", 400);
      const current = await env.DB.prepare("SELECT id,chi_tiet_doi_tra_id FROM bao_hanh WHERE id=?").bind(id).first();
      if (!current) return loi("Không tìm thấy phiếu bảo hành.", 404);
      if (current.chi_tiet_doi_tra_id) return loi("Hàng đã trả, chỉ được xem lịch sử.",409);
      const [updated] = await env.DB.batch([
        env.DB.prepare("UPDATE bao_hanh SET trang_thai=?,loi=?,ket_qua=?,ngay_cap_nhat=datetime('now') WHERE id=? AND chi_tiet_doi_tra_id IS NULL")
          .bind(b.trang_thai || "Đã tiếp nhận", b.loi || null, b.ket_qua || null, id),
        env.DB.prepare("INSERT INTO lich_su_bao_hanh(bao_hanh_id,trang_thai,ghi_chu) SELECT id,?,? FROM bao_hanh WHERE id=? AND chi_tiet_doi_tra_id IS NULL")
          .bind(b.trang_thai || "Đã tiếp nhận", b.ghi_chu || b.ket_qua || null,id)
      ]);
      if (!updated.meta.changes) return loi("Hàng đã trả, chỉ được xem lịch sử.",409);
      return json({ da_cap_nhat: true });
    }
  }

  if (path === "/api/hinh-anh" && method === "POST") {
    const prefix = url.searchParams.get("loai") === "bao-hanh" ? "bao-hanh" :
      url.searchParams.get("loai") === "nhap-hang" ? "nhap-hang" : "san-pham";
    const productImage = prefix !== "bao-hanh";
    const contentType = request.headers.get("Content-Type") || "";
    const warrantyMaxImageBytes = env.MAX_IMAGE_BYTES === undefined ? 5 * 1024 * 1024 : Number(env.MAX_IMAGE_BYTES);
    if (!productImage && (!Number.isSafeInteger(warrantyMaxImageBytes) || warrantyMaxImageBytes < 1)) {
      return loi("Cấu hình giới hạn dung lượng ảnh không hợp lệ.", 500);
    }
    const maxImageBytes = productImage ? MAX_PRODUCT_IMAGE_BYTES : warrantyMaxImageBytes;
    if (productImage ? contentType !== "image/webp" :
      !["image/jpeg","image/png","image/webp"].includes(contentType)) {
      return loi(productImage ? "Ảnh sản phẩm phải được tải lên dưới định dạng WebP." :
        "Chỉ cho phép JPEG, PNG hoặc WebP.", 415);
    }
    const contentLength = request.headers.get("Content-Length");
    if (contentLength !== null && (!/^\d+$/.test(contentLength) || !Number.isSafeInteger(Number(contentLength)))) {
      return loi("Kích thước ảnh khai báo không hợp lệ.", 400);
    }
    if (contentLength !== null && Number(contentLength) > maxImageBytes) {
      return loi("Ảnh vượt quá giới hạn dung lượng.", 413);
    }
    const data = await docNoiDungAnhGioiHan(request, maxImageBytes);
    if (!data) return loi("Ảnh vượt quá giới hạn dung lượng.", 413);
    if (data.byteLength === 0) return loi("Ảnh rỗng.", 413);
    const actualContentType = loaiAnhSanPhamTuBytes(data);
    if (actualContentType !== contentType) return loi("Nội dung ảnh không đúng định dạng khai báo.", 415);
    const ext = actualContentType === "image/png" ? "png" : actualContentType === "image/webp" ? "webp" : "jpg";
    const key = `${prefix}/${crypto.randomUUID()}.${ext}`;
    const sanPhamIdRaw = url.searchParams.get("san_pham_id");
    const baoHanhIdRaw = url.searchParams.get("bao_hanh_id");
    const sanPhamId = sanPhamIdRaw === null ? null : Number(sanPhamIdRaw);
    const baoHanhId = baoHanhIdRaw === null ? null : Number(baoHanhIdRaw);
    if ((sanPhamId !== null && (!Number.isSafeInteger(sanPhamId) || sanPhamId < 1)) ||
        (baoHanhId !== null && (!Number.isSafeInteger(baoHanhId) || baoHanhId < 1)) ||
        (sanPhamId !== null && baoHanhId !== null)) {
      return loi("Thông tin liên kết ảnh không hợp lệ.", 400);
    }
    if (sanPhamId !== null) {
      if (!productImage) return loi("Ảnh bảo hành không thể gắn trực tiếp vào sản phẩm.", 400);
      if (!await env.DB.prepare("SELECT id FROM san_pham WHERE id=?").bind(sanPhamId).first()) {
        return loi("Không tìm thấy sản phẩm để gắn ảnh.", 404);
      }
      const currentImages = await env.DB.prepare("SELECT COUNT(*) AS so_luong FROM hinh_anh WHERE san_pham_id=?")
        .bind(sanPhamId).first();
      if (Number(currentImages?.so_luong) >= MAX_PRODUCT_IMAGES) return loi("Sản phẩm không được có quá 5 ảnh.", 409);
    }
    if (baoHanhId !== null && !await env.DB.prepare("SELECT id FROM bao_hanh WHERE id=? AND chi_tiet_doi_tra_id IS NULL").bind(baoHanhId).first()) {
      return loi("Không tìm thấy phiếu bảo hành để gắn ảnh.", 404);
    }
    await env.IMAGES.put(key, data, { httpMetadata: { contentType: actualContentType } });
    let savedImage;
    let r2CleanupAttempted = false;
    try {
      if (sanPhamId !== null) {
        savedImage = await env.DB.prepare(
          `INSERT INTO hinh_anh(san_pham_id,bao_hanh_id,object_key,loai,noi_luu,kich_thuoc)
           SELECT ?,NULL,?,?,?,? WHERE (SELECT COUNT(*) FROM hinh_anh WHERE san_pham_id=?)<?`
        ).bind(sanPhamId, key, prefix, "r2", data.byteLength, sanPhamId, MAX_PRODUCT_IMAGES).run();
        if (Number(savedImage.meta?.changes) !== 1) {
          r2CleanupAttempted = true;
          try{await env.IMAGES.delete(key)}
          catch(cleanupError){
            console.error("Không thể dọn ảnh R2 sau khi vượt giới hạn ảnh sản phẩm.", cleanupError);
            throw new Error("Sản phẩm đã đủ 5 ảnh và không thể dọn tệp vừa tải lên khỏi R2.");
          }
          return loi("Sản phẩm không được có quá 5 ảnh.", 409);
        }
      } else {
        savedImage = await env.DB.prepare("INSERT INTO hinh_anh(san_pham_id,bao_hanh_id,object_key,loai,noi_luu,kich_thuoc) VALUES(?,?,?,?,?,?)")
          .bind(null, baoHanhId, key, prefix, "r2", data.byteLength).run();
      }
    } catch (error) {
      if (!r2CleanupAttempted) {
        r2CleanupAttempted = true;
        try{await env.IMAGES.delete(key)}
        catch(cleanupError){
          console.error("Không thể dọn ảnh R2 sau khi lưu metadata thất bại.", cleanupError);
          throw new Error("Không thể lưu metadata ảnh và không thể dọn tệp vừa tải lên khỏi R2.");
        }
      }
      throw error;
    }
    return json({ id:savedImage.meta.last_row_id, object_key: key, url: `/api/hinh-anh/${encodeURIComponent(key)}`, kich_thuoc: data.byteLength, mime_type: actualContentType }, 201);
  }

  if (path.startsWith("/api/hinh-anh/") && method === "GET") {
    const key = decodeURIComponent(path.slice("/api/hinh-anh/".length));
    const metadata = await env.DB.prepare("SELECT id FROM hinh_anh WHERE object_key=?").bind(key).first();
    if (!metadata) return loi("Không tìm thấy ảnh.", 404);
    const object = await env.IMAGES.get(key);
    if (!object) return loi("Không tìm thấy ảnh.", 404);
    return new Response(object.body, { headers: { "Content-Type": object.httpMetadata?.contentType || "application/octet-stream", "Cache-Control": "private, max-age=300", ...headers } });
  }

  if (path.startsWith("/api/hinh-anh/") && method === "DELETE") {
    const id = Number(path.split("/").pop());
    const image = await env.DB.prepare("SELECT * FROM hinh_anh WHERE id=?").bind(id).first();
    if (!image) return loi("Không tìm thấy ảnh.", 404);
    const removeProductImage = url.searchParams.get("go_bo_san_pham") === "1";
    const temporaryImage = url.searchParams.get("anh_tam") === "1";
    if (image.bao_hanh_id) return loi("Không thể xóa ảnh đã lưu trong hồ sơ bảo hành.", 409);
    if (image.san_pham_id && (!removeProductImage || temporaryImage)) {
      return loi("Ảnh đang gắn với sản phẩm; chỉ có thể gỡ từ phần chỉnh sửa sản phẩm.", 409);
    }
    if (!image.san_pham_id && !temporaryImage) return loi("Chỉ có thể xóa ảnh tạm bằng luồng dọn ảnh.", 409);
    await env.DB.prepare("DELETE FROM hinh_anh WHERE id=?").bind(id).run();
    const stillReferenced = await env.DB.prepare("SELECT id FROM hinh_anh WHERE object_key=? LIMIT 1").bind(image.object_key).first();
    if (!stillReferenced) {
      try {
        await env.IMAGES.delete(image.object_key);
      } catch (error) {
        console.error("Không thể xóa ảnh R2 sau khi gỡ ảnh khỏi hồ sơ.", error);
        return json({ da_xoa: true, canh_bao: "Đã gỡ liên kết ảnh nhưng chưa thể dọn ảnh khỏi R2." });
      }
    }
    return json({ da_xoa: true, canh_bao: null });
  }

  if (path === "/api/cai-dat") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT khoa,gia_tri,ngay_cap_nhat FROM cai_dat").all();
      return json(rows.results || [], 200, headers);
    }
    if (method === "PUT") {
      const b = await request.json();
      if (!b.khoa || typeof b.gia_tri !== "string") return loi("Dữ liệu cài đặt không hợp lệ.", 400);
      await env.DB.prepare("INSERT INTO cai_dat(khoa,gia_tri) VALUES(?,?) ON CONFLICT(khoa) DO UPDATE SET gia_tri=excluded.gia_tri,ngay_cap_nhat=datetime('now')")
        .bind(b.khoa, b.gia_tri).run();
      return json({ da_luu: true });
    }
  }

  return loi("Không tìm thấy API.", 404);
}

export default {
  async fetch(request, env) {
    try {
      return addCorsHeaders(request, env, await handle(request, env));
    } catch (error) {
      console.error(error);
      return addCorsHeaders(request, env, loi("Đã xảy ra lỗi máy chủ. Vui lòng thử lại.", 500));
    }
  }
};
