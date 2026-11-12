import { deleteAccountAction, deleteAllDocumentsAction, setLocaleAction, setSharingAction } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/client";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { fmtDate, getT } from "@/lib/i18n";
import type { Dict } from "@/lib/i18n";

export default async function Account({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const user = await requireUser();
  const { t, locale } = await getT();
  const { saved } = await searchParams;
  const consents = await q<{ kind: keyof Dict["account"]["consentKinds"]; version: string; granted: boolean; created_at: Date }>(
    "SELECT kind, version, granted, created_at FROM consents WHERE user_id = $1 ORDER BY created_at DESC",
    [user.id],
  );
  const a = t.account;
  return (
    <>
      <div className="page-head"><h1>{a.title}</h1></div>
      {saved && <p className="alert alert-ok">{a.saved}</p>}

      <section className="card">
        <h2>{a.profile}</h2>
        <p><strong>{user.name}</strong> — {user.email}</p>
        <form action={setLocaleAction} className="actions">
          <label className="inline">
            {a.language}
            <select name="locale" defaultValue={locale}>
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </label>
          <SubmitButton label={t.common.save} className="btn btn-sm" />
        </form>
      </section>

      <section className="card">
        <h2>{a.sharing}</h2>
        <p>{a.sharingDesc}</p>
        <form action={setSharingAction} className="actions">
          <span className={`tag ${user.advisor_sharing ? "st-demonstrated" : ""}`}>{user.advisor_sharing ? a.sharingOn : a.sharingOff}</span>
          <input type="hidden" name="granted" value={user.advisor_sharing ? "false" : "true"} />
          <SubmitButton label={user.advisor_sharing ? a.disable : a.enable} className="btn btn-sm" />
        </form>
      </section>

      <section className="card">
        <h2>{a.data}</h2>
        <p className="muted small">{a.retention}</p>
        <div className="stack">
          <div>
            <a className="btn" href="/api/account/export">{a.export}</a>
            <p className="muted small">{a.exportDesc}</p>
          </div>
          <form action={deleteAllDocumentsAction}>
            <SubmitButton label={a.deleteDocs} className="btn btn-danger" confirm={t.common.confirm} />
            <p className="muted small">{a.deleteDocsDesc}</p>
          </form>
        </div>
      </section>

      <section className="card card-danger">
        <h2>{a.deleteAccount}</h2>
        <p>{a.deleteAccountDesc}</p>
        <ActionForm action={deleteAccountAction} errors={t.errors} className="form">
          <label>{a.deletePassword}<input type="password" name="password" autoComplete="current-password" required /></label>
          <SubmitButton label={a.deleteAccount} className="btn btn-danger" confirm={t.common.confirm} />
        </ActionForm>
      </section>

      <section className="card">
        <h2>{a.consents}</h2>
        <ul className="plain small">
          {consents.map((c, i) => (
            <li key={i}>
              {fmtDate(c.created_at, locale)} — {a.consentKinds[c.kind]} : <strong>{c.granted ? a.granted : a.withdrawn}</strong> (v{c.version})
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
