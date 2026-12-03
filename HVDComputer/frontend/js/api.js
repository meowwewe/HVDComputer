(function(){
  async function ketNoi(url,options){
    try{return await fetch(url,options)}
    catch(error){
      if(error&&error.name==="AbortError")throw error;
      const wrapped=new Error("Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối và thử lại.");
      wrapped.cause=error;
      throw wrapped;
    }
  }
  async function goi(phuongThuc, duongDan, duLieu, khoaIdempotency){
    const headers=duLieu instanceof FormData?{}:{"Content-Type":"application/json"};
    if(khoaIdempotency)headers["Idempotency-Key"]=khoaIdempotency;
    const response=await ketNoi(window.HVD_CONFIG.apiBase+duongDan,{
      method:phuongThuc,
      credentials:"include",
      headers,
      body:duLieu instanceof FormData?duLieu:(duLieu?JSON.stringify(duLieu):undefined)
    });
    let payload={};
    try{payload=await response.json()}catch(e){}
    if(!response.ok){
      const currentPath=location.pathname.replace(/\.html$/i,"").replace(/\/+$/,"");
      if(response.status===401&&!currentPath.endsWith("/dang-nhap")){
        location.href="dang-nhap.html";
        const error=new Error("Phiên đăng nhập đã hết hạn.");
        error.status=response.status;
        throw error;
      }
      const data=payload.du_lieu;
      const thongBao=typeof payload.thong_bao==="string"?payload.thong_bao:
        typeof data==="string"?data:data?.thong_bao||"Yêu cầu thất bại.";
      const error=new Error(thongBao);
      error.status=response.status;
      error.data=data;
      throw error;
    }
    return payload.du_lieu===undefined?payload:payload.du_lieu;
  }
  async function upload(duongDan,file){
    const response=await ketNoi(window.HVD_CONFIG.apiBase+duongDan,{method:"POST",credentials:"include",headers:{"Content-Type":file.type},body:file});
    let payload={};try{payload=await response.json()}catch(e){}
    if(!response.ok){const message=payload.thong_bao||payload.du_lieu||"Tải ảnh thất bại.";const error=new Error(typeof message==="string"?message:"Tải ảnh thất bại.");error.status=response.status;throw error}
    return payload.du_lieu===undefined?payload:payload.du_lieu;
  }
  window.HVD_API={
    get:p=>goi("GET",p),
    post:(p,b,k)=>goi("POST",p,b,k),
    put:(p,b)=>goi("PUT",p,b),
    patch:(p,b)=>goi("PATCH",p,b),
    delete:p=>goi("DELETE",p),
    upload
  };
})();
