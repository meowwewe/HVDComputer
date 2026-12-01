(function(){
  async function nap(url){const s=document.createElement("script");s.src=url;document.head.appendChild(s);await new Promise((resolve,reject)=>{s.onload=resolve;s.onerror=reject})}
  window.HVD_XUAT={
    async excel(ten,hang){
      if(!window.XLSX)await nap("https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js");
      const wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(hang);
      XLSX.utils.book_append_sheet(wb,ws,"Dữ liệu");
      XLSX.writeFile(wb,ten+".xlsx");
    },
    async pdf(ten,noiDung){
      if(!window.jspdf)await nap("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js");
      const doc=new window.jspdf.jsPDF();
      doc.setFont("helvetica");
      doc.text(noiDung,10,15);
      doc.save(ten+".pdf");
    },
    async png(ten,selector){
      if(!window.html2canvas)await nap("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
      const canvas=await html2canvas(document.querySelector(selector));
      const a=document.createElement("a");a.href=canvas.toDataURL("image/png");a.download=ten+".png";a.click();
    },
    inTrang(){window.print()}
  };
})();
