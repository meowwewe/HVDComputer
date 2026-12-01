(function(){
  async function goi(phuongThuc, duongDan, duLieu){
    const response=await fetch(window.HVD_CONFIG.apiBase+duongDan,{
      method:phuongThuc,
      credentials:"include",
      headers:duLieu instanceof FormData?{}:{"Content-Type":"application/json"},
      body:duLieu instanceof FormData?duLieu:(duLieu?JSON.stringify(duLieu):undefined)
    });
    let payload={};
    try{payload=await response.json()}catch(e){}
    if(!response.ok){
      const thongBao=payload.thong_bao||payload.du_lieu||"Yêu cầu thất bại.";
      throw new Error(typeof thongBao==="string"?thongBao:"Yêu cầu thất bại.");
    }
    return payload.du_lieu===undefined?payload:payload.du_lieu;
  }
  window.HVD_API={get:p=>goi("GET",p),post:(p,b)=>goi("POST",p,b),put:(p,b)=>goi("PUT",p,b),patch:(p,b)=>goi("PATCH",p,b),delete:p=>goi("DELETE",p)};
})();
