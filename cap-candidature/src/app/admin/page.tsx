import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { q, q1 } from "@/lib/db";
import { fmtDate, getT } from "@/lib/i18n";

export default async function Admin() {
  await requireAdmin();
  const { t, locale } = await getT();
  const a = t.admin;
  const stats = await q1<{ users: string; analyses: string; docs: string; apps: string; avg: string | null }>(
    `SELECT (SELECT count(*) FROM users WHERE role='user') AS users,
            (SELECT count(*) FROM analyses) AS analyses,
            (SELECT count(*) FROM generations) AS docs,
            (SELECT count(*) FROM applications) AS apps,
            (SELECT round(avg(score)) FROM analyses WHERE provider <> 'mock') AS avg`,
  );
  const users = await q<{
    id: string; name: string; email: string; role: string; created_at: Date; last_login_at: Date | null;
    advisor_sharing: boolean; analyses: string; apps: string;
  }>(
    `SELECT u.id, u.name, u.email, u.role, u.created_at, u.last_login_at, u.advisor_sharing,
            (SELECT count(*) FROM analyses a WHERE a.user_id = u.id) AS analyses,
            (SELECT count(*) FROM applications p WHERE p.user_id = u.id) AS apps
     FROM users u ORDER BY u.created_at DESC LIMIT 500`,
  );
  const log = await q<{ id: string; created_at: Date; actor_email: string; action: string; target_user_id: string | null; detail: string }>(
    "SELECT id, created_at, actor_email, action, target_user_id, detail FROM audit_log ORDER BY created_at DESC LIMIT 50",
  );
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{a.title}</h1>
          <p className="muted">{a.lead}</p>
        </div>
      </div>
      <section className="stats">
        {[[a.users, stats?.users], [a.analyses, stats?.analyses], [a.documents, stats?.docs], [a.applications, stats?.apps], [a.avgIndex, stats?.avg ?? "—"]].map(
          ([label, value]) => (
            <div key={label} className="card stat"><span>{value}</span><small>{label}</small></div>
          ),
        )}
      </section>
      <section className="card">
        <h2>{a.users}</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>{a.colUser}</th><th>{a.colCreated}</th><th>{a.colLast}</th><th>{a.analyses}</th><th>{a.applications}</th><th>{a.colSharing}</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <Link href={`/admin/users/${u.id}`}><strong>{u.name}</strong></Link>
                    {u.role === "admin" && <span className="tag"> admin</span>}
                    <br /><small className="muted">{u.email}</small>
                  </td>
                  <td>{fmtDate(u.created_at, locale)}</td>
                  <td>{fmtDate(u.last_login_at, locale)}</td>
                  <td>{u.analyses}</td>
                  <td>{u.apps}</td>
                  <td><span className={`tag ${u.advisor_sharing ? "st-demonstrated" : ""}`}>{u.advisor_sharing ? a.shared : a.notShared}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card">
        <h2>{a.audit}</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>{a.colWhen}</th><th>{a.colActor}</th><th>{a.colAction}</th><th>{a.colDetail}</th></tr></thead>
            <tbody>
              {log.map((l) => (
                <tr key={l.id}>
                  <td>{new Date(l.created_at).toISOString().slice(0, 16).replace("T", " ")}</td>
                  <td>{l.actor_email || "—"}</td>
                  <td><code>{l.action}</code></td>
                  <td className="small">{[l.target_user_id, l.detail].filter(Boolean).join(" · ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
