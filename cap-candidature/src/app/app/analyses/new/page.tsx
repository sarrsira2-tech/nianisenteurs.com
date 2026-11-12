import { createAnalysisAction } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/client";
import { requireUser } from "@/lib/auth";
import { listResumes } from "@/lib/data";
import { fmtDate, getT } from "@/lib/i18n";

// L'appel au modèle peut durer plus d'une minute.
export const maxDuration = 300;

export default async function NewAnalysis() {
  const user = await requireUser();
  const { t, locale } = await getT();
  const resumes = await listResumes(user.id);
  const n = t.newAnalysis;
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{n.title}</h1>
          <p className="muted">{n.lead}</p>
        </div>
      </div>
      <ActionForm action={createAnalysisAction} errors={t.errors} className="form card">
        <fieldset>
          <legend>{n.step1}</legend>
          <label>
            {n.upload}
            <input type="file" name="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
            <small>{n.privacy}</small>
          </label>
          {resumes.length > 0 && (
            <label>
              {n.useExisting}
              <select name="resume_id" defaultValue="">
                <option value="">{n.chooseNone}</option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>{r.filename} — {fmtDate(r.created_at, locale)}</option>
                ))}
              </select>
            </label>
          )}
        </fieldset>
        <fieldset>
          <legend>{n.step2}</legend>
          <label>
            {n.jobLabel}
            <textarea name="job" rows={14} required minLength={200} maxLength={30000} />
            <small>{n.jobHint}</small>
          </label>
        </fieldset>
        <fieldset className="grid-2">
          <legend>{n.step3}</legend>
          <label>
            {n.marketLabel}
            <select name="market" defaultValue="ca">
              <option value="ca">{t.market.ca}</option>
              <option value="fr">{t.market.fr}</option>
              <option value="intl">{t.market.intl}</option>
            </select>
          </label>
          <label>
            {n.langLabel}
            <select name="lang" defaultValue={locale}>
              <option value="fr">{n.langFr}</option>
              <option value="en">{n.langEn}</option>
            </select>
          </label>
        </fieldset>
        <SubmitButton label={n.submit} pendingLabel={t.common.working} />
      </ActionForm>
    </>
  );
}
