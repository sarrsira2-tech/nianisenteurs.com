import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteAnalysisAction, generateAction, trackAnalysisAction } from "@/app/actions";
import { AnalysisView } from "@/components/AnalysisView";
import { SubmitButton } from "@/components/client";
import { requireUser } from "@/lib/auth";
import { getAnalysis, listGenerations } from "@/lib/data";
import { q1 } from "@/lib/db";
import { fmtDate, getT } from "@/lib/i18n";
import type { GenerationKind } from "@/lib/ai/schemas";

export const maxDuration = 300;
const KINDS: GenerationKind[] = ["optimized_cv", "cover_letter", "interview_prep"];

export default async function AnalysisPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { error } = await searchParams;
  const a = await getAnalysis(user.id, id);
  if (!a) notFound();
  const { t, locale } = await getT();
  const [gens, tracked] = await Promise.all([
    listGenerations(user.id, id),
    q1("SELECT 1 FROM applications WHERE user_id = $1 AND analysis_id = $2", [user.id, id]),
  ]);
  const r = t.report;
  const errors = t.errors as Record<string, string>;
  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{r.title}</p>
          <h1>{a.meta.job_title}</h1>
          <p className="muted">
            {[a.meta.company, t.market[a.meta.market], `${r.generatedOn} ${fmtDate(a.meta.created_at, locale)}`].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="actions">
          <a className="btn btn-primary" href={`/api/export/analysis/${id}?format=pdf`}>{r.downloadReport} · {t.common.pdf}</a>
          <a className="btn" href={`/api/export/analysis/${id}?format=docx`}>{t.common.docx}</a>
        </div>
      </div>

      {error && <p className="alert alert-error" role="alert">{errors[error] ?? errors.generic}</p>}

      <AnalysisView stored={a.stored} t={t} demo={a.meta.provider === "mock"} />

      <section className="card">
        <h2>{r.documents}</h2>
        <p className="muted">{r.documentsLead}</p>
        <div className="grid-3">
          {KINDS.map((kind) => {
            const existing = gens.filter((g) => g.kind === kind);
            return (
              <div key={kind} className="doc-tile">
                <h3>{r.gen[kind]}</h3>
                {existing.map((g) => (
                  <Link key={g.id} href={`/app/documents/${g.id}`} className="doc-link">
                    {t.common.open} — {fmtDate(g.created_at, locale)}
                  </Link>
                ))}
                <form action={generateAction}>
                  <input type="hidden" name="analysis_id" value={id} />
                  <input type="hidden" name="kind" value={kind} />
                  <SubmitButton
                    label={existing.length ? r.regenerate : r.generate}
                    pendingLabel={t.common.working}
                    className={existing.length ? "btn btn-sm" : "btn btn-primary btn-sm"}
                  />
                </form>
              </div>
            );
          })}
        </div>
      </section>

      <section className="actions spread">
        {tracked ? (
          <Link href="/app/applications" className="btn">✓ {r.tracked}</Link>
        ) : (
          <form action={trackAnalysisAction}>
            <input type="hidden" name="analysis_id" value={id} />
            <SubmitButton label={r.track} className="btn" />
          </form>
        )}
        <form action={deleteAnalysisAction}>
          <input type="hidden" name="id" value={id} />
          <SubmitButton label={r.deleteAnalysis} className="btn btn-danger" confirm={t.common.confirm} />
        </form>
      </section>
    </>
  );
}
