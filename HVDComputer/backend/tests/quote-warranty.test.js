import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import worker from "../src/index.js";

function fixture(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const migrations = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(migrations).filter(f => f.endsWith(".sql")).sort()) {
    db.exec(readFileSync(new URL(file, migrations), "utf8"));
  }
  db.exec(`
    INSERT INTO tai_khoan(ho_ten,email,muoi,mat_khau_bam,vai_tro)
      VALUES('QA','test@example.invalid','','','quan_tri');
    INSERT INTO phien_dang_nhap(id,tai_khoan_id,het_han) VALUES('qa',last_insert_rowid(),'2099-01-01');
  `);
  const DB = { prepare(sql) {
    const statement = db.prepare(sql);
    return { bind(...args) {
      return {
        first: () => statement.get(...args),
        all: () => ({ results: statement.all(...args) }),
        run: () => ({ meta: statement.run(...args) })
      };
    }, all: () => ({ results: statement.all() }) };
  }};
  const call = (path, method="GET", cookie="qa") => worker.fetch(new Request("https://example.invalid/api/"+path,
    {method, headers:{Cookie:"hvd_session="+cookie}}), {DB});
  return {db,call};
}

test("quote removal requires admin and matching code, preserves lines and blocks stale actions", async t => {
  const {db,call} = fixture(t);
  db.exec(`INSERT INTO bao_gia(ma,ngay) VALUES('A','2026-01-01'),('B','2026-01-02');
    INSERT INTO chi_tiet_bao_gia(bao_gia_id,ten_hang,so_luong) VALUES(1,'CPU',1);`);
  const path = "bao-gia/1?ma=A";
  assert.equal((await call(path,"DELETE","")).status,401);
  db.exec("UPDATE tai_khoan SET vai_tro='nhan_vien'");
  assert.equal((await call(path,"DELETE")).status,403);
  db.exec("UPDATE tai_khoan SET vai_tro='quan_tri'");
  assert.equal((await call("bao-gia/2?ma=A","DELETE")).status,404);
  assert.equal((await call("bao-gia/1","DELETE")).status,400);
  assert.equal((await call(path,"DELETE")).status,200);
  assert.equal((await call(path,"DELETE")).status,404);
  assert.equal((await call(path)).status,404);
  assert.equal((await call(path,"PUT")).status,404);
  assert.equal((await call("bao-gia/1/chuyen-don","POST")).status,404);
  assert.deepEqual((await (await call("bao-gia")).json()).du_lieu.map(x=>x.ma),["B"]);
  assert.equal(db.prepare("SELECT ten_hang FROM chi_tiet_bao_gia WHERE bao_gia_id=1").get().ten_hang,"CPU");
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);
});

test("warranty query matches literal serial fragments, phones, names and codes with accurate counts", async t => {
  const {db,call} = fixture(t);
  db.exec(`INSERT INTO khach_hang(ma,ho_ten,ho_ten_tim_kiem,dien_thoai,dien_thoai_chuan)
      VALUES('K1','QA Alpha','qa alpha','0987 654-321','0987654321');
    INSERT INTO linh_kien(ma_ca_the,so_seri,gia_von) VALUES('LK','SN123456789',0);
    INSERT INTO bao_hanh(ma,ngay_bat_dau,khach_hang_id,linh_kien_id) VALUES('BH-A','2026-01-01',1,1);
    INSERT INTO bao_hanh(ma,ngay_bat_dau) VALUES('BH-B','2026-01-01');`);
  for (const [q,count] of [["sn123456789",1],[" 4567 ",1],["7654",1],["0987",1],["76-54",1],
    ["+84 987654321",1],["Alpha",1],["BH-A",1],["missing",0],["%",0],["_",0],["' OR 1=1 --",0],["",2]]) {
    const response = await call("bao-hanh?q="+encodeURIComponent(q));
    assert.equal(response.status,200,q);
    const result = (await response.json()).du_lieu;
    assert.equal(result.tong,count,q);
    assert.equal(result.du_lieu.length,count,q);
    if(count===1)assert.equal(result.du_lieu[0].ma,"BH-A");
  }
});
