import { json, loi, laySo } from "./tien-ich/phan-hoi.js";
import { bamMatKhau, taoMuoi } from "./bao-mat/mat-khau.js";

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  return origin && originAllowed(request, env) ? {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin"
  } : {};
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
    `SELECT p.id,p.het_han,t.id AS tai_khoan_id,t.ho_ten,t.email,t.trang_thai
     FROM phien_dang_nhap p JOIN tai_khoan t ON t.id=p.tai_khoan_id
     WHERE p.id=? AND p.het_han > datetime('now')`
  ).bind(id).first();
  return row?.trang_thai === "hoat_dong" ? row : null;
}

function requireAuth(request, env) {
  return authenticated(request, env);
}

function paged(url, rows, total) {
  return { du_lieu: rows, trang: laySo(url.searchParams.get("trang"), 1), kich_thuoc: laySo(url.searchParams.get("kich_thuoc"), 20), tong: total };
}

async function countDB(db, sql, values) {
  const row = await db.prepare(sql).bind(...values).first();
  return row?.tong || 0;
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

function normalizePhone(phone) {
  let p = String(phone || "").replace(/\D/g, "");
  if (p.startsWith("84")) p = "0" + p.slice(2);
  return p;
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
    return json({ tai_khoan: { id: row.id, ho_ten: row.ho_ten, email: row.email } }, 200, { ...headers, "Set-Cookie": cookie });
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
    await env.DB.prepare("INSERT INTO tai_khoan(ho_ten,email,mat_khau_bam,muoi) VALUES(?,?,?,?)")
      .bind("Quản trị HVDComputer", email, bam, muoi).run();
    return json({ da_tao: true });
  }

  const auth = await requireAuth(request, env);
  if (!auth) return loi("Vui lòng đăng nhập.", 401);

  if (path === "/api/tai-khoan" && method === "GET") return json({ id: auth.tai_khoan_id, ho_ten: auth.ho_ten, email: auth.email }, 200, headers);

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
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
    const range = url.searchParams.get("khoang") || "thang";
    let tuNgay = url.searchParams.get("tu_ngay") || today;
    let denNgay = url.searchParams.get("den_ngay") || today;
    const todayDate = new Date(`${today}T12:00:00Z`);
    if (range === "tuan") {
      const mondayOffset = (todayDate.getUTCDay() + 6) % 7;
      todayDate.setUTCDate(todayDate.getUTCDate() - mondayOffset);
      tuNgay = todayDate.toISOString().slice(0, 10);
      denNgay = url.searchParams.get("den_ngay") || today;
    } else if (range === "thang") {
      tuNgay = `${today.slice(0, 7)}-01`;
      denNgay = url.searchParams.get("den_ngay") || today;
    } else if (range === "nam") {
      tuNgay = `${today.slice(0, 4)}-01-01`;
      denNgay = url.searchParams.get("den_ngay") || today;
    } else if (range === "ngay") {
      tuNgay = denNgay = today;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tuNgay) || !/^\d{4}-\d{2}-\d{2}$/.test(denNgay) || tuNgay > denNgay) {
      return loi("Khoảng ngày tổng quan không hợp lệ.", 400);
    }
    const [doanhThu, von, giaVonTon, ton, don, khach, tonCanhBao, sanPhamMoi, sanPhamCu, chart, banChay, donGan, nhapGan, tonLau] = await Promise.all([
      env.DB.prepare("SELECT COALESCE(SUM(tong_thanh_toan),0) tong FROM don_hang WHERE trang_thai IN ('hoan_thanh','hoan_tien_mot_phan') AND ngay BETWEEN ? AND ?").bind(tuNgay, denNgay).first(),
      env.DB.prepare("SELECT COALESCE(SUM(tong_von),0) tong FROM don_hang WHERE trang_thai IN ('hoan_thanh','hoan_tien_mot_phan') AND ngay BETWEEN ? AND ?").bind(tuNgay, denNgay).first(),
      env.DB.prepare(`SELECT COALESCE(SUM(MAX(s.ton_kho-COALESCE(l.so_luong,0),0)*s.gia_nhap+COALESCE(l.gia_von,0)),0) tong
        FROM san_pham s LEFT JOIN (SELECT san_pham_id,COUNT(*) so_luong,SUM(gia_von) gia_von FROM linh_kien WHERE trang_thai='san_sang' GROUP BY san_pham_id) l ON l.san_pham_id=s.id`).first(),
      env.DB.prepare("SELECT COALESCE(SUM(ton_kho),0) tong FROM san_pham").first(),
      env.DB.prepare("SELECT COUNT(*) tong FROM don_hang WHERE ngay BETWEEN ? AND ?").bind(tuNgay, denNgay).first(),
      env.DB.prepare("SELECT COUNT(*) tong FROM khach_hang").first(),
      env.DB.prepare("SELECT COUNT(*) tong FROM san_pham WHERE ton_kho <= ton_toi_thieu AND trang_thai='dang_ban'").first(),
      env.DB.prepare("SELECT COALESCE(SUM(ton_kho),0) tong FROM san_pham WHERE tinh_trang='moi'").first(),
      env.DB.prepare("SELECT COALESCE(SUM(ton_kho),0) tong FROM san_pham WHERE tinh_trang='cu'").first(),
      env.DB.prepare(`SELECT ngay,SUM(doanh_thu) doanh_thu,SUM(loi_nhuan) loi_nhuan,SUM(tien_nhap) tien_nhap,SUM(so_ban) so_ban
        FROM (
          SELECT ngay,SUM(tong_thanh_toan) doanh_thu,SUM(loi_nhuan_gop) loi_nhuan,0 tien_nhap,0 so_ban
          FROM don_hang WHERE trang_thai IN ('hoan_thanh','hoan_tien_mot_phan') AND ngay BETWEEN ? AND ? GROUP BY ngay
          UNION ALL
          SELECT ngay,0,0,SUM(tong_tien),0 FROM phieu_nhap WHERE trang_thai='hoan_thanh' AND ngay BETWEEN ? AND ? GROUP BY ngay
          UNION ALL
          SELECT d.ngay,0,0,0,SUM(c.so_luong) FROM chi_tiet_don_hang c JOIN don_hang d ON d.id=c.don_hang_id WHERE d.ngay BETWEEN ? AND ? GROUP BY d.ngay
        ) GROUP BY ngay ORDER BY ngay`).bind(tuNgay, denNgay, tuNgay, denNgay, tuNgay, denNgay).all(),
      env.DB.prepare("SELECT s.ten,SUM(c.so_luong) so_luong FROM chi_tiet_don_hang c JOIN don_hang d ON d.id=c.don_hang_id JOIN san_pham s ON s.id=c.san_pham_id WHERE d.ngay BETWEEN ? AND ? GROUP BY s.id,s.ten ORDER BY so_luong DESC LIMIT 10").bind(tuNgay, denNgay).all(),
      env.DB.prepare("SELECT d.ma,d.ngay,d.tong_thanh_toan,k.ho_ten ten_khach FROM don_hang d LEFT JOIN khach_hang k ON k.id=d.khach_hang_id ORDER BY d.id DESC LIMIT 5").all(),
      env.DB.prepare("SELECT ma,ngay,tong_tien,nguoi_ban FROM phieu_nhap ORDER BY id DESC LIMIT 5").all(),
      env.DB.prepare("SELECT ma,ten,ton_kho,ngay_cap_nhat FROM san_pham WHERE ton_kho>0 ORDER BY ngay_cap_nhat ASC LIMIT 10").all()
    ]);
    return json({
      tu_ngay: tuNgay, den_ngay: denNgay,
      doanh_thu: doanhThu?.tong || 0, gia_von: giaVonTon?.tong || 0,
      loi_nhuan: (doanhThu?.tong || 0) - (von?.tong || 0), gia_von_ban_ra: von?.tong || 0,
      ton_kho: ton?.tong || 0, so_don: don?.tong || 0, so_khach: khach?.tong || 0,
      canh_bao_ton: tonCanhBao?.tong || 0, linh_kien_moi: sanPhamMoi?.tong || 0,
      linh_kien_cu: sanPhamCu?.tong || 0, bieu_do: chart.results || [],
      ban_chay: banChay.results || [], don_gan: donGan.results || [],
      nhap_gan: nhapGan.results || [], ton_lau: tonLau.results || []
    }, 200, headers);
  }

  if (path === "/api/danh-muc") {
    if (method === "GET") {
      const q = url.searchParams.get("q") || "";
      const rows = await env.DB.prepare(
        `SELECT d.*,COUNT(s.id) AS so_san_pham FROM danh_muc d LEFT JOIN san_pham s ON s.danh_muc_id=d.id
         WHERE d.ten LIKE ? GROUP BY d.id ORDER BY d.thu_tu,d.ten`
      ).bind(`%${q}%`).all();
      return json(rows.results || [], 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      if (!String(b.ten || "").trim()) return loi("Tên danh mục không được để trống.", 400);
      try {
        await env.DB.prepare("INSERT INTO danh_muc(ten,thu_tu,trang_thai,thuoc_tinh) VALUES(?,?,?,?)")
          .bind(b.ten.trim(), laySo(b.thu_tu), b.trang_thai || "dang_su_dung", JSON.stringify(Array.isArray(b.thuoc_tinh) ? b.thuoc_tinh : [])).run();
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
    await env.DB.prepare("UPDATE danh_muc SET ten=?,thu_tu=?,trang_thai=?,thuoc_tinh=?,ngay_cap_nhat=datetime('now') WHERE id=?")
      .bind(b.ten, laySo(b.thu_tu), b.trang_thai || "dang_su_dung", JSON.stringify(Array.isArray(b.thuoc_tinh) ? b.thuoc_tinh : []), id).run();
    return json({ da_cap_nhat: true });
  }

  if (path === "/api/san-pham/thong-ke" && method === "GET") {
    const stats = await env.DB.prepare(
      `SELECT COUNT(*) AS tong_san_pham,COALESCE(SUM(s.ton_kho),0) AS tong_ton_kho,
       COALESCE(SUM(CASE WHEN s.tinh_trang='moi' THEN s.ton_kho ELSE 0 END),0) AS so_luong_moi,
       COALESCE(SUM(CASE WHEN s.tinh_trang='cu' THEN s.ton_kho ELSE 0 END),0) AS so_luong_cu,
       COALESCE(SUM(CASE WHEN s.ton_kho=0 THEN 1 ELSE 0 END),0) AS so_san_pham_het_hang,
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

  if (path === "/api/san-pham") {
    if (method === "GET") {
      const q = url.searchParams.get("q") || "";
      const tinhTrang = url.searchParams.get("tinh_trang");
      const danhMuc = url.searchParams.get("danh_muc_id");
      const thuongHieu = url.searchParams.get("thuong_hieu");
      const ton = url.searchParams.get("ton");
      const giaTu = url.searchParams.get("gia_tu");
      const giaDen = url.searchParams.get("gia_den");
      const page = Math.max(1, laySo(url.searchParams.get("trang"), 1));
      const size = Math.min(100, Math.max(1, laySo(url.searchParams.get("kich_thuoc"), 20)));
      const conditions = ["(s.ten LIKE ? OR s.ma LIKE ? OR EXISTS(SELECT 1 FROM linh_kien l WHERE l.san_pham_id=s.id AND (l.so_seri LIKE ? OR l.ma_ca_the LIKE ?)))"];
      const filters = [`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`];
      if (tinhTrang) { conditions.push("s.tinh_trang=?"); filters.push(tinhTrang); }
      if (danhMuc) { conditions.push("s.danh_muc_id=?"); filters.push(Number(danhMuc)); }
      if (thuongHieu) { conditions.push("s.thuong_hieu LIKE ?"); filters.push(`%${thuongHieu}%`); }
      if (ton === "het") conditions.push("s.ton_kho=0");
      if (ton === "thap") conditions.push("s.ton_kho>0 AND s.ton_kho<=s.ton_toi_thieu");
      if (ton === "con") conditions.push("s.ton_kho>s.ton_toi_thieu");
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
        (SELECT h.object_key FROM hinh_anh h WHERE h.san_pham_id=s.id ORDER BY h.id LIMIT 1) AS anh_dai_dien
        FROM san_pham s LEFT JOIN danh_muc d ON d.id=s.danh_muc_id WHERE ${where} ORDER BY ${sapXep} LIMIT ? OFFSET ?`)
        .bind(...filters,size,(page-1)*size).all();
      const countRow = await env.DB.prepare(`SELECT COUNT(*) tong FROM san_pham s WHERE ${where}`).bind(...filters).first();
      return json(paged(url, rows.results || [], countRow?.tong || 0), 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      if (!String(b.ten || "").trim() || !["moi","cu"].includes(b.tinh_trang)) return loi("Tên hoặc tình trạng sản phẩm không hợp lệ.", 400);
      if (!["dang_ban","ngung_ban"].includes(b.trang_thai || "dang_ban")) return loi("Trạng thái sản phẩm không hợp lệ.", 400);
      const ma = b.ma || taoMa("SP");
      try {
        const created = await env.DB.prepare(
          `INSERT INTO san_pham(ma,ten,danh_muc_id,thuong_hieu,tinh_trang,ton_kho,ton_toi_thieu,gia_nhap,gia_ban,bao_hanh_thang,thong_so,ngoai_hinh,ghi_chu,trang_thai)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
        ).bind(ma, b.ten.trim(), b.danh_muc_id || null, b.thuong_hieu || null, b.tinh_trang, 0, laySo(b.ton_toi_thieu),
          0, laySo(b.gia_ban), laySo(b.bao_hanh_thang), b.thong_so || null, b.ngoai_hinh || null, b.ghi_chu || null, b.trang_thai || "dang_ban").run();
        return json({ da_tao: true, id: created.meta.last_row_id, ma }, 201);
      } catch (error) {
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
        `SELECT l.*,p.ngay AS ngay_nhap,p.nguon_nhap,p.nguoi_ban,c.don_gia AS gia_nhap_thuc_te
         FROM linh_kien l
         LEFT JOIN chi_tiet_phieu_nhap c ON c.linh_kien_id=l.id
         LEFT JOIN phieu_nhap p ON p.id=c.phieu_nhap_id
         WHERE l.san_pham_id=? ORDER BY l.id DESC`
      ).bind(id).all();
      const lichSu = await env.DB.prepare("SELECT * FROM lich_su_ton WHERE san_pham_id=? ORDER BY id DESC LIMIT 30").bind(id).all();
      const lichSuNhap = await env.DB.prepare(
        `SELECT p.id AS phieu_nhap_id,p.ma,p.ngay,p.loai,p.nguon_nhap,p.nguoi_ban,
          SUM(c.so_luong) AS so_luong,SUM(c.thanh_tien) AS tong_tien,
          ROUND(SUM(c.thanh_tien)*1.0/SUM(c.so_luong)) AS don_gia
         FROM chi_tiet_phieu_nhap c JOIN phieu_nhap p ON p.id=c.phieu_nhap_id
         WHERE c.san_pham_id=? GROUP BY p.id ORDER BY p.id DESC LIMIT 100`
      ).bind(id).all();
      const lichSuBan = await env.DB.prepare(
        `SELECT d.id AS don_hang_id,d.ma,d.ngay,k.ho_ten AS ten_khach,
          c.so_luong,c.gia_ban_luc_ban,c.giam_gia,c.thanh_tien
         FROM chi_tiet_don_hang c JOIN don_hang d ON d.id=c.don_hang_id
         LEFT JOIN khach_hang k ON k.id=d.khach_hang_id
         WHERE c.san_pham_id=? ORDER BY d.id DESC LIMIT 100`
      ).bind(id).all();
      const serialsReady = (caThe.results || []).filter(item => item.trang_thai === "san_sang").length;
      return json({
        ...row,
        hinh_anh: anh.results || [],
        ca_the: caThe.results || [],
        ton_theo_lo: Math.max(0, row.ton_kho - serialsReady),
        lich_su: lichSu.results || [],
        lich_su_nhap: lichSuNhap.results || [],
        lich_su_ban: lichSuBan.results || []
      });
    }
    if (["PUT","PATCH"].includes(method) && parts.length === 3) {
      const b = await request.json();
      if (method === "PATCH" && b.trang_thai && ["dang_ban","ngung_ban"].includes(b.trang_thai)) {
        await env.DB.prepare("UPDATE san_pham SET trang_thai=?,ngay_cap_nhat=datetime('now') WHERE id=?").bind(b.trang_thai,id).run();
        return json({ da_cap_nhat: true });
      }
      if (!String(b.ten || "").trim() || !["moi","cu"].includes(b.tinh_trang)) return loi("Dữ liệu sản phẩm không hợp lệ.", 400);
      await env.DB.prepare(
        `UPDATE san_pham SET ten=?,danh_muc_id=?,thuong_hieu=?,tinh_trang=?,ton_toi_thieu=?,gia_ban=?,
         bao_hanh_thang=?,thong_so=?,ngoai_hinh=?,ghi_chu=?,trang_thai=?,ngay_cap_nhat=datetime('now') WHERE id=?`
      ).bind(b.ten.trim(), b.danh_muc_id || null, b.thuong_hieu || null, b.tinh_trang, laySo(b.ton_toi_thieu),
        laySo(b.gia_ban), laySo(b.bao_hanh_thang), b.thong_so || null,
        b.ngoai_hinh || null, b.ghi_chu || null, b.trang_thai || "dang_ban", id).run();
      return json({ da_cap_nhat: true });
    }
  }

  if (path === "/api/khach-hang") {
    if (method === "GET") {
      const q = url.searchParams.get("q") || "";
      const rows = await env.DB.prepare(
        `SELECT k.*,COUNT(d.id) AS tong_don,COALESCE(SUM(d.tong_thanh_toan),0) AS tong_chi_tieu
         FROM khach_hang k LEFT JOIN don_hang d ON d.khach_hang_id=k.id
         WHERE k.ho_ten LIKE ? OR k.dien_thoai LIKE ? OR k.ma LIKE ?
         GROUP BY k.id ORDER BY k.id DESC`
      ).bind(`%${q}%`,`%${q}%`,`%${q}%`).all();
      return json(rows.results || [], 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      const phone = normalizePhone(b.dien_thoai);
      if (!b.ho_ten || phone.length < 9) return loi("Thiếu họ tên hoặc số điện thoại hợp lệ.", 400);
      const ma = b.ma || taoMa("KH");
      try {
        await env.DB.prepare("INSERT INTO khach_hang(ma,ho_ten,dien_thoai,dien_thoai_chuan,dia_chi,zalo,ghi_chu) VALUES(?,?,?,?,?,?,?)")
          .bind(ma, b.ho_ten, b.dien_thoai, phone, b.dia_chi || null, b.zalo || null, b.ghi_chu || null).run();
        return json({ da_tao: true, ma }, 201);
      } catch (e) { return loi("Số điện thoại hoặc mã khách hàng đã tồn tại.", 409); }
    }
  }

  if (path.startsWith("/api/khach-hang/") && ["GET","PUT","PATCH"].includes(method)) {
    const id = Number(path.split("/").pop());
    if (method === "GET") {
      const row = await env.DB.prepare("SELECT * FROM khach_hang WHERE id=?").bind(id).first();
      if (!row) return loi("Không tìm thấy khách hàng.", 404);
      const don = await env.DB.prepare("SELECT * FROM don_hang WHERE khach_hang_id=? ORDER BY id DESC").bind(id).all();
      const baoGia = await env.DB.prepare("SELECT * FROM bao_gia WHERE khach_hang_id=? ORDER BY id DESC").bind(id).all();
      const baoHanh = await env.DB.prepare("SELECT * FROM bao_hanh WHERE khach_hang_id=? ORDER BY id DESC").bind(id).all();
      return json({ ...row, don_hang: don.results || [], bao_gia: baoGia.results || [], bao_hanh: baoHanh.results || [] });
    }
    const b = await request.json();
    const phone = normalizePhone(b.dien_thoai);
    await env.DB.prepare("UPDATE khach_hang SET ho_ten=?,dien_thoai=?,dien_thoai_chuan=?,dia_chi=?,zalo=?,ghi_chu=?,ngay_cap_nhat=datetime('now') WHERE id=?")
      .bind(b.ho_ten, b.dien_thoai, phone, b.dia_chi || null, b.zalo || null, b.ghi_chu || null, id).run();
    return json({ da_cap_nhat: true });
  }

  if (path === "/api/nhap-hang") {
    if (method === "GET") {
      const q = url.searchParams.get("q") || "";
      const rows = await env.DB.prepare("SELECT * FROM phieu_nhap WHERE ma LIKE ? OR nguoi_ban LIKE ? ORDER BY id DESC LIMIT 100")
        .bind(`%${q}%`,`%${q}%`).all();
      return json(rows.results || [], 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      const items = Array.isArray(b.san_pham) ? b.san_pham : [];
      if (!items.length) return loi("Phiếu nhập phải có ít nhất một linh kiện.", 400);
      const khoa = request.headers.get("Idempotency-Key") || b.khoa_yeu_cau || null;
      if (khoa && (khoa.length > 128 || !/^[a-zA-Z0-9._:-]+$/.test(khoa))) return loi("Mã chống gửi trùng không hợp lệ.", 400);
      if (khoa) {
        const daCo = await env.DB.prepare("SELECT ma FROM phieu_nhap WHERE khoa_yeu_cau=?").bind(khoa).first();
        if (daCo) return json({ da_tao: true, da_ton_tai: true, ma: daCo.ma });
      }
      if (!["moi", "cu"].includes(b.loai || "moi")) return loi("Loại nhập không hợp lệ.", 400);
      const ma = b.ma || taoMa("PN");
      if (await env.DB.prepare("SELECT id FROM phieu_nhap WHERE ma=?").bind(ma).first()) return loi("Phiếu nhập trùng yêu cầu.", 409);
      const chiPhi = laySo(b.chi_phi_phat_sinh);
      const sanPhamDaDoc = new Map();
      const sanPhamMoi = new Map();
      const keHoach = [];
      const anhDaDung = new Set();
      let tongHang = 0;
      for (const x of items) {
        const soLuong = Number(x.so_luong ?? 1);
        const donGia = Number(x.don_gia);
        if (!Number.isSafeInteger(soLuong) || soLuong < 1) return loi("Số lượng nhập phải là số nguyên dương.", 400);
        if (!Number.isSafeInteger(donGia) || donGia < 0) return loi("Đơn giá nhập phải là số nguyên không âm.", 400);
        let sp;
        let khoaSanPham;
        let laSanPhamMoi = false;
        if (x.san_pham_moi && typeof x.san_pham_moi === "object") {
          const duLieuMoi = x.san_pham_moi;
          const ten = String(duLieuMoi.ten || "").trim();
          const tinhTrang = duLieuMoi.tinh_trang;
          const danhMucId = duLieuMoi.danh_muc_id ? Number(duLieuMoi.danh_muc_id) : null;
          const giaBan = Number(duLieuMoi.gia_ban);
          const baoHanh = Number(duLieuMoi.bao_hanh_thang || 0);
          if (!ten || !["moi","cu"].includes(tinhTrang)) return loi("Tên và tình trạng sản phẩm mới không hợp lệ.", 400);
          if (tinhTrang !== (b.loai || "moi")) return loi("Tình trạng sản phẩm mới phải khớp với loại phiếu nhập.", 400);
          if (!Number.isSafeInteger(giaBan) || giaBan < 0 || !Number.isSafeInteger(baoHanh) || baoHanh < 0) {
            return loi("Giá bán hoặc thời gian bảo hành sản phẩm mới không hợp lệ.", 400);
          }
          if (!Number.isSafeInteger(danhMucId) || danhMucId < 1 ||
              !await env.DB.prepare("SELECT id FROM danh_muc WHERE id=? AND trang_thai='dang_su_dung'").bind(danhMucId).first()) {
            return loi("Vui lòng chọn danh mục đang sử dụng.", 400);
          }
          const maSanPham = String(duLieuMoi.ma || taoMa("SP")).trim();
          khoaSanPham = `ma:${maSanPham}`;
          if (!sanPhamMoi.has(khoaSanPham)) {
            if (await env.DB.prepare("SELECT id FROM san_pham WHERE ma=?").bind(maSanPham).first()) {
              return loi("Mã sản phẩm đã tồn tại; hãy chọn sản phẩm đó thay vì tạo trùng.", 409);
            }
            const trungTen = await env.DB.prepare(
              `SELECT ma FROM san_pham WHERE lower(trim(ten))=lower(?) AND danh_muc_id=?
               AND lower(trim(COALESCE(thuong_hieu,'')))=lower(trim(?)) AND tinh_trang=? LIMIT 1`
            ).bind(ten,danhMucId,String(duLieuMoi.thuong_hieu || ""),tinhTrang).first();
            if (trungTen) return loi(`Sản phẩm tương tự đã tồn tại (${trungTen.ma}); hãy chọn sản phẩm có sẵn để nhập thêm.`, 409);
            sp = {
              id:null,ma:maSanPham,ten,danh_muc_id:danhMucId,
              thuong_hieu:String(duLieuMoi.thuong_hieu || "").trim() || null,
              tinh_trang:tinhTrang,ton_kho:0,gia_nhap:0,gia_ban:giaBan,
              ton_toi_thieu:laySo(duLieuMoi.ton_toi_thieu),
              bao_hanh_thang:baoHanh,
              thong_so:String(duLieuMoi.thong_so || "").trim() || null,
              ngoai_hinh:String(duLieuMoi.ngoai_hinh || "").trim() || null,
              ghi_chu:String(duLieuMoi.ghi_chu || "").trim() || null
            };
            const anhKeys = Array.isArray(duLieuMoi.anh_object_keys) ? duLieuMoi.anh_object_keys : [];
            if (anhKeys.length > 5 || anhKeys.some(key => typeof key !== "string" || !key.startsWith("san-pham/"))) {
              return loi("Ảnh sản phẩm không hợp lệ hoặc vượt quá 5 ảnh.", 400);
            }
            for (const key of anhKeys) {
              if (anhDaDung.has(key)) return loi("Không thể gắn cùng một ảnh cho nhiều sản phẩm mới.", 400);
              anhDaDung.add(key);
              const image = await env.DB.prepare(
                "SELECT id FROM hinh_anh WHERE object_key=? AND san_pham_id IS NULL AND bao_hanh_id IS NULL"
              ).bind(key).first();
              if (!image) return loi("Ảnh sản phẩm đã dùng hoặc không tồn tại; hãy tải ảnh lên lại.", 409);
            }
            sanPhamMoi.set(khoaSanPham,{san_pham:sp,anhKeys});
          } else {
            sp = sanPhamMoi.get(khoaSanPham).san_pham;
          }
          laSanPhamMoi = true;
        } else {
          sp = await env.DB.prepare("SELECT * FROM san_pham WHERE id=?").bind(Number(x.san_pham_id)).first();
          if (!sp) return loi("Sản phẩm trong phiếu nhập không tồn tại.", 400);
          khoaSanPham = `id:${sp.id}`;
        }
        const caThe = Array.isArray(x.ca_the) ? x.ca_the : (x.so_seri || x.ma_ca_the ? [{ so_seri: x.so_seri, ma_ca_the: x.ma_ca_the, ngoai_hinh: x.ngoai_hinh }] : []);
        if (caThe.length && caThe.length !== soLuong) return loi("Số mã cá thể/sê-ri phải bằng số lượng nhập.", 400);
        if (!sanPhamDaDoc.has(khoaSanPham)) sanPhamDaDoc.set(khoaSanPham,{...sp,la_san_pham_moi:laSanPhamMoi});
        keHoach.push({x,sp:sanPhamDaDoc.get(khoaSanPham),khoaSanPham,soLuong,donGia,caThe,laSanPhamMoi});
        tongHang += soLuong * donGia;
      }
      const tong = tongHang + chiPhi;
      const statements = [];
      for (const {san_pham:sp,anhKeys} of sanPhamMoi.values()) {
        statements.push(env.DB.prepare(
          `INSERT INTO san_pham(ma,ten,danh_muc_id,thuong_hieu,tinh_trang,ton_kho,ton_toi_thieu,gia_nhap,gia_ban,bao_hanh_thang,thong_so,ngoai_hinh,ghi_chu,trang_thai)
           VALUES(?,?,?,?,?,0,?,0,?,?,?,?,?,'dang_ban')`
        ).bind(sp.ma,sp.ten,sp.danh_muc_id,sp.thuong_hieu,sp.tinh_trang,sp.ton_toi_thieu,sp.gia_ban,sp.bao_hanh_thang,sp.thong_so,sp.ngoai_hinh,sp.ghi_chu));
        for (const key of anhKeys) {
          statements.push(env.DB.prepare(
            "UPDATE hinh_anh SET san_pham_id=(SELECT id FROM san_pham WHERE ma=?) WHERE object_key=? AND san_pham_id IS NULL"
          ).bind(sp.ma,key));
        }
      }
      statements.push(env.DB.prepare(
        "INSERT INTO phieu_nhap(ma,ngay,loai,nguon_nhap,nguoi_ban,dien_thoai,chi_phi_phat_sinh,tong_tien,thanh_toan,ghi_chu,trang_thai,khoa_yeu_cau) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)"
      ).bind(ma,b.ngay||new Date().toISOString().slice(0,10),b.loai||"moi",b.nguon_nhap||null,b.nguoi_ban||null,b.dien_thoai||null,chiPhi,tong,b.thanh_toan||"tien_mat",b.ghi_chu||null,"hoan_thanh",khoa));
      const soLuongTheoSp = new Map();
      const giaVonTheoSp = new Map();
      for (const [khoaSanPham,sp] of sanPhamDaDoc) {
        soLuongTheoSp.set(khoaSanPham, sp.ton_kho);
        giaVonTheoSp.set(khoaSanPham, sp.gia_nhap);
      }
      for (const {x,sp,khoaSanPham,soLuong,donGia,caThe,laSanPhamMoi} of keHoach) {
        const thanhTien = soLuong * donGia;
        const phiPhanBo = tongHang ? Math.round(chiPhi * thanhTien / tongHang) : 0;
        const tonTruoc = soLuongTheoSp.get(khoaSanPham);
        const vonTruoc = giaVonTheoSp.get(khoaSanPham);
        const vonMoi = Math.round((tonTruoc * vonTruoc + thanhTien + phiPhanBo) / (tonTruoc + soLuong));
        soLuongTheoSp.set(khoaSanPham, tonTruoc + soLuong);
        giaVonTheoSp.set(khoaSanPham, vonMoi);
        const sanPhamRef = laSanPhamMoi ? "(SELECT id FROM san_pham WHERE ma=?)" : "?";
        const giaTriSanPhamRef = laSanPhamMoi ? sp.ma : sp.id;
        if (caThe.length) {
          for (const item of caThe) {
            const maCaThe = item.ma_ca_the || `LK-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;
            statements.push(env.DB.prepare(
              `INSERT INTO linh_kien(san_pham_id,ma_ca_the,so_seri,ngoai_hinh,gia_von) VALUES(${sanPhamRef},?,?,?,?)`
            ).bind(giaTriSanPhamRef,maCaThe,item.so_seri||null,item.ngoai_hinh||x.ngoai_hinh||null,donGia+Math.round(phiPhanBo/soLuong)));
            statements.push(env.DB.prepare(
              `INSERT INTO chi_tiet_phieu_nhap(phieu_nhap_id,san_pham_id,linh_kien_id,so_luong,don_gia,thanh_tien) VALUES((SELECT id FROM phieu_nhap WHERE ma=?),${sanPhamRef},(SELECT id FROM linh_kien WHERE ma_ca_the=?),1,?,?)`
            ).bind(ma,giaTriSanPhamRef,maCaThe,donGia,donGia));
          }
        } else {
          statements.push(env.DB.prepare(
            `INSERT INTO chi_tiet_phieu_nhap(phieu_nhap_id,san_pham_id,so_luong,don_gia,thanh_tien) VALUES((SELECT id FROM phieu_nhap WHERE ma=?),${sanPhamRef},?,?,?)`
          ).bind(ma,giaTriSanPhamRef,soLuong,donGia,thanhTien));
        }
        statements.push(env.DB.prepare(
          `UPDATE san_pham SET ton_kho=ton_kho+?,gia_nhap=?,ngay_cap_nhat=datetime('now') WHERE id=${sanPhamRef}`
        ).bind(soLuong,vonMoi,giaTriSanPhamRef));
        statements.push(env.DB.prepare(
          `INSERT INTO lich_su_ton(san_pham_id,loai,so_luong,ton_sau,ma_chung_tu,ghi_chu) VALUES(${sanPhamRef},'nhap',?,(SELECT ton_kho FROM san_pham WHERE id=${sanPhamRef}),?,'Phiếu nhập hàng')`
        ).bind(giaTriSanPhamRef,soLuong,giaTriSanPhamRef,ma));
      }
      try {
        await env.DB.batch(statements);
      } catch (error) {
        if (khoa) {
          const daCo = await env.DB.prepare("SELECT ma FROM phieu_nhap WHERE khoa_yeu_cau=?").bind(khoa).first();
          if (daCo) return json({ da_tao: true, da_ton_tai: true, ma: daCo.ma });
        }
        if (String(error.message).includes("UNIQUE constraint failed")) return loi("Mã sản phẩm hoặc sê-ri đã được sử dụng.", 409);
        throw error;
      }
      return json({ da_tao: true, ma, tong, san_pham_moi: Array.from(sanPhamMoi.values(),item=>({ma:item.san_pham.ma,ten:item.san_pham.ten})) }, 201);
    }
  }

  if (path.startsWith("/api/nhap-hang/") && method === "GET") {
    const id = Number(path.split("/").pop());
    const receipt = await env.DB.prepare("SELECT * FROM phieu_nhap WHERE id=?").bind(id).first();
    if (!receipt) return loi("Không tìm thấy phiếu nhập.", 404);
    const lines = await env.DB.prepare(
      "SELECT c.*,s.ma,s.ten,l.ma_ca_the,l.so_seri FROM chi_tiet_phieu_nhap c JOIN san_pham s ON s.id=c.san_pham_id LEFT JOIN linh_kien l ON l.id=c.linh_kien_id WHERE c.phieu_nhap_id=?"
    ).bind(id).all();
    return json({ ...receipt, chi_tiet: lines.results || [] });
  }

  if (path === "/api/ban-hang") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT d.*,k.ho_ten AS ten_khach,k.dien_thoai FROM don_hang d LEFT JOIN khach_hang k ON k.id=d.khach_hang_id ORDER BY d.id DESC LIMIT 100").all();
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
      let tongVon = 0, tongThanhToan = 0;
      const sanPhamDaDoc = new Map();
      for (const x of items) {
        const sp = await env.DB.prepare("SELECT * FROM san_pham WHERE id=? AND trang_thai='dang_ban'").bind(Number(x.san_pham_id)).first();
        if (!sp) return loi("Sản phẩm không tồn tại.", 400);
        const sl = Number(x.so_luong ?? 1);
        if (!Number.isInteger(sl) || sl < 1) return loi("Số lượng bán phải là số nguyên dương.", 400);
        if (sl < 1 || sp.ton_kho < sl) return loi(`Không đủ tồn kho cho ${sp.ten}.`, 409);
        if (x.linh_kien_id) {
          if (sl !== 1) return loi("Mỗi mã cá thể chỉ được bán với số lượng một.", 400);
          const lk = await env.DB.prepare("SELECT * FROM linh_kien WHERE id=? AND san_pham_id=? AND trang_thai='san_sang'").bind(x.linh_kien_id, sp.id).first();
          if (!lk) return loi("Mã cá thể/sê-ri không còn khả dụng.", 409);
        }
        let giaVon = x.gia_von_luc_ban === undefined ? sp.gia_nhap : laySo(x.gia_von_luc_ban);
        const giaBan = x.gia_ban_luc_ban === undefined ? sp.gia_ban : laySo(x.gia_ban_luc_ban);
        const giam = laySo(x.giam_gia);
        if (x.linh_kien_id) {
          const lk = await env.DB.prepare("SELECT gia_von FROM linh_kien WHERE id=?").bind(x.linh_kien_id).first();
          if (lk) {
            giaVon = lk.gia_von;
            x.gia_von_luc_ban = lk.gia_von;
          }
        }
        tongVon += giaVon * sl;
        tongThanhToan += giaBan * sl - giam;
        sanPhamDaDoc.set(sp.id, sp);
      }
      const phiDichVu = laySo(b.phi_dich_vu);
      tongThanhToan = Math.max(0, tongThanhToan + phiDichVu - laySo(b.giam_gia));
      const ma = b.ma || taoMa("DH");
      if (await env.DB.prepare("SELECT id FROM don_hang WHERE ma=?").bind(ma).first()) return loi("Đơn bán trùng yêu cầu.", 409);
      const loiNhuan = tongThanhToan - tongVon;
      const statements = [env.DB.prepare(
        "INSERT INTO don_hang(ma,ngay,khach_hang_id,giam_gia,tong_thanh_toan,tong_von,loi_nhuan_gop,phuong_thuc,ghi_chu,trang_thai,khoa_yeu_cau,phi_dich_vu) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)"
      ).bind(ma, b.ngay || new Date().toISOString().slice(0, 10), b.khach_hang_id || null, laySo(b.giam_gia),
        tongThanhToan, tongVon, loiNhuan, b.phuong_thuc || "tien_mat", b.ghi_chu || null, "hoan_thanh", khoa, phiDichVu)];
      for (const [lineIndex, x] of items.entries()) {
        const sp = sanPhamDaDoc.get(Number(x.san_pham_id));
        const sl = laySo(x.so_luong, 1);
        const giaVon = x.gia_von_luc_ban === undefined ? sp.gia_nhap : laySo(x.gia_von_luc_ban);
        const giaBan = x.gia_ban_luc_ban === undefined ? sp.gia_ban : laySo(x.gia_ban_luc_ban);
        const giam = laySo(x.giam_gia);
        const ngayBan = b.ngay || new Date().toISOString().slice(0, 10);
        statements.push(env.DB.prepare("UPDATE san_pham SET ton_kho=ton_kho-?,ngay_cap_nhat=datetime('now') WHERE id=?")
          .bind(sl, sp.id));
        if (x.linh_kien_id) statements.push(env.DB.prepare("UPDATE linh_kien SET trang_thai='da_ban' WHERE id=?").bind(x.linh_kien_id));
        statements.push(env.DB.prepare(
          "INSERT INTO chi_tiet_don_hang(don_hang_id,san_pham_id,linh_kien_id,so_luong,gia_von_luc_ban,gia_ban_luc_ban,giam_gia,thanh_tien,bao_hanh_thang) VALUES((SELECT id FROM don_hang WHERE ma=?),?,?,?,?,?,?,?,?)"
        ).bind(ma, sp.id, x.linh_kien_id || null, sl, giaVon, giaBan, giam, giaBan * sl - giam, laySo(sp.bao_hanh_thang)));
        statements.push(env.DB.prepare("INSERT INTO lich_su_ton(san_pham_id,linh_kien_id,loai,so_luong,ton_sau,ma_chung_tu,ghi_chu) VALUES(? ,?, 'ban', ?, (SELECT ton_kho FROM san_pham WHERE id=?), ?, 'Xuất bán')")
          .bind(sp.id, x.linh_kien_id || null, sl, sp.id, ma));
        for (let i = 0; i < sl; i++) {
          const maBH = `BH-${ma}-${sp.id}-${x.linh_kien_id || `${lineIndex + 1}-${i + 1}`}`;
          let ngayHetHan=null;
          if(sp.bao_hanh_thang>0){
            const ngayHet=new Date(`${ngayBan}T12:00:00+07:00`);
            ngayHet.setMonth(ngayHet.getMonth()+sp.bao_hanh_thang);
            ngayHetHan=ngayHet.toISOString().slice(0,10);
          }
          statements.push(env.DB.prepare(
            "INSERT INTO bao_hanh(ma,don_hang_id,san_pham_id,linh_kien_id,khach_hang_id,ngay_bat_dau,ngay_het_han,trang_thai) VALUES(?,(SELECT id FROM don_hang WHERE ma=?),?,?,?,?,?,?)"
          ).bind(maBH, ma, sp.id, x.linh_kien_id || null, b.khach_hang_id || null, ngayBan,
            ngayHetHan, "Chờ tiếp nhận"));
        }
      }
      try {
        await env.DB.batch(statements);
      } catch (error) {
        if (khoa) {
          const daCo = await env.DB.prepare("SELECT ma FROM don_hang WHERE khoa_yeu_cau=?").bind(khoa).first();
          if (daCo) return json({ da_tao: true, da_ton_tai: true, ma: daCo.ma });
        }
        if (String(error.message).includes("TON_KHO_AM")) return loi("Tồn kho vừa thay đổi; không đủ số lượng để hoàn thành đơn.", 409);
        if (String(error.message).includes("LINH_KIEN_KHONG_SAN_SANG")) return loi("Mã cá thể đã được bán hoặc không còn khả dụng.", 409);
        if (String(error.message).includes("UNIQUE constraint failed")) return loi("Mã giao dịch hoặc sê-ri đã được sử dụng.", 409);
        throw error;
      }
      return json({ da_tao: true, ma, tong_thanh_toan: tongThanhToan, loi_nhuan_gop: loiNhuan }, 201);
    }
  }

  if (path.startsWith("/api/ban-hang/") && method === "GET") {
    const id = Number(path.split("/").pop());
    const row = await env.DB.prepare("SELECT d.*,k.ho_ten AS ten_khach,k.dien_thoai,k.dia_chi FROM don_hang d LEFT JOIN khach_hang k ON k.id=d.khach_hang_id WHERE d.id=?").bind(id).first();
    if (!row) return loi("Không tìm thấy đơn hàng.", 404);
    const ct = await env.DB.prepare(
      "SELECT c.*,s.ma,s.ten,s.thong_so,l.ma_ca_the,l.so_seri FROM chi_tiet_don_hang c JOIN san_pham s ON s.id=c.san_pham_id LEFT JOIN linh_kien l ON l.id=c.linh_kien_id WHERE c.don_hang_id=?"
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
      const order = await env.DB.prepare("SELECT * FROM don_hang WHERE id=? AND trang_thai IN ('hoan_thanh','hoan_tien_mot_phan')").bind(Number(b.don_hang_id)).first();
      if (!order) return loi("Đơn hàng không tồn tại hoặc không thể đổi trả.", 404);
      let tongHoan = 0, tongVonHoan = 0;
      const chiTietDaDoc = [];
      for (const item of items) {
        const qty = Number(item.so_luong);
        if (!Number.isInteger(qty) || qty < 1) return loi("Số lượng trả phải là số nguyên dương.", 400);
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
        const refund = Number(item.so_tien_hoan);
        if (!Number.isSafeInteger(refund) || refund < 0 || refund > availableAmount) return loi("Số tiền hoàn không hợp lệ.", 400);
        if (item.linh_kien_id && qty !== 1) return loi("Mã cá thể chỉ được đổi trả từng chiếc.", 400);
        tongHoan += refund;
        tongVonHoan += line.gia_von_luc_ban * qty;
        chiTietDaDoc.push({ item, line, qty, refund, duaVaoTon: item.dua_vao_ton === true });
      }
      if (tongHoan > order.tong_thanh_toan || tongVonHoan > order.tong_von) return loi("Giá trị đổi trả vượt phần còn lại của đơn hàng.", 409);
      const ma = taoMa("DT");
      const daHoanToanBo = tongHoan >= order.tong_thanh_toan;
      const statements = [
        env.DB.prepare("INSERT INTO doi_tra(ma,don_hang_id,loai,ly_do,so_tien,khoa_yeu_cau) VALUES(?,?,?,?,?,?)")
          .bind(ma, order.id, b.loai || "hoan_tien", b.ly_do || null, tongHoan, khoa)
      ];
      for (const { item, line, qty, refund, duaVaoTon } of chiTietDaDoc) {
        statements.push(env.DB.prepare(
          "INSERT INTO chi_tiet_doi_tra(doi_tra_id,chi_tiet_don_hang_id,so_luong,so_tien_hoan,dua_vao_ton) VALUES((SELECT id FROM doi_tra WHERE ma=?),?,?,?,?)"
        ).bind(ma, line.id, qty, refund, duaVaoTon ? 1 : 0));
        if (duaVaoTon) {
          statements.push(env.DB.prepare("UPDATE san_pham SET ton_kho=ton_kho+?,ngay_cap_nhat=datetime('now') WHERE id=?")
            .bind(qty, line.san_pham_id));
          statements.push(env.DB.prepare("INSERT INTO lich_su_ton(san_pham_id,linh_kien_id,loai,so_luong,ton_sau,ma_chung_tu,ghi_chu) VALUES(?,?, 'doi_tra', ?, (SELECT ton_kho FROM san_pham WHERE id=?), ?, 'Hàng trả đủ điều kiện nhập lại')")
            .bind(line.san_pham_id, line.linh_kien_id, qty, line.san_pham_id, ma));
          if (line.linh_kien_id) statements.push(env.DB.prepare("UPDATE linh_kien SET trang_thai='san_sang' WHERE id=?").bind(line.linh_kien_id));
        }
      }
      statements.push(env.DB.prepare(
        "UPDATE don_hang SET tong_thanh_toan=tong_thanh_toan-?,tong_von=tong_von-?,loi_nhuan_gop=loi_nhuan_gop-?,trang_thai=? WHERE id=?"
      ).bind(tongHoan, tongVonHoan, tongHoan - tongVonHoan, daHoanToanBo ? "da_hoan_tien" : "hoan_tien_mot_phan", order.id));
      try {
        await env.DB.batch(statements);
      } catch (error) {
        if (khoa) {
          const daCo = await env.DB.prepare("SELECT ma FROM doi_tra WHERE khoa_yeu_cau=?").bind(khoa).first();
          if (daCo) return json({ da_tao: true, da_ton_tai: true, ma: daCo.ma });
        }
        if (String(error.message).includes("DOI_TRA_VUOT_GIOI_HAN")) return loi("Số lượng hoặc số tiền đổi trả vừa vượt giới hạn còn lại.", 409);
        if (String(error.message).includes("SO_TIEN_HOAN_VUOT_GIOI_HAN")) return loi("Số tiền hoàn vượt giá trị còn lại của đơn hàng.", 409);
        throw error;
      }
      return json({ da_tao: true, ma, so_tien_hoan: tongHoan }, 201);
    }
  }

  if (path === "/api/bao-gia") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM bao_gia ORDER BY id DESC LIMIT 100").all();
      return json(rows.results || [], 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      const items = Array.isArray(b.san_pham) ? b.san_pham : [];
      if (!items.length) return loi("Báo giá phải có ít nhất một linh kiện.", 400);
      let tongHang = 0;
      let tongVon = 0;
      for (const x of items) {
        const sl = Number(x.so_luong ?? 1);
        if (!String(x.ten_hang || "").trim() || !Number.isInteger(sl) || sl < 1) return loi("Tên linh kiện và số lượng báo giá không hợp lệ.", 400);
        const giaVon = Number(x.gia_von ?? 0);
        const giaBan = Number(x.gia_ban ?? 0);
        if (!Number.isSafeInteger(giaVon) || !Number.isSafeInteger(giaBan) || giaVon < 0 || giaBan < 0) return loi("Giá báo phải là số nguyên không âm.", 400);
        tongVon += giaVon * sl;
        tongHang += giaBan * sl;
      }
      const phiLapRap = laySo(b.phi_lap_rap);
      const phiVanChuyen = laySo(b.phi_van_chuyen);
      const giamGia = laySo(b.giam_gia);
      const tongTien = Math.max(0, tongHang + phiLapRap + phiVanChuyen - giamGia);
      const ma = b.ma || taoMa("BG");
      const statements = [env.DB.prepare(
        "INSERT INTO bao_gia(ma,ngay,khach_hang_id,ten_khach,dien_thoai,phi_lap_rap,phi_van_chuyen,giam_gia,tong_tien,tong_von,ghi_chu,trang_thai) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)"
      ).bind(ma, b.ngay || new Date().toISOString().slice(0, 10), b.khach_hang_id || null, b.ten_khach || null, b.dien_thoai || null,
        phiLapRap, phiVanChuyen, giamGia, tongTien, tongVon, b.ghi_chu || null, b.trang_thai || "luu")];
      for (const x of items) {
        statements.push(env.DB.prepare(
          "INSERT INTO chi_tiet_bao_gia(bao_gia_id,san_pham_id,ten_hang,so_luong,gia_von,gia_ban,bao_hanh_thang,danh_muc,ngoai_hinh,thong_so) VALUES((SELECT id FROM bao_gia WHERE ma=?),?,?,?,?,?,?,?,?,?)"
        ).bind(ma, x.san_pham_id || null, x.ten_hang, laySo(x.so_luong, 1), laySo(x.gia_von), laySo(x.gia_ban), laySo(x.bao_hanh_thang), x.danh_muc || null, x.ngoai_hinh || null, x.thong_so || null));
      }
      await env.DB.batch(statements);
      return json({ da_tao: true, ma, tong_tien: tongTien, tong_von: tongVon }, 201);
    }
  }

  if (path.startsWith("/api/bao-gia/")) {
    const parts = path.split("/").filter(Boolean);
    const id = Number(parts[2]);
    if (parts.length === 3 && method === "GET") {
      const row = await env.DB.prepare("SELECT * FROM bao_gia WHERE id=?").bind(id).first();
      if (!row) return loi("Không tìm thấy báo giá.", 404);
      const detail = await env.DB.prepare("SELECT * FROM chi_tiet_bao_gia WHERE bao_gia_id=? ORDER BY id").bind(id).all();
      return json({ ...row, chi_tiet: detail.results || [] }, 200, headers);
    }
    if (parts[3] === "chuyen-don" && method === "POST") {
      const quote = await env.DB.prepare("SELECT * FROM bao_gia WHERE id=?").bind(id).first();
      if (!quote) return loi("Không tìm thấy báo giá.", 404);
      if (quote.don_hang_id) return json({ da_tao: true, da_ton_tai: true, don_hang_id: quote.don_hang_id });
      const lines = await env.DB.prepare("SELECT * FROM chi_tiet_bao_gia WHERE bao_gia_id=?").bind(id).all();
      if (!lines.results?.length || lines.results.some(line => !line.san_pham_id)) return loi("Hãy thêm các linh kiện ngoài kho vào danh mục sản phẩm trước khi chuyển đơn.", 409);
      const saleRequest = new Request(`${url.origin}/api/ban-hang`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cookie": request.headers.get("Cookie") || "",
          "Idempotency-Key": `quote-${id}`
        },
        body: JSON.stringify({
          khach_hang_id: quote.khach_hang_id,
          ghi_chu: `Chuyển từ báo giá ${quote.ma}`,
          phuong_thuc: "tien_mat",
          giam_gia: quote.giam_gia,
          phi_dich_vu: quote.phi_lap_rap + quote.phi_van_chuyen,
          san_pham: lines.results.map(line => ({
            san_pham_id: line.san_pham_id,
            so_luong: line.so_luong,
            gia_von_luc_ban: line.gia_von,
            gia_ban_luc_ban: line.gia_ban
          }))
        })
      });
      const saleResponse = await handle(saleRequest, env);
      const saleBody = await saleResponse.json();
      if (!saleResponse.ok) return json(saleBody.thong_bao || "Không thể chuyển báo giá thành đơn.", saleResponse.status);
      const sale = await env.DB.prepare("SELECT id FROM don_hang WHERE khoa_yeu_cau=?").bind(`quote-${id}`).first();
      if (!sale) return loi("Đơn bán đã tạo nhưng không truy xuất được mã đơn.", 500);
      await env.DB.prepare("UPDATE bao_gia SET don_hang_id=?,trang_thai='da_chuyen' WHERE id=? AND don_hang_id IS NULL")
        .bind(sale.id, id).run();
      return json({ da_tao: true, don_hang_id: sale.id, ma_don: saleBody.du_lieu?.ma }, 201);
    }
    if (parts.length === 3 && method === "PUT") {
      const existing = await env.DB.prepare("SELECT trang_thai,don_hang_id FROM bao_gia WHERE id=?").bind(id).first();
      if (!existing) return loi("Không tìm thấy báo giá.", 404);
      if (existing.don_hang_id || existing.trang_thai === "da_chuyen") return loi("Không thể sửa báo giá đã chuyển thành đơn.", 409);
      const b = await request.json();
      const items = Array.isArray(b.san_pham) ? b.san_pham : [];
      if (!items.length) return loi("Báo giá phải có ít nhất một linh kiện.", 400);
      const tongHang = items.reduce((sum, item) => sum + laySo(item.gia_ban) * laySo(item.so_luong, 1), 0);
      const tongVon = items.reduce((sum, item) => sum + laySo(item.gia_von) * laySo(item.so_luong, 1), 0);
      const phiLapRap = laySo(b.phi_lap_rap), phiVanChuyen = laySo(b.phi_van_chuyen), giamGia = laySo(b.giam_gia);
      const statements = [
        env.DB.prepare("UPDATE bao_gia SET ten_khach=?,dien_thoai=?,phi_lap_rap=?,phi_van_chuyen=?,giam_gia=?,tong_tien=?,tong_von=?,ghi_chu=?,ngay=? WHERE id=?")
          .bind(b.ten_khach || null,b.dien_thoai || null,phiLapRap,phiVanChuyen,giamGia,Math.max(0,tongHang+phiLapRap+phiVanChuyen-giamGia),tongVon,b.ghi_chu||null,b.ngay||new Date().toISOString().slice(0,10),id),
        env.DB.prepare("DELETE FROM chi_tiet_bao_gia WHERE bao_gia_id=?").bind(id)
      ];
      statements.push(...items.map(item => env.DB.prepare(
        "INSERT INTO chi_tiet_bao_gia(bao_gia_id,san_pham_id,ten_hang,so_luong,gia_von,gia_ban,bao_hanh_thang,danh_muc,ngoai_hinh,thong_so) VALUES(?,?,?,?,?,?,?,?,?,?)"
      ).bind(id,item.san_pham_id||null,item.ten_hang,laySo(item.so_luong,1),laySo(item.gia_von),laySo(item.gia_ban),laySo(item.bao_hanh_thang),item.danh_muc||null,item.ngoai_hinh||null,item.thong_so||null)));
      await env.DB.batch(statements);
      return json({ da_cap_nhat: true });
    }
  }

  if (path === "/api/bao-hanh") {
    if (method === "GET") {
      const q = url.searchParams.get("q") || "";
      const rows = await env.DB.prepare(
        `SELECT b.*,s.ten AS ten_san_pham,l.ma_ca_the,l.so_seri,k.ho_ten AS ten_khach,k.dien_thoai
         FROM bao_hanh b LEFT JOIN san_pham s ON s.id=b.san_pham_id
         LEFT JOIN linh_kien l ON l.id=b.linh_kien_id
         LEFT JOIN khach_hang k ON k.id=b.khach_hang_id
         LEFT JOIN don_hang d ON d.id=b.don_hang_id
         WHERE b.ma LIKE ? OR d.ma LIKE ? OR l.ma_ca_the LIKE ? OR l.so_seri LIKE ? OR k.dien_thoai LIKE ? OR k.ho_ten LIKE ?
         ORDER BY b.id DESC LIMIT 100`
      ).bind(`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`).all();
      return json(rows.results || [], 200, headers);
    }
  }

  if (path.startsWith("/api/bao-hanh/")) {
    const id = Number(path.split("/").pop());
    if (method === "GET") {
      const row = await env.DB.prepare("SELECT * FROM bao_hanh WHERE id=?").bind(id).first();
      if (!row) return loi("Không tìm thấy phiếu bảo hành.", 404);
      const lichSu = await env.DB.prepare("SELECT * FROM lich_su_bao_hanh WHERE bao_hanh_id=? ORDER BY id DESC").bind(id).all();
      const images = await env.DB.prepare("SELECT * FROM hinh_anh WHERE bao_hanh_id=? ORDER BY id DESC").bind(id).all();
      return json({ ...row, lich_su: lichSu.results || [], hinh_anh: images.results || [] });
    }
    if (method === "PATCH" || method === "PUT") {
      const b = await request.json();
      const trangThaiHopLe = ["Chờ tiếp nhận","Đã tiếp nhận","Đang kiểm tra","Đang xử lý","Đã sửa chữa","Đã đổi linh kiện","Hoàn thành","Từ chối bảo hành"];
      if (!trangThaiHopLe.includes(b.trang_thai || "Đã tiếp nhận")) return loi("Trạng thái bảo hành không hợp lệ.", 400);
      const current = await env.DB.prepare("SELECT id FROM bao_hanh WHERE id=?").bind(id).first();
      if (!current) return loi("Không tìm thấy phiếu bảo hành.", 404);
      await env.DB.prepare("UPDATE bao_hanh SET trang_thai=?,loi=?,ket_qua=?,ngay_cap_nhat=datetime('now') WHERE id=?")
        .bind(b.trang_thai || "Đã tiếp nhận", b.loi || null, b.ket_qua || null, id).run();
      await env.DB.prepare("INSERT INTO lich_su_bao_hanh(bao_hanh_id,trang_thai,ghi_chu) VALUES(?,?,?)")
        .bind(id, b.trang_thai || "Đã tiếp nhận", b.ghi_chu || b.ket_qua || null).run();
      return json({ da_cap_nhat: true });
    }
  }

  if (path === "/api/hinh-anh" && method === "POST") {
    const contentType = request.headers.get("Content-Type") || "";
    if (!["image/jpeg","image/png","image/webp"].includes(contentType)) return loi("Chỉ cho phép JPEG, PNG hoặc WebP.", 415);
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > 5 * 1024 * 1024) return loi("Ảnh vượt quá 5 MB.", 413);
    const data = new Uint8Array(bytes);
    const hopLe = contentType === "image/jpeg"
      ? data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff
      : contentType === "image/png"
        ? data.length >= 8 && data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47
        : data.length >= 12 && String.fromCharCode(...data.slice(0,4)) === "RIFF" && String.fromCharCode(...data.slice(8,12)) === "WEBP";
    if (!hopLe) return loi("Nội dung ảnh không đúng định dạng khai báo.", 415);
    const prefix = url.searchParams.get("loai") === "bao-hanh" ? "bao-hanh" :
      url.searchParams.get("loai") === "nhap-hang" ? "nhap-hang" : "san-pham";
    const ext = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
    const key = `${prefix}/${crypto.randomUUID()}.${ext}`;
    await env.IMAGES.put(key, bytes, { httpMetadata: { contentType } });
    const sanPhamId = url.searchParams.get("san_pham_id");
    const baoHanhId = url.searchParams.get("bao_hanh_id");
    let savedImage;
    try {
      if (sanPhamId && !await env.DB.prepare("SELECT id FROM san_pham WHERE id=?").bind(Number(sanPhamId)).first()) {
        await env.IMAGES.delete(key);
        return loi("Không tìm thấy sản phẩm để gắn ảnh.", 404);
      }
      if (baoHanhId && !await env.DB.prepare("SELECT id FROM bao_hanh WHERE id=?").bind(Number(baoHanhId)).first()) {
        await env.IMAGES.delete(key);
        return loi("Không tìm thấy phiếu bảo hành để gắn ảnh.", 404);
      }
      savedImage = await env.DB.prepare("INSERT INTO hinh_anh(san_pham_id,bao_hanh_id,object_key,loai,noi_luu,kich_thuoc) VALUES(?,?,?,?,?,?)")
        .bind(sanPhamId ? Number(sanPhamId) : null, baoHanhId ? Number(baoHanhId) : null, key, prefix, "r2", bytes.byteLength).run();
    } catch (error) {
      await env.IMAGES.delete(key);
      throw error;
    }
    return json({ id:savedImage.meta.last_row_id, object_key: key, url: `/api/hinh-anh/${encodeURIComponent(key)}` }, 201);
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
    if (url.searchParams.get("anh_tam") === "1" && (image.san_pham_id || image.bao_hanh_id)) {
      return loi("Ảnh đã được gắn với hồ sơ; không thể dọn như ảnh tạm.", 409);
    }
    await env.DB.prepare("DELETE FROM hinh_anh WHERE id=?").bind(id).run();
    await env.IMAGES.delete(image.object_key);
    return json({ da_xoa: true });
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
      return await handle(request, env);
    } catch (error) {
      console.error(error);
      return loi("Đã xảy ra lỗi máy chủ. Vui lòng thử lại.", 500);
    }
  }
};
