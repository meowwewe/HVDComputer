(function(){
  const menu=[["tong-quan.html","Tổng quan"],["san-pham.html","Sản phẩm"],["danh-muc.html","Danh mục"],["nhap-hang.html","Nhập hàng"],["ban-hang.html","Bán hàng"],["bao-gia.html","Báo giá Build Case"],["bao-hanh.html","Kiểm tra bảo hành"],["khach-hang.html","Khách hàng"]];
  window.HVD_CHUNG={
    menu,
    esc(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))},
    thongBao(text,loi=false){const e=document.createElement("div");e.className="thong-bao"+(loi?" loi":"");e.textContent=text;document.body.appendChild(e);setTimeout(()=>e.remove(),3500)},
    tien(n){return new Intl.NumberFormat("vi-VN",{maximumFractionDigits:0}).format(Number(n||0))+" đ"},
    ngay(s){if(!s)return "";const d=new Date(s);return isNaN(d)?String(s):d.toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})},
    homNay(){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh"}).format(new Date())},
    khung(tieuDe,noiDung){
      const file=location.pathname.split("/").pop();
      document.body.innerHTML=`<div class="bo-cuc" id="boCuc"><aside class="sidebar"><div class="logo">HVDComputer</div><ul class="menu">${menu.map(x=>`<li><a class="${file===x[0]?"active":""}" href="${x[0]}">${x[1]}</a></li>`).join("")}</ul></aside><main class="noi-dung"><header class="thanh-tren"><div><button id="thuGon" class="nut phu" aria-label="Thu gọn menu">☰</button><h1>${tieuDe}</h1></div><div class="tai-khoan"><button id="taiKhoan">Tài khoản ▾</button><div class="thao-tac-kho" id="menuTaiKhoan" hidden><div id="taiKhoanInfo"></div><button id="thongTinCuaHang">Thông tin cửa hàng</button><button id="doiMatKhau">Đổi mật khẩu</button><button id="doiTheme">Sáng/tối</button><button id="dangXuat">Đăng xuất</button></div></div></header>${noiDung}</main></div>`;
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
