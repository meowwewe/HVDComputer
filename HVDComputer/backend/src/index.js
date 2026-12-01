import { json, loi, laySo } from "./tien-ich/phan-hoi.js";
import { bamMatKhau, taoMuoi } from "./bao-mat/mat-khau.js";

const state = new Map();

function corsHeaders(request) {
  const origin = request.headers.get("Origin");
  return origin ? {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin"
  } : {};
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

async function taoMa(db, prefix, table, column) {
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replaceAll("-", "");
  const row = await db.prepare(`SELECT COUNT(*) AS tong FROM ${table}`).first();
  return `${prefix}-${ymd}-${String((row?.tong || 0) + 1).padStart(4, "0")}`;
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
  const headers = corsHeaders(request);

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { ...headers, "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } });
  }
  if (path === "/api/health") return json({ trang_thai: "tot", dich_vu: "HVDComputer API" }, 200, headers);

  if (path === "/api/dang-nhap" && method === "POST") {
    const b = await request.json();
    const row = await env.DB.prepare("SELECT * FROM tai_khoan WHERE lower(email)=lower(?)").bind(String(b.email || "").trim()).first();
    if (!row) return loi("Email hoặc mật khẩu không đúng.", 401);
    const bam = await bamMatKhau(String(b.mat_khau || ""), row.muoi);
    if (bam !== row.mat_khau_bam) return loi("Email hoặc mật khẩu không đúng.", 401);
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
    return json({ da_dang_xuat: true }, 200, { ...headers, "Set-Cookie": `${env.COOKIE_NAME || "hvd_session"}=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0` });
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
    return json({ da_doi: true });
  }

  if (path === "/api/tong-quan" && method === "GET") {
    const [doanhThu, von, ton, don, khach, tonCanhBao, sanPhamMoi, sanPhamCu] = await Promise.all([
      env.DB.prepare("SELECT COALESCE(SUM(tong_thanh_toan),0) tong FROM don_hang WHERE trang_thai='hoan_thanh'").first(),
      env.DB.prepare("SELECT COALESCE(SUM(tong_von),0) tong FROM don_hang WHERE trang_thai='hoan_thanh'").first(),
      env.DB.prepare("SELECT COALESCE(SUM(ton_kho),0) tong FROM san_pham").first(),
      env.DB.prepare("SELECT COUNT(*) tong FROM don_hang").first(),
      env.DB.prepare("SELECT COUNT(*) tong FROM khach_hang").first(),
      env.DB.prepare("SELECT COUNT(*) tong FROM san_pham WHERE ton_kho <= ton_toi_thieu AND trang_thai='dang_ban'").first(),
      env.DB.prepare("SELECT COALESCE(SUM(ton_kho),0) tong FROM san_pham WHERE tinh_trang='moi'").first(),
      env.DB.prepare("SELECT COALESCE(SUM(ton_kho),0) tong FROM san_pham WHERE tinh_trang='cu'").first()
    ]);
    const chart = await env.DB.prepare(
      "SELECT ngay, SUM(tong_thanh_toan) doanh_thu, SUM(loi_nhuan_gop) loi_nhuan FROM don_hang WHERE trang_thai='hoan_thanh' GROUP BY ngay ORDER BY ngay DESC LIMIT 31"
    ).all();
    const banChay = await env.DB.prepare(
      "SELECT s.ten, SUM(c.so_luong) so_luong FROM chi_tiet_don_hang c JOIN san_pham s ON s.id=c.san_pham_id GROUP BY s.id,s.ten ORDER BY so_luong DESC LIMIT 10"
    ).all();
    return json({
      doanh_thu: doanhThu?.tong || 0, gia_von: von?.tong || 0,
      loi_nhuan: (doanhThu?.tong || 0) - (von?.tong || 0),
      ton_kho: ton?.tong || 0, so_don: don?.tong || 0, so_khach: khach?.tong || 0,
      canh_bao_ton: tonCanhBao?.tong || 0, linh_kien_moi: sanPhamMoi?.tong || 0,
      linh_kien_cu: sanPhamCu?.tong || 0, bieu_do: chart.results || [],
      ban_chay: banChay.results || []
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
        await env.DB.prepare("INSERT INTO danh_muc(ten,thu_tu,trang_thai) VALUES(?,?,?)")
          .bind(b.ten.trim(), laySo(b.thu_tu), b.trang_thai || "dang_su_dung").run();
        return json({ da_tao: true }, 201);
      } catch (e) { return loi("Danh mục đã tồn tại hoặc dữ liệu không hợp lệ.", 409); }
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

  if (path === "/api/san-pham") {
    if (method === "GET") {
      const q = url.searchParams.get("q") || "";
      const tinhTrang = url.searchParams.get("tinh_trang");
      const danhMuc = url.searchParams.get("danh_muc_id");
      const page = Math.max(1, laySo(url.searchParams.get("trang"), 1));
      const size = Math.min(100, Math.max(1, laySo(url.searchParams.get("kich_thuoc"), 20)));
      let sql = "SELECT s.*,d.ten AS danh_muc FROM san_pham s LEFT JOIN danh_muc d ON d.id=s.danh_muc_id WHERE (s.ten LIKE ? OR s.ma LIKE ?)";
      const vals = [`%${q}%`, `%${q}%`];
      if (tinhTrang) { sql += " AND s.tinh_trang=?"; vals.push(tinhTrang); }
      if (danhMuc) { sql += " AND s.danh_muc_id=?"; vals.push(danhMuc); }
      sql += " ORDER BY s.id DESC LIMIT ? OFFSET ?";
      vals.push(size, (page - 1) * size);
      const rows = await env.DB.prepare(sql).bind(...vals).all();
      const countRow = await env.DB.prepare("SELECT COUNT(*) tong FROM san_pham s WHERE (s.ten LIKE ? OR s.ma LIKE ?)").bind(`%${q}%`, `%${q}%`).first();
      return json(paged(url, rows.results || [], countRow?.tong || 0), 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      if (!b.ten || !b.tinh_trang) return loi("Thiếu tên hoặc tình trạng sản phẩm.", 400);
      const ma = b.ma || await taoMa(env.DB, "SP", "san_pham", "ma");
      try {
        await env.DB.prepare(
          `INSERT INTO san_pham(ma,ten,danh_muc_id,thuong_hieu,tinh_trang,ton_kho,ton_toi_thieu,gia_nhap,gia_ban,bao_hanh_thang,thong_so,ngoai_hinh,ghi_chu,trang_thai)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
        ).bind(ma, b.ten, b.danh_muc_id || null, b.thuong_hieu || null, b.tinh_trang, laySo(b.ton_kho), laySo(b.ton_toi_thieu),
          laySo(b.gia_nhap), laySo(b.gia_ban), laySo(b.bao_hanh_thang), b.thong_so || null, b.ngoai_hinh || null, b.ghi_chu || null, b.trang_thai || "dang_ban").run();
        return json({ da_tao: true, ma }, 201);
      } catch (e) { return loi("Không thể tạo sản phẩm. Mã có thể đã tồn tại.", 409); }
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
      const anh = await env.DB.prepare("SELECT * FROM hinh_anh WHERE san_pham_id=?").bind(id).all();
      const caThe = await env.DB.prepare("SELECT * FROM linh_kien WHERE san_pham_id=? ORDER BY id DESC").bind(id).all();
      const lichSu = await env.DB.prepare("SELECT * FROM lich_su_ton WHERE san_pham_id=? ORDER BY id DESC LIMIT 30").bind(id).all();
      return json({ ...row, hinh_anh: anh.results || [], ca_the: caThe.results || [], lich_su: lichSu.results || [] });
    }
    if (["PUT","PATCH"].includes(method) && parts.length === 3) {
      const b = await request.json();
      await env.DB.prepare(
        `UPDATE san_pham SET ten=?,danh_muc_id=?,thuong_hieu=?,tinh_trang=?,ton_toi_thieu=?,gia_nhap=?,gia_ban=?,
         bao_hanh_thang=?,thong_so=?,ngoai_hinh=?,ghi_chu=?,trang_thai=?,ngay_cap_nhat=datetime('now') WHERE id=?`
      ).bind(b.ten, b.danh_muc_id || null, b.thuong_hieu || null, b.tinh_trang, laySo(b.ton_toi_thieu),
        laySo(b.gia_nhap), laySo(b.gia_ban), laySo(b.bao_hanh_thang), b.thong_so || null,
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
      const ma = b.ma || await taoMa(env.DB, "KH", "khach_hang", "ma");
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
      const rows = await env.DB.prepare("SELECT * FROM phieu_nhap ORDER BY id DESC LIMIT 100").all();
      return json(rows.results || [], 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      const items = Array.isArray(b.san_pham) ? b.san_pham : [];
      if (!items.length) return loi("Phiếu nhập phải có ít nhất một linh kiện.", 400);
      const ma = b.ma || await taoMa(env.DB, "PN", "phieu_nhap", "ma");
      const key = `PN_DUP_${b.phieu_id || ma}`;
      if (await env.DB.prepare("SELECT id FROM phieu_nhap WHERE ma=?").bind(ma).first()) return loi("Phiếu nhập trùng yêu cầu.", 409);
      let tong = laySo(b.chi_phi_phat_sinh);
      for (const x of items) tong += laySo(x.so_luong, 1) * laySo(x.don_gia);
      const tx = [
        env.DB.prepare("INSERT INTO phieu_nhap(ma,ngay,loai,nguon_nhap,nguoi_ban,dien_thoai,chi_phi_phat_sinh,tong_tien,thanh_toan,ghi_chu,trang_thai) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
          .bind(ma, b.ngay || new Date().toISOString().slice(0, 10), b.loai || "moi", b.nguon_nhap || null, b.nguoi_ban || null, b.dien_thoai || null, laySo(b.chi_phi_phat_sinh), tong, b.thanh_toan || "tien_mat", b.ghi_chu || null, "hoan_thanh")
      ];
      const phieu = await env.DB.prepare("SELECT id FROM phieu_nhap WHERE ma=?").bind(ma).first();
      for (const x of items) {
        const sp = await env.DB.prepare("SELECT * FROM san_pham WHERE id=?").bind(x.san_pham_id).first();
        if (!sp) return loi("Sản phẩm trong phiếu nhập không tồn tại.", 400);
        if (x.so_luong === undefined) x.so_luong = 1;
      }
      const result = await env.DB.batch(tx);
      const phieuMoi = await env.DB.prepare("SELECT id FROM phieu_nhap WHERE ma=?").bind(ma).first();
      const detail = [];
      for (const x of items) {
        const soLuong = laySo(x.so_luong, 1);
        const donGia = laySo(x.don_gia);
        const thanhTien = soLuong * donGia;
        detail.push(env.DB.prepare("INSERT INTO chi_tiet_phieu_nhap(phieu_nhap_id,san_pham_id,so_luong,don_gia,thanh_tien) VALUES(?,?,?,?,?)")
          .bind(phieuMoi.id, x.san_pham_id, soLuong, donGia, thanhTien));
        detail.push(env.DB.prepare("UPDATE san_pham SET ton_kho=ton_kho+?,gia_nhap=?,ngay_cap_nhat=datetime('now') WHERE id=?")
          .bind(soLuong, donGia, x.san_pham_id));
        detail.push(env.DB.prepare("INSERT INTO lich_su_ton(san_pham_id,loai,so_luong,ton_sau,ma_chung_tu,ghi_chu) VALUES(?, 'nhap', ?, (SELECT ton_kho FROM san_pham WHERE id=?), ?, 'Phiếu nhập hàng')")
          .bind(x.san_pham_id, soLuong, x.san_pham_id, ma));
      }
      await env.DB.batch(detail);
      return json({ da_tao: true, ma, tong }, 201);
    }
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
      let tongVon = 0, tongThanhToan = 0;
      for (const x of items) {
        const sp = await env.DB.prepare("SELECT * FROM san_pham WHERE id=?").bind(x.san_pham_id).first();
        if (!sp) return loi("Sản phẩm không tồn tại.", 400);
        const sl = laySo(x.so_luong, 1);
        if (sl < 1 || sp.ton_kho < sl) return loi(`Không đủ tồn kho cho ${sp.ten}.`, 409);
        if (x.linh_kien_id) {
          const lk = await env.DB.prepare("SELECT * FROM linh_kien WHERE id=? AND san_pham_id=? AND trang_thai='san_sang'").bind(x.linh_kien_id, x.san_pham_id).first();
          if (!lk) return loi("Mã cá thể/sê-ri không còn khả dụng.", 409);
        }
        const giaVon = x.gia_von_luc_ban === undefined ? sp.gia_nhap : laySo(x.gia_von_luc_ban);
        const giaBan = x.gia_ban_luc_ban === undefined ? sp.gia_ban : laySo(x.gia_ban_luc_ban);
        const giam = laySo(x.giam_gia);
        tongVon += giaVon * sl;
        tongThanhToan += giaBan * sl - giam;
      }
      tongThanhToan = Math.max(0, tongThanhToan - laySo(b.giam_gia));
      const ma = b.ma || await taoMa(env.DB, "DH", "don_hang", "ma");
      if (await env.DB.prepare("SELECT id FROM don_hang WHERE ma=?").bind(ma).first()) return loi("Đơn bán trùng yêu cầu.", 409);
      const loiNhuan = tongThanhToan - tongVon;
      await env.DB.prepare(
        "INSERT INTO don_hang(ma,ngay,khach_hang_id,giam_gia,tong_thanh_toan,tong_von,loi_nhuan_gop,phuong_thuc,ghi_chu,trang_thai) VALUES(?,?,?,?,?,?,?,?,?,?)"
      ).bind(ma, b.ngay || new Date().toISOString().slice(0, 10), b.khach_hang_id || null, laySo(b.giam_gia),
        tongThanhToan, tongVon, loiNhuan, b.phuong_thuc || "tien_mat", b.ghi_chu || null, "hoan_thanh").run();
      const don = await env.DB.prepare("SELECT id FROM don_hang WHERE ma=?").bind(ma).first();
      const batch = [];
      for (const x of items) {
        const sp = await env.DB.prepare("SELECT * FROM san_pham WHERE id=?").bind(x.san_pham_id).first();
        const sl = laySo(x.so_luong, 1);
        const giaVon = x.gia_von_luc_ban === undefined ? sp.gia_nhap : laySo(x.gia_von_luc_ban);
        const giaBan = x.gia_ban_luc_ban === undefined ? sp.gia_ban : laySo(x.gia_ban_luc_ban);
        const giam = laySo(x.giam_gia);
        batch.push(env.DB.prepare(
          "INSERT INTO chi_tiet_don_hang(don_hang_id,san_pham_id,linh_kien_id,so_luong,gia_von_luc_ban,gia_ban_luc_ban,giam_gia,thanh_tien,bao_hanh_thang) VALUES(?,?,?,?,?,?,?,?,?)"
        ).bind(don.id, sp.id, x.linh_kien_id || null, sl, giaVon, giaBan, giam, giaBan * sl - giam, laySo(sp.bao_hanh_thang)));
        batch.push(env.DB.prepare("UPDATE san_pham SET ton_kho=ton_kho-?,ngay_cap_nhat=datetime('now') WHERE id=? AND ton_kho>=?")
          .bind(sl, sp.id, sl));
        batch.push(env.DB.prepare("INSERT INTO lich_su_ton(san_pham_id,linh_kien_id,loai,so_luong,ton_sau,ma_chung_tu,ghi_chu) VALUES(? ,?, 'ban', ?, (SELECT ton_kho FROM san_pham WHERE id=?), ?, 'Xuất bán')")
          .bind(sp.id, x.linh_kien_id || null, sl, sp.id, ma));
        if (x.linh_kien_id) batch.push(env.DB.prepare("UPDATE linh_kien SET trang_thai='da_ban' WHERE id=? AND trang_thai='san_sang'").bind(x.linh_kien_id));
        if (sp.bao_hanh_thang > 0) {
          const maBH = `BH-${ma}-${sp.id}-${x.linh_kien_id || "LO"}`;
          const ngayHet = new Date(`${b.ngay || new Date().toISOString().slice(0, 10)}T12:00:00+07:00`);
          ngayHet.setMonth(ngayHet.getMonth() + sp.bao_hanh_thang);
          batch.push(env.DB.prepare(
            "INSERT INTO bao_hanh(ma,don_hang_id,san_pham_id,linh_kien_id,khach_hang_id,ngay_bat_dau,ngay_het_han,trang_thai) VALUES(?,?,?,?,?,?,?,?)"
          ).bind(maBH, don.id, sp.id, x.linh_kien_id || null, b.khach_hang_id || null, b.ngay || new Date().toISOString().slice(0, 10),
            ngayHet.toISOString().slice(0, 10), "Chờ tiếp nhận"));
        }
      }
      await env.DB.batch(batch);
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

  if (path === "/api/bao-gia") {
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM bao_gia ORDER BY id DESC LIMIT 100").all();
      return json(rows.results || [], 200, headers);
    }
    if (method === "POST") {
      const b = await request.json();
      const items = Array.isArray(b.san_pham) ? b.san_pham : [];
      if (!items.length) return loi("Báo giá phải có ít nhất một linh kiện.", 400);
      let tongTien = laySo(b.phi_lap_rap) + laySo(b.phi_van_chuyen) - laySo(b.giam_gia);
      let tongVon = 0;
      for (const x of items) {
        const giaVon = laySo(x.gia_von);
        const giaBan = laySo(x.gia_ban);
        const sl = laySo(x.so_luong, 1);
        tongVon += giaVon * sl;
        tongTien += giaBan * sl;
      }
      tongTien = Math.max(0, tongTien);
      const ma = b.ma || await taoMa(env.DB, "BG", "bao_gia", "ma");
      await env.DB.prepare(
        "INSERT INTO bao_gia(ma,ngay,khach_hang_id,ten_khach,dien_thoai,phi_lap_rap,phi_van_chuyen,giam_gia,tong_tien,tong_von,ghi_chu,trang_thai) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)"
      ).bind(ma, b.ngay || new Date().toISOString().slice(0, 10), b.khach_hang_id || null, b.ten_khach || null, b.dien_thoai || null,
        laySo(b.phi_lap_rap), laySo(b.phi_van_chuyen), laySo(b.giam_gia), tongTien, tongVon, b.ghi_chu || null, b.trang_thai || "luu").run();
      const bg = await env.DB.prepare("SELECT id FROM bao_gia WHERE ma=?").bind(ma).first();
      const batch = items.map(x => env.DB.prepare(
        "INSERT INTO chi_tiet_bao_gia(bao_gia_id,san_pham_id,ten_hang,so_luong,gia_von,gia_ban,bao_hanh_thang,danh_muc,ngoai_hinh,thong_so) VALUES(?,?,?,?,?,?,?,?,?,?)"
      ).bind(bg.id, x.san_pham_id || null, x.ten_hang, laySo(x.so_luong, 1), laySo(x.gia_von), laySo(x.gia_ban), laySo(x.bao_hanh_thang), x.danh_muc || null, x.ngoai_hinh || null, x.thong_so || null));
      await env.DB.batch(batch);
      return json({ da_tao: true, ma, tong_tien: tongTien, tong_von: tongVon }, 201);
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
         WHERE b.ma LIKE ? OR l.ma_ca_the LIKE ? OR l.so_seri LIKE ? OR k.dien_thoai LIKE ? OR k.ho_ten LIKE ?
         ORDER BY b.id DESC LIMIT 100`
      ).bind(`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`).all();
      return json(rows.results || [], 200, headers);
    }
  }

  if (path.startsWith("/api/bao-hanh/")) {
    const id = Number(path.split("/").pop());
    if (method === "GET") {
      const row = await env.DB.prepare("SELECT * FROM bao_hanh WHERE id=?").bind(id).first();
      if (!row) return loi("Không tìm thấy phiếu bảo hành.", 404);
      const lichSu = await env.DB.prepare("SELECT * FROM lich_su_bao_hanh WHERE bao_hanh_id=? ORDER BY id DESC").bind(id).all();
      return json({ ...row, lich_su: lichSu.results || [] });
    }
    if (method === "PATCH" || method === "PUT") {
      const b = await request.json();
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
    const prefix = url.searchParams.get("loai") === "bao-hanh" ? "bao-hanh" :
      url.searchParams.get("loai") === "nhap-hang" ? "nhap-hang" : "san-pham";
    const ext = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
    const key = `${prefix}/${crypto.randomUUID()}.${ext}`;
    await env.IMAGES.put(key, bytes, { httpMetadata: { contentType } });
    const sanPhamId = url.searchParams.get("san_pham_id");
    await env.DB.prepare("INSERT INTO hinh_anh(san_pham_id,object_key,loai,noi_luu,kich_thuoc) VALUES(?,?,?,?,?)")
      .bind(sanPhamId ? Number(sanPhamId) : null, key, prefix, "r2", bytes.byteLength).run();
    return json({ object_key: key, url: `/api/hinh-anh/${encodeURIComponent(key)}` }, 201);
  }

  if (path.startsWith("/api/hinh-anh/") && method === "GET") {
    const key = decodeURIComponent(path.slice("/api/hinh-anh/".length));
    const object = await env.IMAGES.get(key);
    if (!object) return loi("Không tìm thấy ảnh.", 404);
    return new Response(object.body, { headers: { "Content-Type": object.httpMetadata?.contentType || "application/octet-stream", "Cache-Control": "private, max-age=300", ...headers } });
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
