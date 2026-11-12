import Link from "next/link";
import { notFound } from "next/navigation";
import { AnalysisView } from "@/components/AnalysisView";
import { DocumentView } from "@/components/DocumentView";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { getAnalysis, getGeneration, isUuid, listGenerations } from "@/lib/data";
import { q1 } from "@/lib/db";
import { getT } from "@/lib/i18n";

export default async function AdminAnalysis({ params }: { params: Promise<{ id: string; aid: string }> }) {
  const admin = await requireAdmin();
  const { id, aid } = await params;
  if (!isUuid(id)) notFound();
  // Contrôle du consentement à chaque consultation : un accord retiré coupe l'accès immédiatement.
  const u = await q1<{ name: string; advisor_sharing: boolean }>("SELECT name, advisor_sharing FROM users WHERE id = $1", [id]);
  if (!u || !u.advisor_sharing) notFound();
  const a = await getAnalysis(id, aid);
  if (!a) notFound();
  await audit(admin, "admin.view_analysis", id, `analysis=${aid}`);
  const { t } = await getT();
  const gens = await listGenerations(id, aid);
  const docs = await Promise.all(gens.map((g) => getGeneration(id, g.id)));
  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow"><Link href={`/admin/users/${id}`}>← {u.name}</Link> · {t.admin.advisorView}</p>
          <h1>{a.meta.job_title}</h1>
          <p className="muted">{[a.meta.company, t.market[a.meta.market]].filter(Boolean).join(" · ")}</p>
        </div>
      </div>
      <AnalysisView stored={a.stored} t={t} demo={a.meta.provider === "mock"} />
      {docs.map(
        (d) =>
          d && (
            <details key={d.meta.id} className="card">
              <summary><strong>{t.report.gen[d.meta.kind]}</strong></summary>
              <DocumentView kind={d.meta.kind} stored={d.stored} t={t} demo={d.meta.provider === "mock"} />
            </details>
          ),
      )}
    </>
  );
}
