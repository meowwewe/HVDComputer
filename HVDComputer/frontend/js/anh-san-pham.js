(function(){
  const MAX_IMAGE_BYTES=5*1024*1024,MAX_EDGE=1600,TARGET_IMAGE_BYTES=400*1024;
  const MIME_EXTENSIONS={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};

  function dinhDangDungLuong(bytes){
    if(bytes<1024)return `${bytes} B`;
    if(bytes<1024*1024)return `${(bytes/1024).toFixed(1)} KB`;
    return `${(bytes/(1024*1024)).toFixed(2)} MB`;
  }
  function nhanDangMIME(data){
    if(data.length>=3&&data[0]===0xff&&data[1]===0xd8&&data[2]===0xff)return "image/jpeg";
    if(data.length>=8&&data[0]===0x89&&data[1]===0x50&&data[2]===0x4e&&data[3]===0x47&&
      data[4]===0x0d&&data[5]===0x0a&&data[6]===0x1a&&data[7]===0x0a)return "image/png";
    if(data.length>=12&&String.fromCharCode(...data.slice(0,4))==="RIFF"&&String.fromCharCode(...data.slice(8,12))==="WEBP")return "image/webp";
    return null;
  }
  function giaiMaAnh(file){
    if(typeof createImageBitmap==="function"){
      return createImageBitmap(file,{imageOrientation:"from-image"}).catch(error=>{
        if(error?.name!=="TypeError"&&error?.name!=="NotSupportedError")throw error;
        return createImageBitmap(file);
      });
    }
    return new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(file),image=new Image();
      image.onload=()=>{URL.revokeObjectURL(url);resolve(image)};
      image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Không thể giải mã ảnh đã chọn."))};
      image.src=url;
    });
  }
  function taoCanvas(anh,width,height){
    const canvas=document.createElement("canvas");
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext("2d",{willReadFrequently:true});
    if(!context)throw new Error("Trình duyệt không thể xử lý ảnh này.");
    context.drawImage(anh,0,0,width,height);
    return{canvas,context};
  }
  function coKenhTrong(context,width,height){
    const pixels=context.getImageData(0,0,width,height).data;
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]!==255)return true;
    return false;
  }
  function taoBlob(canvas,mime,quality){
    return new Promise((resolve,reject)=>{
      try{
        canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Không thể nén ảnh bằng trình duyệt.")),mime,quality);
      }catch(error){reject(new Error("Không thể nén ảnh bằng trình duyệt."))}
    });
  }
  function kichThuocTheoCanh(width,height,canh){
    const scale=Math.min(1,canh/Math.max(width,height));
    return{width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
  }
  async function xuLyTep(file){
    if(!(file instanceof File)||file.size===0)throw new Error("Tệp ảnh rỗng hoặc không hợp lệ.");
    if(file.size>MAX_IMAGE_BYTES)throw new Error("Ảnh gốc vượt quá giới hạn 5 MB.");
    const header=new Uint8Array(await file.slice(0,12).arrayBuffer()),mime=nhanDangMIME(header);
    if(!mime||!(mime in MIME_EXTENSIONS)||(file.type&&file.type!==mime)){
      throw new Error("Nội dung tệp không phải ảnh JPEG, PNG hoặc WebP hợp lệ.");
    }
    let anh;
    try{anh=await giaiMaAnh(file)}catch(error){
      throw new Error("Không thể giải mã ảnh. Hãy chọn lại tệp ảnh hợp lệ.");
    }
    try{
      const width=Number(anh.width||anh.naturalWidth),height=Number(anh.height||anh.naturalHeight);
      if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>80000000){
        throw new Error("Kích thước ảnh không hợp lệ hoặc vượt quá 80 megapixel.");
      }
      const dimensions=[];
      for(const edge of [MAX_EDGE,1400,1200,1000]){
        const size=kichThuocTheoCanh(width,height,edge);
        if(!dimensions.some(item=>item.width===size.width&&item.height===size.height))dimensions.push(size);
      }
      const first=taoCanvas(anh,dimensions[0].width,dimensions[0].height);
      let alpha=mime!=="image/jpeg"&&coKenhTrong(first.context,dimensions[0].width,dimensions[0].height);
      let mimeOutput="image/webp",best=null,target=null;
      const qualities=mimeOutput==="image/png"?[0.82]:[0.82,0.76,0.70];
      for(const size of dimensions){
        const drawn=size===dimensions[0]?first:taoCanvas(anh,size.width,size.height);
        const attempts=mimeOutput==="image/png"?[0.82]:qualities;
        for(const quality of attempts){
          let blob=await taoBlob(drawn.canvas,mimeOutput,quality);
          if(blob.type!==mimeOutput){
            mimeOutput=alpha?"image/png":"image/jpeg";
            blob=await taoBlob(drawn.canvas,mimeOutput,mimeOutput==="image/jpeg"?quality:undefined);
          }
          if(blob.type!==mimeOutput)throw new Error("Trình duyệt không hỗ trợ nén ảnh an toàn.");
          if(blob.size<=MAX_IMAGE_BYTES&&!best){
            best={blob,mime:mimeOutput,size};
          }
          if(blob.size<=TARGET_IMAGE_BYTES){target={blob,mime:mimeOutput,size};break}
        }
        if(target)break;
      }
      const chosen=target||best;
      if(!chosen)throw new Error("Không thể nén ảnh xuống dưới giới hạn 5 MB. Hãy chọn ảnh khác.");
      let output;
      if(width<=MAX_EDGE&&file.type===mime&&file.size<=chosen.blob.size){
        output=file;
      }else{
        const baseName=file.name.replace(/\.[^.]+$/,"")||"san-pham";
        output=new File([chosen.blob],`${baseName}.${MIME_EXTENSIONS[chosen.mime]}`,{type:chosen.mime,lastModified:file.lastModified});
      }
      return{
        original:file,file:output,originalSize:file.size,outputSize:output.size,
        mimeType:output.type,width:chosen.size.width,height:chosen.size.height,
        optimized:output!==file
      };
    }catch(error){
      if(error instanceof Error)throw error;
      throw new Error("Không thể xử lý ảnh đã chọn.");
    }finally{
      if(typeof anh.close==="function")anh.close();
    }
  }

  window.HVD_ANH_SAN_PHAM={xuLyTep,dinhDangDungLuong,MAX_IMAGE_BYTES};
})();
