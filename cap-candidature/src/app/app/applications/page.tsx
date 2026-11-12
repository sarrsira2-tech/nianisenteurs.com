import Link from "next/link";
import { addApplicationAction, deleteApplicationAction, updateApplicationAction } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/client";
import { requireUser } from "@/lib/auth";
import { decrypt } from "@/lib/crypto";
import { listApplications } from "@/lib/data";
import { getT } from "@/lib/i18n";

const STATUSES = ["to_apply", "applied", "interview", "offer", "rejected", "withdrawn"] as const;

export default async function Applications() {
  const user = await requireUser();
  const { t } = await getT();
  const apps = await listApplications(user.id);
  const a = t.apps;
  const today = new Date().toISOString().slice(0, 10);
  const statusOptions = STATUSES.map((s) => <option key={s} value={s}>{a.statuses[s]}</option>);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{a.title}</h1>
          <p className="muted">{a.lead}</p>
        </div>
      </div>

      <p className="chips">
        {STATUSES.map((s) => (
          <span key={s} className={`tag as-${s}`}>{a.statuses[s]} · {apps.filter((x) => x.status === s).length}</span>
        ))}
      </p>

      {apps.length === 0 && <p className="card muted">{a.empty}</p>}
      {apps.map((x) => {
        const overdue = x.next_action_at && x.next_action_at < today && !["rejected", "withdrawn", "offer"].includes(x.status);
        return (
          <details key={x.id} className="card app">
            <summary>
              <span className="row-main">
                <strong>{x.title}</strong>
                <small>{[x.company, x.location].filter(Boolean).join(" · ")}</small>
              </span>
              {x.next_action && (
                <span className={`small ${overdue ? "flag" : "muted"}`}>
                  {x.next_action}{x.next_action_at && ` — ${x.next_action_at}`}{overdue && ` (${a.overdue})`}
                </span>
              )}
              <span className={`tag as-${x.status}`}>{a.statuses[x.status as (typeof STATUSES)[number]]}</span>
            </summary>
            <form action={updateApplicationAction} className="form app-form">
              <input type="hidden" name="id" value={x.id} />
              <div className="grid-4">
                <label>{a.status}<select name="status" defaultValue={x.status}>{statusOptions}</select></label>
                <label>{a.appliedAt}<input type="date" name="applied_at" defaultValue={x.applied_at ?? ""} /></label>
                <label>{a.nextAction}<input name="next_action" defaultValue={x.next_action} maxLength={300} /></label>
                <label>{a.nextActionAt}<input type="date" name="next_action_at" defaultValue={x.next_action_at ?? ""} /></label>
              </div>
              <label>{a.notes}<textarea name="notes" rows={3} maxLength={5000} defaultValue={x.notes_enc ? decrypt(x.notes_enc) : ""} /></label>
              <div className="actions">
                <SubmitButton label={a.update} className="btn btn-primary btn-sm" />
                {x.analysis_id && <Link className="btn btn-sm" href={`/app/analyses/${x.analysis_id}`}>{a.analysis}</Link>}
                {x.url && <a className="btn btn-sm" href={x.url} target="_blank" rel="noopener noreferrer">{a.url}</a>}
              </div>
            </form>
            <form action={deleteApplicationAction} className="app-delete">
              <input type="hidden" name="id" value={x.id} />
              <SubmitButton label={t.common.delete} className="btn btn-danger btn-sm" confirm={t.common.confirm} />
            </form>
          </details>
        );
      })}

      <section className="card">
        <h2>{a.add}</h2>
        <ActionForm action={addApplicationAction} errors={t.errors} className="form">
          <div className="grid-3">
            <label>{a.company}<input name="company" required maxLength={200} /></label>
            <label>{a.role}<input name="title" required maxLength={200} /></label>
            <label>{a.location}<input name="location" maxLength={200} /></label>
            <label>{a.url}<input type="url" name="url" placeholder="https://" /></label>
            <label>{a.status}<select name="status" defaultValue="to_apply">{statusOptions}</select></label>
            <label>{a.appliedAt}<input type="date" name="applied_at" /></label>
          </div>
          <SubmitButton label={a.add} />
        </ActionForm>
      </section>
    </>
  );
}
