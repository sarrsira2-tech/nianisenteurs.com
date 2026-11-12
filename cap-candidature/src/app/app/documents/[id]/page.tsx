import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteGenerationAction } from "@/app/actions";
import { DocumentView } from "@/components/DocumentView";
import { SubmitButton } from "@/components/client";
import { requireUser } from "@/lib/auth";
import { getAnalysis, getGeneration } from "@/lib/data";
import { getT } from "@/lib/i18n";

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const g = await getGeneration(user.id, id);
  if (!g) notFound();
  const a = await getAnalysis(user.id, g.meta.analysis_id);
  const { t } = await getT();
  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow"><Link href={`/app/analyses/${g.meta.analysis_id}`}>← {t.doc.backToAnalysis}</Link></p>
          <h1>{t.report.gen[g.meta.kind]}</h1>
          <p className="muted">{a?.meta.job_title}</p>
        </div>
        <div className="actions">
          <a className="btn btn-primary" href={`/api/export/document/${id}?format=docx`}>{t.common.download} · {t.common.docx}</a>
          <a className="btn" href={`/api/export/document/${id}?format=pdf`}>{t.common.pdf}</a>
        </div>
      </div>
      <DocumentView kind={g.meta.kind} stored={g.stored} t={t} demo={g.meta.provider === "mock"} />
      <form action={deleteGenerationAction} className="actions">
        <input type="hidden" name="id" value={id} />
        <SubmitButton label={t.doc.deleteDoc} className="btn btn-danger" confirm={t.common.confirm} />
      </form>
    </>
  );
}
