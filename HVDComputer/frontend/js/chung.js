(function(){
  const menu=[
    ["tong-quan.html","Tổng quan","M3 10.5 12 3l9 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5z M9 21v-9h6v9"],
    ["san-pham.html","Sản phẩm","M6 3.75h12a2.25 2.25 0 0 1 2.25 2.25v12A2.25 2.25 0 0 1 18 20.25H6A2.25 2.25 0 0 1 3.75 18V6A2.25 2.25 0 0 1 6 3.75z M8 8h8 M8 12h8 M8 16h5"],
    ["danh-muc.html","Danh mục","M4 5.5h16 M4 12h16 M4 18.5h16 M7 5.5h.01 M7 12h.01 M7 18.5h.01"],
    ["nhap-hang.html","Nhập hàng","M12 3v12 M7 10l5 5 5-5 M4 20h16"],
    ["ban-hang.html","Bán hàng","M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 8H6 M10 21h.01 M18 21h.01"],
    ["bao-gia.html","Báo giá Build PC","M6 3.75h12A2.25 2.25 0 0 1 20.25 6v12A2.25 2.25 0 0 1 18 20.25H6A2.25 2.25 0 0 1 3.75 18V6A2.25 2.25 0 0 1 6 3.75z M8 8h8 M8 12h5 M8 16h8"],
    ["bao-hanh.html","Kiểm tra bảo hành","M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M9 12l2 2 4-4"],
    ["khach-hang.html","Khách hàng","M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75"]
  ];
  const cleanPath=path=>path.replace(/\.html$/i,"").replace(/\/+$/,"")||"/";
  const nhanTrangThai={
    hoan_thanh:"Hoàn thành",hoan_tien_mot_phan:"Hoàn tiền một phần",cho_xu_ly:"Chờ xử lý",dang_xu_ly:"Đang xử lý",da_huy:"Đã hủy",
    dang_ban:"Đang bán",ngung_ban:"Ngừng bán",san_sang:"Trong kho",da_ban:"Đã bán",
    con_hang:"Còn hàng",het_hang:"Hết hàng",con_han:"Còn hạn",het_han:"Hết hạn",
    tien_mat:"Tiền mặt",chuyen_khoan:"Chuyển khoản",luu:"Đã lưu",da_chuyen:"Đã chuyển thành đơn",
    dang_su_dung:"Đang sử dụng",ngung_su_dung:"Ngừng sử dụng",moi:"Hàng mới",cu:"Hàng cũ",hon_hop:"Hỗn hợp",
    nhap:"Nhập hàng",ban:"Bán hàng",doi_tra:"Đổi trả",dieu_chinh:"Điều chỉnh tồn",
    "Cho tiep nhan":"Chờ tiếp nhận","Chờ tiếp nhận":"Chờ tiếp nhận","Đã tiếp nhận":"Đã tiếp nhận",
    "Đang kiểm tra":"Đang kiểm tra","Đang xử lý":"Đang xử lý","Đã sửa chữa":"Đã sửa chữa",
    "Đã đổi linh kiện":"Đã đổi linh kiện","Hoàn thành":"Hoàn thành","Từ chối bảo hành":"Từ chối bảo hành"
  };
  const giaTriChuaNhan = new Set();
  window.HVD_CHUNG={
    menu,
    esc(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))},
    nhanTrangThai(value){
      if(value==null||value==="")return "Chưa xác định";
      if(Object.hasOwn(nhanTrangThai,value))return nhanTrangThai[value];
      if(!giaTriChuaNhan.has(value)){giaTriChuaNhan.add(value);console.error("Chưa ánh xạ nhãn hiển thị:",value)}
      return "Chưa xác định";
    },
    thongBao(text,loi=false){const e=document.createElement("div");e.className="thong-bao"+(loi?" loi":"");e.textContent=text;document.body.appendChild(e);setTimeout(()=>e.remove(),3500)},
    tien(n){return new Intl.NumberFormat("vi-VN",{maximumFractionDigits:0}).format(Number(n||0))+" đ"},
    ngay(s){if(!s)return "";const d=new Date(s);return isNaN(d)?String(s):d.toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})},
    homNay(){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh"}).format(new Date())},
    khung(tieuDe,noiDung){
      const currentPath=cleanPath(new URL(location.href).pathname);
      const productDetail=currentPath.endsWith("/chi-tiet-san-pham");
      const activePath=productDetail?cleanPath(new URL("san-pham.html",location.href).pathname):currentPath;
      document.body.innerHTML=`<div class="bo-cuc" id="boCuc"><aside class="sidebar"><div class="logo">HVDComputer</div><ul class="menu">${menu.map(([href,label,icon])=>{const active=cleanPath(new URL(href,location.href).pathname)===activePath;return`<li><a class="${active?"active":""}" href="${href}" title="${label}"${active?' aria-current="page"':""}><svg class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icon}"/></svg><span class="menu-label">${label}</span></a></li>`}).join("")}</ul></aside><main class="noi-dung"><header class="thanh-tren"><div><button id="thuGon" class="nut phu" aria-label="Thu gọn menu">☰</button><h1>${tieuDe}</h1></div><div class="tai-khoan"><button id="taiKhoan">Tài khoản ▾</button><div class="thao-tac-kho" id="menuTaiKhoan" hidden><div id="taiKhoanInfo"></div><button id="thongTinCuaHang">Thông tin cửa hàng</button><button id="doiMatKhau">Đổi mật khẩu</button><button id="doiTheme">Sáng/tối</button><button id="dangXuat">Đăng xuất</button></div></div></header>${noiDung}</main></div>`;
      document.querySelector("#taiKhoan").onclick=()=>{document.querySelector("#menuTaiKhoan").hidden=!document.querySelector("#menuTaiKhoan").hidden};
      document.querySelector("#thuGon").onclick=()=>document.querySelector("#boCuc").classList.toggle("thu-gon");
      document.querySelector("#doiTheme").onclick=()=>document.body.classList.toggle("toi");
      document.querySelector("#dangXuat").onclick=async()=>{try{await HVD_API.post("/api/dang-xuat")}catch(e){HVD_CHUNG.thongBao(e.message,true)}location.href="dang-nhap.html"};
      HVD_API.get("/api/tai-khoan").then(x=>{document.querySelector("#taiKhoanInfo").textContent=`${x.ho_ten} · ${x.email}`}).catch(e=>HVD_CHUNG.thongBao(e.message,true));
      document.querySelector("#doiMatKhau").onclick=()=>{const cu=prompt("Mật khẩu hiện tại");const moi=prompt("Mật khẩu mới (ít nhất 12 ký tự)");if(cu&&moi)HVD_API.post("/api/tai-khoan/doi-mat-khau",{mat_khau_cu:cu,mat_khau_moi:moi}).then(()=>HVD_CHUNG.thongBao("Đổi mật khẩu thành công")).catch(e=>HVD_CHUNG.thongBao(e.message,true))}
      document.querySelector("#thongTinCuaHang").onclick=async()=>{
        try{
          const settings=await HVD_API.get("/api/cai-dat");
          const current=Object.fromEntries(settings.map(item=>[item.khoa,item.gia_tri]));
          for(const [key,label] of [["cua_hang_ten","Tên cửa hàng"],["cua_hang_dia_chi","Địa chỉ"],["cua_hang_dien_thoai","Điện thoại"],["cua_hang_lien_he","Thông tin liên hệ"]]){
            const value=prompt(label,current[key]||"");
            if(value===null)return;
            await HVD_API.put("/api/cai-dat",{khoa:key,gia_tri:value});
          }
          HVD_CHUNG.thongBao("Đã lưu thông tin cửa hàng");
        }catch(e){HVD_CHUNG.thongBao(e.message,true)}
      };
    }
  };
})();
