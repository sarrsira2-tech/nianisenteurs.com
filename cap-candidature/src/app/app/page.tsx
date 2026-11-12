import Link from "next/link";
import { deleteResumeAction } from "@/app/actions";
import { SubmitButton } from "@/components/client";
import { requireUser } from "@/lib/auth";
import { listAnalyses, listResumes, purgeExpired } from "@/lib/data";
import { fmtDate, getT } from "@/lib/i18n";
import { quotaStatus } from "@/lib/quota";

export default async function Dashboard() {
  const user = await requireUser();
  const { t, locale } = await getT();
  await purgeExpired(user.id);
  const [analyses, resumes, quota] = await Promise.all([listAnalyses(user.id), listResumes(user.id), quotaStatus(user)]);
  const d = t.dash;
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{d.hello}, {user.name.split(" ")[0]}</h1>
          <p className="muted">{d.intro}</p>
        </div>
        <Link href="/app/analyses/new" className="btn btn-primary">{t.nav.newAnalysis}</Link>
      </div>

      <section className="card">
        <h2>{d.analyses}</h2>
        {analyses.length === 0 ? (
          <p className="muted">{d.noAnalyses}</p>
        ) : (
          <ul className="rows">
            {analyses.map((a) => (
              <li key={a.id}>
                <Link href={`/app/analyses/${a.id}`} className="row-link">
                  <span className="row-score">{a.score}</span>
                  <span className="row-main">
                    <strong>{a.job_title}</strong>
                    <small>{[a.company, t.market[a.market], fmtDate(a.created_at, locale)].filter(Boolean).join(" · ")}</small>
                  </span>
                  {a.provider === "mock" && <span className="tag tag-warn">{t.common.demoBadge}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>{d.resumes}</h2>
        <p className="muted small">{d.resumeNote}</p>
        {resumes.length === 0 ? (
          <p className="muted">{d.noResumes}</p>
        ) : (
          <ul className="rows">
            {resumes.map((r) => (
              <li key={r.id} className="row-flat">
                <span className="row-main">
                  <strong>{r.filename}</strong>
                  <small>
                    {r.kind.toUpperCase()} · {r.char_count.toLocaleString(locale)} {d.chars} · {d.expires} {fmtDate(r.expires_at, locale)}
                  </small>
                </span>
                <form action={deleteResumeAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <SubmitButton label={t.common.delete} className="btn btn-danger btn-sm" confirm={t.common.confirm} />
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      {Number.isFinite(quota.limit) && (
        <p className="muted small">{d.quota} : {quota.used} / {quota.limit}</p>
      )}
    </>
  );
}
