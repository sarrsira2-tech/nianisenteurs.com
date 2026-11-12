import "./_env";
import { pool } from "../src/lib/db";

// À planifier (cron quotidien) : supprime les CV arrivés à échéance (et, en cascade,
// leurs analyses et documents générés) ainsi que les sessions expirées.
async function main() {
  const r = await pool.query("DELETE FROM resumes WHERE expires_at < now()");
  const s = await pool.query("DELETE FROM sessions WHERE expires_at < now()");
  await pool.query(
    "INSERT INTO audit_log(action, detail) VALUES ('retention.purge', $1)",
    [`resumes=${r.rowCount} sessions=${s.rowCount}`],
  );
  console.log(`Purge : ${r.rowCount} CV expirés, ${s.rowCount} sessions expirées.`);
  await pool.end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
