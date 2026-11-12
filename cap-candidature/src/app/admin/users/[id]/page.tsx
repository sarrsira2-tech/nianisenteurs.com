import Link from "next/link";
import { notFound } from "next/navigation";
import { adminDeleteUserAction } from "@/app/actions";
import { SubmitButton } from "@/components/client";
import { requireAdmin } from "@/lib/auth";
import { isUuid, listAnalyses } from "@/lib/data";
import { q1 } from "@/lib/db";
import { fmtDate, getT } from "@/lib/i18n";

export default async function AdminUser({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const u = await q1<{ id: string; name: string; email: string; role: string; plan: string; created_at: Date; last_login_at: Date | null; advisor_sharing: boolean }>(
    "SELECT id, name, email, role, plan, created_at, last_login_at, advisor_sharing FROM users WHERE id = $1",
    [id],
  );
  if (!u) notFound();
  const { t, locale } = await getT();
  const a = t.admin;
  const counts = await q1<{ resumes: string; analyses: string; docs: string; apps: string }>(
    `SELECT (SELECT count(*) FROM resumes WHERE user_id=$1) AS resumes, (SELECT count(*) FROM analyses WHERE user_id=$1) AS analyses,
            (SELECT count(*) FROM generations WHERE user_id=$1) AS docs, (SELECT count(*) FROM applications WHERE user_id=$1) AS apps`,
    [id],
  );
  // Le contenu n'est chargé que si le client a donné son accord.
  const analyses = u.advisor_sharing ? await listAnalyses(id) : [];
  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow"><Link href="/admin">← {a.title}</Link></p>
          <h1>{u.name}</h1>
          <p className="muted">{u.email} · {a.role} : {u.role} · {a.colCreated} {fmtDate(u.created_at, locale)} · {a.colLast} {fmtDate(u.last_login_at, locale)}</p>
        </div>
      </div>
      <section className="stats">
        {[[t.dash.resumes, counts?.resumes], [a.analyses, counts?.analyses], [a.documents, counts?.docs], [a.applications, counts?.apps]].map(([label, value]) => (
          <div key={label} className="card stat"><span>{value}</span><small>{label}</small></div>
        ))}
      </section>
      <section className="card">
        <h2>{a.userFile}</h2>
        {u.advisor_sharing ? (
          <>
            <p className="alert alert-ok">{a.consentOk}</p>
            <ul className="rows">
              {analyses.map((x) => (
                <li key={x.id}>
                  <Link href={`/admin/users/${id}/analyses/${x.id}`} className="row-link">
                    <span className="row-score">{x.score}</span>
                    <span className="row-main">
                      <strong>{x.job_title}</strong>
                      <small>{[x.company, t.market[x.market], fmtDate(x.created_at, locale)].filter(Boolean).join(" · ")}</small>
                    </span>
                    <span className="btn btn-sm">{a.view}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="alert alert-warn">{a.noConsent}</p>
        )}
      </section>
      {u.role !== "admin" && u.id !== admin.id && (
        <form action={adminDeleteUserAction} className="actions">
          <input type="hidden" name="id" value={u.id} />
          <SubmitButton label={a.deleteUser} className="btn btn-danger" confirm={t.common.confirm} />
        </form>
      )}
    </>
  );
}
