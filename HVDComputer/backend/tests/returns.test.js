import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./sqlite-fixture.js";

const unit = {san_pham_id:1,linh_kien_id:1,so_luong:1,bao_hanh_thang:6};
const lot = {san_pham_id:1,so_luong:2,bao_hanh_thang:0};
function setup(t) {
  const {db,call}=fixture(t);
  db.exec(`
    INSERT INTO san_pham(ma,ten,tinh_trang,ton_kho,gia_ban) VALUES('QA','CPU','moi',4,100);
    INSERT INTO linh_kien(san_pham_id,ma_ca_the,so_seri,gia_von,bao_hanh_thang) VALUES(1,'QA','QA001',60,12);
    INSERT INTO ton_kho_lo(san_pham_id,so_luong_nhap,so_luong_con_lai,gia_von,bao_hanh_thang,tinh_trang,ngay_nhap)
      VALUES(1,3,3,60,12,'moi','2026-01-01');
  `);
  const get=sql=>db.prepare(sql).get();
  async function post(path,body,status=201){
    const res=await call(path,"POST","qa",body);
    const data=await res.json();
    assert.equal(res.status,status,JSON.stringify(data));
    return data.du_lieu;
  }
  const sell=(items,extra={},status)=>post("ban-hang",{ngay:"2026-01-02",ten_khach:"An",san_pham:items,...extra},status);
  const refund=(line,key,restock=true,status,extra={})=>post("doi-tra",{
    don_hang_id:1,loai:"hoan_tien",ly_do:"QA",khoa_yeu_cau:key,xac_nhan_da_nhan:true,xac_nhan_hoan_tien:true,
    chi_tiet:[{chi_tiet_don_hang_id:line,so_luong:1,so_tien_hoan:100,dua_vao_ton:restock,da_tra_truoc:0}],...extra
  },status);
  return {db,get,sell,refund,call};
}

test("serial return closes the correct warranty, restocks once and allows a different sale",async t=>{
  const {get,sell,refund,call}=setup(t);
  const sale=await sell([lot,unit]);
  assert.equal(get("SELECT ngay_het_han FROM bao_hanh WHERE linh_kien_id=1").ngay_het_han,"2026-07-02");
  assert.equal(get("SELECT ngay_het_han FROM bao_hanh WHERE id=1").ngay_het_han,null);
  assert.equal(get("SELECT bao_hanh_thang FROM linh_kien").bao_hanh_thang,12);
  assert.equal((await (await call("bao-hanh/3")).json()).du_lieu.ten_khach,"An");
  await refund(2,"r",true,400,{xac_nhan_da_nhan:false});
  await refund(2,"r",true,400,{xac_nhan_hoan_tien:false});
  assert.equal(get("SELECT ton_kho FROM san_pham").ton_kho,1);
  await refund(2,"r");
  await refund(2,"r",true,200);
  await refund(2,"other",true,409);
  assert.equal(get("SELECT ton_kho FROM san_pham").ton_kho,2);
  assert.equal(get("SELECT count(*) n FROM bao_hanh WHERE trang_thai='Trả hàng'").n,1);
  assert.equal(get("SELECT count(*) n FROM lich_su_bao_hanh WHERE bao_hanh_id=3").n,1);
  assert.equal((await call("bao-hanh/3","PATCH","qa",{trang_thai:"Hoàn thành"})).status,409);
  assert.equal(get("SELECT loi_nhuan_gop FROM don_hang").loi_nhuan_gop,80);
  assert.notEqual((await sell([unit])).ma,sale.ma);
  await sell([unit],{},409);
  assert.equal(get("SELECT count(*) n FROM khach_hang WHERE ho_ten='An' AND dien_thoai IS NULL").n,2);
  assert.equal(get("SELECT count(*) n FROM chi_tiet_don_hang WHERE linh_kien_id=1").n,2);
});

test("partial lot return, stale retry, no restock and completed refund",async t=>{
  const {get,sell,refund}=setup(t);
  await sell([lot]);
  await refund(1,"a");
  await refund(1,"b",true,409);
  assert.equal(get("SELECT so_luong_con_lai FROM ton_kho_lo").so_luong_con_lai,2);
  assert.equal(get("SELECT count(*) n FROM bao_hanh WHERE chi_tiet_doi_tra_id IS NULL").n,1);
  await refund(1,"c",false,201,{chi_tiet:[{chi_tiet_don_hang_id:1,da_tra_truoc:1,so_luong:1,so_tien_hoan:100,dua_vao_ton:false}]});
  assert.equal(get("SELECT trang_thai FROM don_hang").trang_thai,"da_hoan_tien");
  assert.equal(get("SELECT ton_kho FROM san_pham").ton_kho,3);
  assert.equal(get("SELECT count(*) n FROM bao_hanh WHERE trang_thai='Trả hàng'").n,2);
});

test("invalid durations rejected; normalized phone links existing buyer and failed batch rolls back",async t=>{
  const {db,get,sell,refund}=setup(t);
  for(const months of [-1,1.5,1201,null])await sell([{...unit,bao_hanh_thang:months}],{},400);
  await sell([unit],{dien_thoai:"0987 654 321"});
  await sell([lot],{dien_thoai:"+84 987654321"});
  assert.equal(get("SELECT count(*) n FROM khach_hang").n,1);
  db.exec("UPDATE bao_hanh SET chi_tiet_don_hang_id=NULL WHERE id=1");
  await refund(1,"rollback",true,409);
  assert.equal(get("SELECT count(*) n FROM doi_tra").n,0);
  assert.equal(get("SELECT trang_thai FROM linh_kien").trang_thai,"da_ban");
  assert.equal(get("SELECT so_luong_da_tra FROM chi_tiet_don_hang WHERE id=1").so_luong_da_tra,0);
});

test("a returned serial rejected at inspection is not available for resale",async t=>{
  const {sell,refund,get}=setup(t);
  await sell([unit]);
  await refund(1,"reject",false);
  assert.equal(get("SELECT trang_thai FROM linh_kien").trang_thai,"khong_the_ban");
  assert.equal(get("SELECT ton_kho FROM san_pham").ton_kho,3);
  await sell([unit],{},409);
});
