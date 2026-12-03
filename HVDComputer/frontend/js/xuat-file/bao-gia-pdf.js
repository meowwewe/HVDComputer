(function(){
  const mauXanh="#2563EB",mauChu="#172033",mauVien="#CBD5E1";

  function kiemTraSoTien(value,label){
    if(!Number.isSafeInteger(value)||value<0)throw new Error(`${label} không hợp lệ.`);
    return value;
  }

  function dinhDangTien(value){
    return `${new Intl.NumberFormat("vi-VN",{maximumFractionDigits:0}).format(value)} đ`;
  }

  function docDataUrl(blob){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(new Error("Không đọc được ảnh để tạo PDF."));
      reader.readAsDataURL(blob);
    });
  }

  async function taiTep(url,credentials="include"){
    const parsed=new URL(url,location.href),apiOrigin=new URL(HVD_CONFIG.apiBase,location.origin).origin;
    if(![location.origin,apiOrigin].includes(parsed.origin))throw new Error("Nguồn ảnh không thuộc HVDComputer.");
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch(parsed.href,{credentials,signal:controller.signal});
      if(!response.ok)throw new Error(`Tải ảnh thất bại (${response.status}).`);
      return await response.blob();
    }finally{clearTimeout(timeout)}
  }

  async function taiLogo(url){
    const blob=await taiTep(url,"same-origin");
    if(blob.type!=="image/png")throw new Error("Logo HVDComputer không đúng định dạng PNG.");
    return docDataUrl(blob);
  }

  async function taiAnhSanPham(url){
    const blob=await taiTep(url);
    if(!["image/jpeg","image/png","image/webp"].includes(blob.type))throw new Error("Ảnh sản phẩm không đúng định dạng hỗ trợ.");
    const objectUrl=URL.createObjectURL(blob),image=new Image();
    try{
      image.src=objectUrl;
      await image.decode();
      const canvas=document.createElement("canvas");
      canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
      const context=canvas.getContext("2d");
      if(!context)throw new Error("Không thể xử lý ảnh sản phẩm.");
      context.drawImage(image,0,0);
      return canvas.toDataURL("image/png");
    }finally{URL.revokeObjectURL(objectUrl)}
  }

  function tenTep(ma){
    const parts=new Intl.DateTimeFormat("en-CA",{
      timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit",
      hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"
    }).formatToParts(new Date()).reduce((result,part)=>{result[part.type]=part.value;return result},{});
    const fallback=`${parts.year}${parts.month}${parts.day}-${parts.hour}${parts.minute}${parts.second}`;
    const code=String(ma||"").replace(/[<>:"/\\|?*\u0000-\u001f]/g,"-").trim()||fallback;
    return`Bao-gia-HVDComputer-${code}.pdf`;
  }

  function hangTong(label,value,total=false){
    const cell={text:dinhDangTien(value),alignment:"right",margin:[5,5,5,5]};
    const title={text:label,alignment:"right",margin:[5,5,5,5]};
    if(total){
      cell.bold=true;cell.color=mauXanh;cell.fontSize=11;cell.fillColor="#EFF6FF";
      title.bold=true;title.color=mauXanh;title.fontSize=11;title.fillColor="#EFF6FF";
    }
    return[title,cell];
  }

  function taoTaiLieu(data,logo,items){
    const store=data.store||{},storeLines=[{text:String(store.name||"HVDComputer"),bold:true,fontSize:13,color:mauChu}];
    for(const detail of Array.isArray(store.details)?store.details:[]){
      if(String(detail||"").trim())storeLines.push({text:String(detail),fontSize:8,color:"#475569"});
    }
    const rows=[[
      {text:"STT",style:"tieuDeBang"},
      {text:"Mã SP",style:"tieuDeBang"},
      {text:"Hình ảnh",style:"tieuDeBang"},
      {text:"Tên sản phẩm",style:"tieuDeBang"},
      {text:"Bảo hành",style:"tieuDeBang"},
      {text:"Số lượng",style:"tieuDeBang"},
      {text:"Đơn giá",style:"tieuDeBang"},
      {text:"Thành tiền",style:"tieuDeBang"}
    ]];
    for(const [index,item] of items.entries()){
      const productName=[{text:String(item.ten||""),style:"tenSanPham"}];
      if(item.thongSo)productName.push({text:String(item.thongSo),style:"chiTietSanPham"});
      if(item.tinhTrang)productName.push({text:String(item.tinhTrang),style:"chiTietSanPham"});
      rows.push([
        {text:String(index+1),alignment:"center"},
        {text:String(item.ma||"—"),alignment:"center",fontSize:7},
        item.anhData?{image:item.anhData,fit:[38,38],alignment:"center",margin:[2,2,2,2]}:
          {text:"Không có ảnh",alignment:"center",fontSize:6,color:"#64748B"},
        {stack:productName},
        {text:`${item.baoHanh} tháng`,alignment:"center"},
        {text:new Intl.NumberFormat("vi-VN").format(item.soLuong),alignment:"center"},
        {text:dinhDangTien(item.donGia),alignment:"right",fontSize:7},
        {text:dinhDangTien(item.soLuong*item.donGia),alignment:"right",fontSize:7}
      ]);
    }

    const tongKet=[hangTong("Tổng tiền linh kiện",data.tongLinhKien)];
    if(data.giamGia)tongKet.push(hangTong("Giảm giá",data.giamGia));
    if(data.phiVanChuyen)tongKet.push(hangTong("Phí vận chuyển",data.phiVanChuyen));
    if(data.phiLapRap)tongKet.push(hangTong("Phí lắp ráp",data.phiLapRap));
    tongKet.push(hangTong("TỔNG TIỀN THANH TOÁN",data.tongThanhToan,true));

    const ghiChu=[
      {text:"Giá bán và tình trạng tồn kho có thể thay đổi tại thời điểm đặt hàng.",style:"ghiChu"},
      ...(String(data.ghiChu||"").trim()?[{text:`Ghi chú báo giá: ${String(data.ghiChu).trim()}`,style:"ghiChu"}]:[])
    ];

    return{
      pageSize:"A4",
      pageOrientation:"portrait",
      pageMargins:[34,30,34,48],
      defaultStyle:{font:"Roboto",fontSize:8,color:mauChu},
      styles:{
        tieuDeBang:{bold:true,fontSize:7,color:"#1E3A8A",fillColor:"#EFF6FF",alignment:"center",margin:[4,6,4,6]},
        tenSanPham:{bold:true,fontSize:8,margin:[0,1,0,2]},
        chiTietSanPham:{fontSize:7,color:"#475569",margin:[0,1,0,1]},
        tieuDeBaoGia:{bold:true,fontSize:16,color:mauXanh,alignment:"center",margin:[0,14,0,8]},
        ghiChu:{fontSize:8,color:"#334155",margin:[0,4,0,0]}
      },
      content:[
        {
          columns:[
            {image:logo,fit:[48,48],width:54},
            {width:"*",stack:storeLines,alignment:"right"}
          ],
          columnGap:10
        },
        {canvas:[{type:"line",x1:0,y1:0,x2:527,y2:0,lineWidth:1,lineColor:mauXanh}],margin:[0,8,0,0]},
        {text:"BẢNG BÁO GIÁ LINH KIỆN MÁY TÍNH",style:"tieuDeBaoGia"},
        {
          columns:[
            {width:"*",stack:[{text:`Mã báo giá: ${String(data.ma||"Bản nháp")}`},{text:`Ngày giờ: ${String(data.ngayGio||"")}`},{text:`Khách hàng: ${String(data.khachHang||"Khách lẻ")}${data.dienThoai?` · ${String(data.dienThoai)}`:""}`}]},
            {width:105,text:"Đơn vị tính: VNĐ",alignment:"right",bold:true}
          ],
          columnGap:10,
          margin:[0,0,0,10]
        },
        {
          table:{headerRows:1,dontBreakRows:true,keepWithHeaderRows:1,widths:[24,48,48,"*",48,42,73,76],body:rows},
          layout:{
            hLineWidth:()=>0.5,vLineWidth:()=>0.5,
            hLineColor:()=>mauVien,vLineColor:()=>mauVien,
            paddingLeft:()=>4,paddingRight:()=>4,paddingTop:()=>5,paddingBottom:()=>5
          }
        },
        {table:{widths:["*",125],body:tongKet},layout:"noBorders",margin:[0,12,0,0]},
        {stack:ghiChu,margin:[0,12,0,0]}
      ],
      footer:(currentPage,pageCount)=>({
        margin:[34,0,34,16],
        stack:[
          {canvas:[{type:"line",x1:0,y1:0,x2:527,y2:0,lineWidth:1,lineColor:mauXanh}]},
          {text:`Trang ${currentPage} / ${pageCount}`,alignment:"right",fontSize:8,color:"#64748B",margin:[0,4,0,0]}
        ]
      })
    };
  }

  async function taoPdfBaoGia(data){
    if(!window.pdfMake||typeof window.pdfMake.createPdf!=="function")throw new Error("Thư viện tạo PDF chưa sẵn sàng.");
    if(!data||!Array.isArray(data.items)||data.items.length===0)throw new Error("Báo giá cần có ít nhất một linh kiện.");
    const items=data.items.map(item=>{
      const soLuong=kiemTraSoTien(item.soLuong,"Số lượng");
      const donGia=kiemTraSoTien(item.donGia,"Đơn giá");
      const baoHanh=kiemTraSoTien(item.baoHanh,"Bảo hành");
      if(soLuong<1)throw new Error("Số lượng phải là số nguyên dương.");
      return{...item,soLuong,donGia,baoHanh};
    });
    const tongLinhKien=kiemTraSoTien(data.tongLinhKien,"Tổng tiền linh kiện");
    const phiLapRap=kiemTraSoTien(data.phiLapRap,"Phí lắp ráp");
    const phiVanChuyen=kiemTraSoTien(data.phiVanChuyen,"Phí vận chuyển");
    const giamGia=kiemTraSoTien(data.giamGia,"Giảm giá");
    const tongThanhToan=kiemTraSoTien(data.tongThanhToan,"Tổng thanh toán");
    const tongTinhLai=items.reduce((sum,item)=>sum+item.soLuong*item.donGia,0);
    if(!Number.isSafeInteger(tongTinhLai)||tongTinhLai!==tongLinhKien)throw new Error("Tổng tiền linh kiện không khớp với các dòng báo giá.");
    if(giamGia>tongLinhKien+phiLapRap+phiVanChuyen||tongLinhKien+phiLapRap+phiVanChuyen-giamGia!==tongThanhToan)throw new Error("Tổng thanh toán không khớp với báo giá.");

    const logo=await taiLogo(data.logoUrl);
    const pdfItems=await Promise.all(items.map(async item=>{
      let anhData=null;
      if(item.anhUrl){
        try{anhData=await taiAnhSanPham(item.anhUrl)}
        catch(error){console.warn(`Không tải được ảnh báo giá cho sản phẩm ${item.ma||item.ten}.`,error)}
      }
      return{...item,anhData};
    }));
    const blob=await new Promise((resolve,reject)=>{
      try{
        const timer=setTimeout(()=>reject(new Error("Tạo PDF quá thời gian chờ.")),60000);
        window.pdfMake.createPdf(taoTaiLieu({...data,tongLinhKien,phiLapRap,phiVanChuyen,giamGia,tongThanhToan},logo,pdfItems))
          .getBlob(result=>{clearTimeout(timer);resolve(result)});
      }catch(error){reject(error)}
    });
    if(!(blob instanceof Blob)||blob.type!=="application/pdf")throw new Error("Tệp PDF tạo ra không hợp lệ.");
    const filename=tenTep(data.ma),url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download=filename;link.style.display="none";document.body.append(link);
    try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
    return filename;
  }

  window.HVD_XUAT.baoGiaPdf=taoPdfBaoGia;
})();
