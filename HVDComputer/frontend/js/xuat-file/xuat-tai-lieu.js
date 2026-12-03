(function(){
  async function nap(url){const s=document.createElement("script");s.src=url;document.head.appendChild(s);await new Promise((resolve,reject)=>{s.onload=resolve;s.onerror=reject})}
  window.HVD_XUAT={
    async docExcel(file){
      if(!window.XLSX)await nap("https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js");
      const buffer=await file.arrayBuffer(),workbook=XLSX.read(buffer,{type:"array"});
      return XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]],{defval:""});
    },
    async excel(ten,hang){
      if(!window.XLSX)await nap("https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js");
      const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(hang);
      XLSX.utils.book_append_sheet(wb,ws,"Dữ liệu");
      XLSX.writeFile(wb,ten+".xlsx");
    },
    async pdf(ten,noiDung){
      const w=window.open("","_blank");
      if(!w)throw new Error("Cho phép cửa sổ bật lên để xuất PDF.");
      w.document.write(`<!doctype html><html lang="vi"><meta charset="utf-8"><title>${String(ten).replace(/[&<>"]/g,"")}</title><style>body{font:14px Arial,sans-serif;padding:24px;white-space:pre-wrap}</style><pre>${String(noiDung).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}</pre><script>window.onload=()=>window.print()<\/script></html>`);
      w.document.close();
    },
    async png(ten,selector){
      if(!window.html2canvas)await nap("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
      const target=document.querySelector(selector);
      if(!target)throw new Error("Không tìm thấy vùng nội dung cần xuất ảnh.");
      if(document.fonts&&document.fonts.ready)await document.fonts.ready;
      const images=Array.from(target.querySelectorAll("img"));
      for(const image of images){
        if(!image.complete)await new Promise((resolve,reject)=>{image.addEventListener("load",resolve,{once:true});image.addEventListener("error",()=>reject(new Error("Không tải được ảnh trong nội dung xuất.")),{once:true})});
        if(!image.naturalWidth)throw new Error("Ảnh trong nội dung xuất không tải được.");
        if(image.decode)await image.decode();
      }
      const canvas=await html2canvas(target,{scale:2,backgroundColor:"#ffffff",useCORS:true,allowTaint:false});
      const a=document.createElement("a");a.href=canvas.toDataURL("image/png");a.download=ten+".png";a.click();
    },
    inTrang(){window.print()}
  };
})();
