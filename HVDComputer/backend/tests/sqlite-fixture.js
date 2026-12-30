import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import worker from "../src/index.js";

export function fixture(t) {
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
  const DB = {
    batch(statements) {
      db.exec("BEGIN");
      try {
        const results = statements.map(statement => statement.run());
        db.exec("COMMIT");
        return results;
      } catch(error) {
        db.exec("ROLLBACK");
        throw error;
      }
    }, prepare(sql) {
    const statement = db.prepare(sql);
    return { bind(...args) {
      return {
        first: () => statement.get(...args),
        all: () => ({ results: statement.all(...args) }),
        run: () => ({ meta: statement.run(...args) })
      };
    }, all: () => ({ results: statement.all() }) };
  }};
  const call = (path, method="GET", cookie="qa", body) => worker.fetch(new Request("https://example.invalid/api/"+path,
    {method, body:JSON.stringify(body), headers:{Cookie:"hvd_session="+cookie}}), {DB});
  return {db,call};
}
