(function(){
  const MAX_IMAGE_BYTES=10*1024*1024;
  const MAX_OUTPUT_BYTES=500*1024;
  const MAX_EDGE=1200;
  const MAX_PIXELS=40000000;
  const QUALITIES=[0.8,0.75,0.7,0.65,0.6];
  const OUTPUT_EDGES=[1200,1080,960,840,720,600,480,360,320];
  const IMAGE_MIMES=new Set(["image/jpeg","image/png","image/webp","image/heic","image/heif"]);
  const HEIC_MIMES=new Set(["image/heic","image/heif"]);
  const HEIC_BRANDS=new Set(["heic","heix","hevc","hevx","mif1","msf1"]);

  function dinhDangDungLuong(bytes){
    if(bytes<1024)return `${bytes} B`;
    if(bytes<1024*1024)return `${(bytes/1024).toFixed(1)} KB`;
    return `${(bytes/(1024*1024)).toFixed(2)} MB`;
  }
  function nhanDangMIME(data,fileType=""){
    if(data.length>=3&&data[0]===0xff&&data[1]===0xd8&&data[2]===0xff)return "image/jpeg";
    if(data.length>=8&&data[0]===0x89&&data[1]===0x50&&data[2]===0x4e&&data[3]===0x47&&
      data[4]===0x0d&&data[5]===0x0a&&data[6]===0x1a&&data[7]===0x0a)return "image/png";
    if(data.length>=12&&String.fromCharCode(...data.slice(0,4))==="RIFF"&&String.fromCharCode(...data.slice(8,12))==="WEBP")return "image/webp";
    if(data.length>=12&&String.fromCharCode(...data.slice(4,8))==="ftyp"){
      const brand=String.fromCharCode(...data.slice(8,12)).toLowerCase();
      if(HEIC_BRANDS.has(brand)){
        if(HEIC_MIMES.has(fileType))return fileType;
        return brand==="mif1"||brand==="msf1"?"image/heif":"image/heic";
      }
    }
    return null;
  }
  function giaiMaAnhBangImage(file){
    return new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(file),image=new Image();
      image.onload=()=>{URL.revokeObjectURL(url);resolve(image)};
      image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Không thể giải mã ảnh đã chọn."))};
      image.src=url;
    });
  }
  function giaiMaAnh(file){
    if(typeof createImageBitmap==="function"){
      return createImageBitmap(file,{imageOrientation:"from-image"})
        .catch(async error=>{
          if(error?.name!=="TypeError"&&error?.name!=="NotSupportedError")throw error;
          try{return await createImageBitmap(file)}
          catch(fallbackError){
            if(fallbackError?.name!=="TypeError"&&fallbackError?.name!=="NotSupportedError")throw fallbackError;
            return giaiMaAnhBangImage(file);
          }
        });
    }
    return giaiMaAnhBangImage(file);
  }
  function taoCanvas(anh,width,height){
    const canvas=document.createElement("canvas");
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext("2d");
    if(!context)throw new Error("Trình duyệt không thể xử lý ảnh này.");
    context.drawImage(anh,0,0,width,height);
    return canvas;
  }
  function taoBlob(canvas,quality){
    return new Promise((resolve,reject)=>{
      try{
        canvas.toBlob(blob=>{
          if(!blob||blob.size===0)return reject(new Error("Không thể nén ảnh bằng trình duyệt."));
          if(blob.type!=="image/webp")return reject(new Error("Trình duyệt không hỗ trợ mã hóa WebP."));
          resolve(blob);
        },"image/webp",quality);
      }catch(error){reject(new Error("Không thể nén ảnh bằng trình duyệt."))}
    });
  }
  function kichThuocTheoCanh(width,height,canh){
    const scale=Math.min(1,canh/Math.max(width,height));
    return{width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
  }
  function taoTepWebP(blob,file){
    const baseName=file.name.replace(/\.[^.]+$/,"")||"san-pham";
    return new File([blob],`${baseName}.webp`,{type:"image/webp",lastModified:file.lastModified});
  }
  async function xuLyTep(file,options={}){
    const maxInputBytes=Number(options.maxInputBytes)||MAX_IMAGE_BYTES;
    if(!(file instanceof File)||file.size===0)throw new Error("Tệp ảnh rỗng hoặc không hợp lệ.");
    if(file.size>maxInputBytes)throw new Error(`Ảnh gốc vượt quá giới hạn ${Math.round(maxInputBytes/(1024*1024))} MiB.`);
    const header=new Uint8Array(await file.slice(0,12).arrayBuffer()),mime=nhanDangMIME(header,file.type);
    if(!mime||!IMAGE_MIMES.has(mime)||(file.type&&file.type!==mime&&
      !(HEIC_MIMES.has(file.type)&&HEIC_MIMES.has(mime)))){
      throw new Error("Nội dung tệp không phải ảnh JPEG, PNG, WebP hoặc HEIC/HEIF hợp lệ.");
    }
    let anh;
    try{anh=await giaiMaAnh(file)}catch(error){
      if(HEIC_MIMES.has(mime)){
        throw new Error("Thiết bị hoặc trình duyệt không hỗ trợ đọc HEIC/HEIF. Hãy chọn ảnh JPEG, PNG hoặc WebP.");
      }
      throw new Error("Không thể giải mã ảnh. Hãy chọn lại tệp ảnh hợp lệ.");
    }
    try{
      const width=Number(anh.width||anh.naturalWidth),height=Number(anh.height||anh.naturalHeight);
      if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>MAX_PIXELS){
        throw new Error("Kích thước ảnh không hợp lệ hoặc vượt quá 40 megapixel.");
      }
      if(mime==="image/webp"&&width<=MAX_EDGE&&height<=MAX_EDGE&&file.size<=MAX_OUTPUT_BYTES){
        const output=/\.webp$/i.test(file.name)?file:taoTepWebP(file,file);
        return{
          original:file,file:output,originalSize:file.size,outputSize:output.size,
          mimeType:"image/webp",width,height,optimized:output!==file
        };
      }

      const sizes=[];
      for(const edge of OUTPUT_EDGES){
        const size=kichThuocTheoCanh(width,height,edge);
        if(!sizes.some(item=>item.width===size.width&&item.height===size.height))sizes.push(size);
      }
      const initial=sizes[0];
      for(const quality of QUALITIES){
        const blob=await taoBlob(taoCanvas(anh,initial.width,initial.height),quality);
        if(blob.size<=MAX_OUTPUT_BYTES){
          const output=taoTepWebP(blob,file);
          return{
            original:file,file:output,originalSize:file.size,outputSize:output.size,
            mimeType:"image/webp",width:initial.width,height:initial.height,optimized:true
          };
        }
      }
      for(const size of sizes.slice(1)){
        const blob=await taoBlob(taoCanvas(anh,size.width,size.height),0.6);
        if(blob.size<=MAX_OUTPUT_BYTES){
          const output=taoTepWebP(blob,file);
          return{
            original:file,file:output,originalSize:file.size,outputSize:output.size,
            mimeType:"image/webp",width:size.width,height:size.height,optimized:true
          };
        }
      }
      throw new Error("Không thể nén ảnh xuống dưới 500 KiB. Hãy chọn ảnh khác.");
    }catch(error){
      if(error instanceof Error)throw error;
      throw new Error("Không thể xử lý ảnh đã chọn.");
    }finally{
      if(typeof anh.close==="function")anh.close();
    }
  }

  window.HVD_ANH_SAN_PHAM={xuLyTep,dinhDangDungLuong,MAX_IMAGE_BYTES,MAX_OUTPUT_BYTES};
})();
