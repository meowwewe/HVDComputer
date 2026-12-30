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
    hoan_thanh:"Hoàn thành",hoan_tien:"Hoàn tiền",da_hoan_tien:"Đã hoàn tiền","Trả hàng":"Trả hàng",hoan_tien_mot_phan:"Hoàn tiền một phần",cho_xu_ly:"Chờ xử lý",dang_xu_ly:"Đang xử lý",dang_kiem_tra:"Đang kiểm tra",da_huy:"Đã hủy",
    dang_ban:"Đang bán",ngung_ban:"Ngừng bán",san_sang:"Trong kho",da_ban:"Đã bán",
    dang_ve:"Hàng đang về",da_nhan_mot_phan:"Đã nhận một phần",da_nhap_du:"Đã nhập đủ",
    con_hang:"Còn hàng",het_hang:"Hết hàng",con_han:"Còn hạn",het_han:"Hết hạn",
    tien_mat:"Tiền mặt",chuyen_khoan:"Chuyển khoản",luu:"Đã lưu",da_chuyen:"Đã chuyển thành đơn",
    dang_su_dung:"Đang sử dụng",ngung_su_dung:"Ngừng sử dụng",moi:"Hàng mới",con_bhh:"Hàng lướt",cu:"Hàng cũ",hon_hop:"Hỗn hợp",
    nhap:"Nhập hàng",ban:"Bán hàng",doi_tra:"Đổi trả",dieu_chinh:"Điều chỉnh tồn",
    "Cho tiep nhan":"Chờ tiếp nhận","cho_tiep_nhan":"Chờ tiếp nhận","Chờ tiếp nhận":"Chờ tiếp nhận","Đã tiếp nhận":"Đã tiếp nhận",
    "Đang kiểm tra":"Đang kiểm tra","Đang xử lý":"Đang xử lý","Đã sửa chữa":"Đã sửa chữa",
    "Đã đổi linh kiện":"Đã đổi linh kiện","Hoàn thành":"Hoàn thành","Từ chối bảo hành":"Từ chối bảo hành",
    tu_choi_bao_hanh:"Từ chối bảo hành",da_sua_chua:"Đã sửa chữa",da_doi_linh_kien:"Đã đổi linh kiện"
  };
  const giaTriChuaNhan = new Set();
  const dinhDangTien=new Intl.NumberFormat("vi-VN",{maximumFractionDigits:0});
  function soTien(value){
    if(value===null||value===undefined||String(value).trim()==="")return 0;
    const text=String(value).trim();
    const digits=/^\d+$/.test(text)?text:/^\d{1,3}(?:\.\d{3})+$/.test(text)?text.replace(/\./g,""):null;
    if(digits===null)return NaN;
    const amount=Number(digits);
    return Number.isSafeInteger(amount)?amount:NaN;
  }
  function dinhDangOInputTien(input){
    const raw=String(input.value??""),start=input.selectionStart,end=input.selectionEnd;
    if(raw.includes("-")){
      input.value="";
      input.setCustomValidity("Chỉ chấp nhận số nguyên không âm.");
      input.setAttribute("aria-invalid","true");
      if(start!==null)input.setSelectionRange(0,0);
      return;
    }
    const rawDigits=raw.replace(/\D/g,""),digits=rawDigits.replace(/^0+(?=\d)/,"");
    if(!digits){
      input.value="";
      input.setCustomValidity("");
      input.removeAttribute("aria-invalid");
      if(start!==null)input.setSelectionRange(0,0);
      return;
    }
    const amount=Number(digits);
    if(!Number.isSafeInteger(amount)){
      input.setCustomValidity("Giá trị phải là số nguyên không âm trong giới hạn hỗ trợ.");
      input.setAttribute("aria-invalid","true");
      return;
    }
    input.setCustomValidity("");
    input.removeAttribute("aria-invalid");
    const formatted=dinhDangTien.format(amount);
    const removedLeading=rawDigits.length-digits.length;
    const positionAfter=(digitCount)=>{
      if(digitCount<=0)return 0;
      let seen=0;
      for(let index=0;index<formatted.length;index++){
        if(/\d/.test(formatted[index])&&++seen>=digitCount)return index+1;
      }
      return formatted.length;
    };
    input.value=formatted;
    if(start!==null){
      const startDigits=raw.slice(0,start).replace(/\D/g,"").length;
      const endDigits=raw.slice(0,end).replace(/\D/g,"").length;
      input.setSelectionRange(
        positionAfter(Math.max(0,startDigits-removedLeading)),
        positionAfter(Math.max(0,endDigits-removedLeading))
      );
    }
  }
  window.HVD_CHUNG={
    menu,
    esc(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))},
    nhanTrangThai(value){
      if(value==null||value==="")return "Chưa xác định";
      if(Object.hasOwn(nhanTrangThai,value))return nhanTrangThai[value];
      if(!giaTriChuaNhan.has(value)){giaTriChuaNhan.add(value);console.error("Chưa ánh xạ nhãn hiển thị:",value)}
      return "Chưa xác định";
    },
    nhanTrangThaiClass(value){
      const state=String(value??"").toLowerCase();
      if(["hoan_thanh","da_chuyen","dang_ban","con_han","san_sang","con_hang","da_nhap_du"].includes(state)||state==="đã tiếp nhận"||state==="đã sửa chữa"||state==="đã đổi linh kiện")return"nhan-hoan-thanh";
      if(["hoan_tien","hoan_tien_mot_phan","cho_xu_ly","dang_xu_ly","dang_kiem_tra","cho_tiep_nhan","ton_thap","ton_duoi_muc","ngung_su_dung","dang_ve","da_nhan_mot_phan"].includes(state)||state==="đang kiểm tra")return"nhan-cho-xu-ly";
      if(["da_huy","ngung_ban","het_han","het_hang","tu_choi_bao_hanh"].includes(state)||state==="từ chối bảo hành")return"nhan-loi";
      if(state==="moi")return"nhan-moi";
      if(state==="con_bhh")return"nhan-hang-luot";
      if(state==="cu")return"nhan-cu";
      return"";
    },
    thongBao(text,loi=false){
      const e=document.createElement("div");
      e.className="thong-bao"+(loi?" loi":"");
      e.setAttribute("role",loi?"alert":"status");
      e.textContent=text;
      document.body.appendChild(e);
      setTimeout(()=>e.remove(),3500);
    },
    dinhDangSoTien(n){return dinhDangTien.format(Number(n||0))},
    soTien,
    dinhDangOInputTien,
    ganTien(input,value){
      input.value=value===null||value===undefined||value===""?"":String(value);
      dinhDangOInputTien(input);
    },
    bindTien(root=document){
      root.querySelectorAll("[data-tien]").forEach(input=>{
        if(input.dataset.tienDaGan)return;
        input.dataset.tienDaGan="true";
        input.addEventListener("input",()=>dinhDangOInputTien(input));
        dinhDangOInputTien(input);
      });
    },
    tien(n){return this.dinhDangSoTien(n)+" đ"},
    ngay(s){if(!s)return "";const d=new Date(s);return isNaN(d)?String(s):d.toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})},
    homNay(){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh"}).format(new Date())},
    khung(tieuDe,noiDung){
      const currentPath=cleanPath(new URL(location.href).pathname);
      const productDetail=currentPath.endsWith("/chi-tiet-san-pham");
      const activePath=productDetail?cleanPath(new URL("san-pham.html",location.href).pathname):currentPath;
      const safeTitle=window.HVD_CHUNG.esc(tieuDe);
      const readPreference=(key,fallback)=>{
        try{return localStorage.getItem(key)??fallback}
        catch(error){console.warn("Không đọc được tùy chọn giao diện.",error);return fallback}
      };
      const writePreference=(key,value)=>{
        try{localStorage.setItem(key,value)}
        catch(error){console.warn("Không lưu được tùy chọn giao diện.",error)}
      };
      const shell=document.createElement("div");
      shell.className="bo-cuc";
      shell.id="boCuc";
      if(readPreference("hvd-sidebar","") === "thu-gon")shell.classList.add("thu-gon");
      document.body.classList.toggle("toi",readPreference("hvd-theme","sang")==="toi");
      shell.innerHTML=`<aside class="sidebar" id="sidebar" aria-label="Điều hướng chính">
        <div class="logo"><img class="logo-image" src="assets/images/logo-hvdcomputer.png" alt="HVDComputer"><span class="logo-text">HVDComputer</span></div>
        <ul class="menu">${menu.map(([href,label,icon])=>{const active=cleanPath(new URL(href,location.href).pathname)===activePath;return`<li><a class="${active?"active":""}" href="${href}" title="${label}"${active?' aria-current="page"':""}><svg class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icon}"/></svg><span class="menu-label">${label}</span></a></li>`}).join("")}</ul>
      </aside>
      <button class="drawer-overlay" id="drawerOverlay" type="button" aria-label="Đóng menu điều hướng" hidden></button>
      <main class="noi-dung"><header class="thanh-tren">
        <div class="tieu-de-trang"><button id="thuGon" class="nut phu icon-button" type="button" aria-label="Thu gọn menu" title="Thu gọn menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button><div class="duong-dan-trang"><nav aria-label="Đường dẫn">HVDComputer <span aria-hidden="true">/</span> ${safeTitle}</nav><h1>${safeTitle}</h1></div></div>
        <div class="tien-ich-header"><button id="doiTheme" class="nut phu icon-button" type="button" aria-label="Chuyển sang giao diện tối" title="Chuyển sáng/tối"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z"/></svg></button><div class="tai-khoan"><button id="taiKhoan" type="button" aria-expanded="false" aria-controls="menuTaiKhoan"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/></svg><span>Tài khoản</span><span aria-hidden="true">▾</span></button><div class="thao-tac-kho" id="menuTaiKhoan" hidden><div id="taiKhoanInfo" class="tai-khoan-info">Đang tải tài khoản…</div><button id="thongTinCuaHang" type="button">Thông tin cửa hàng</button><button id="doiMatKhau" type="button">Đổi mật khẩu</button><button id="dangXuat" type="button">Đăng xuất</button></div></div></div>
      </header>${noiDung}</main>`;
      document.body.replaceChildren(shell);
      const layout=document.querySelector("#boCuc");
      const sidebar=document.querySelector("#sidebar");
      const overlay=document.querySelector("#drawerOverlay");
      const accountButton=document.querySelector("#taiKhoan");
      const accountMenu=document.querySelector("#menuTaiKhoan");
      const isMobile=()=>window.matchMedia("(max-width: 767px)").matches;
      const closeDrawer=()=>{
        layout.classList.remove("drawer-mo");
        overlay.hidden=true;
        document.body.classList.remove("drawer-mo");
      };
      document.querySelector("#taiKhoan").onclick=()=>{
        accountMenu.hidden=!accountMenu.hidden;
        accountButton.setAttribute("aria-expanded",String(!accountMenu.hidden));
      };
      document.querySelector("#thuGon").onclick=()=>{
        if(isMobile()){
          layout.classList.toggle("drawer-mo");
          overlay.hidden=!layout.classList.contains("drawer-mo");
          document.body.classList.toggle("drawer-mo",!overlay.hidden);
          return;
        }
        layout.classList.toggle("thu-gon");
        writePreference("hvd-sidebar",layout.classList.contains("thu-gon")?"thu-gon":"mo-rong");
      };
      overlay.onclick=closeDrawer;
      sidebar.querySelectorAll(".menu a").forEach(link=>link.addEventListener("click",closeDrawer));
      document.addEventListener("keydown",event=>{
        if(event.key==="Escape"){
          closeDrawer();
          accountMenu.hidden=true;
          accountButton.setAttribute("aria-expanded","false");
        }
      });
      document.addEventListener("click",event=>{
        if(!event.target.closest(".tai-khoan")){
          accountMenu.hidden=true;
          accountButton.setAttribute("aria-expanded","false");
        }
      });
      document.querySelector("#doiTheme").onclick=event=>{
        const dark=document.body.classList.toggle("toi");
        writePreference("hvd-theme",dark?"toi":"sang");
        event.currentTarget.setAttribute("aria-label",dark?"Chuyển sang giao diện sáng":"Chuyển sang giao diện tối");
        window.dispatchEvent(new Event("hvd:themechange"));
      };
      document.querySelector("#dangXuat").onclick=async()=>{
        try{await HVD_API.post("/api/dang-xuat")}
        catch(error){HVD_CHUNG.thongBao(error.message,true)}
        location.href="dang-nhap.html";
      };
      HVD_API.get("/api/tai-khoan").then(account=>{
        document.querySelector("#taiKhoanInfo").textContent=`${account.ho_ten} · ${account.email}`;
      }).catch(error=>HVD_CHUNG.thongBao(error.message,true));
      document.querySelector("#doiMatKhau").onclick=()=>{
        const cu=prompt("Mật khẩu hiện tại");
        const moi=prompt("Mật khẩu mới (ít nhất 12 ký tự)");
        if(cu&&moi)HVD_API.post("/api/tai-khoan/doi-mat-khau",{mat_khau_cu:cu,mat_khau_moi:moi}).then(()=>HVD_CHUNG.thongBao("Đổi mật khẩu thành công")).catch(error=>HVD_CHUNG.thongBao(error.message,true));
      };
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
        }catch(error){HVD_CHUNG.thongBao(error.message,true)}
      };
    }
  };
})();
