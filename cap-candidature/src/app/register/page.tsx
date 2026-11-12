import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/client";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";

export default async function Register() {
  if (await getCurrentUser()) redirect("/app");
  const { t } = await getT();
  const a = t.auth;
  return (
    <section className="card narrow">
      <h1>{a.registerTitle}</h1>
      <ActionForm action={registerAction} errors={t.errors} className="form">
        <label>{a.name}<input name="name" autoComplete="name" required maxLength={120} /></label>
        <label>{a.email}<input type="email" name="email" autoComplete="email" required /></label>
        <label>
          {a.password}
          <input type="password" name="password" autoComplete="new-password" required minLength={12} />
          <small>{a.passwordHint}</small>
        </label>
        <label className="check">
          <input type="checkbox" name="consent_terms" required />
          <span>{a.consentTerms} (<Link href="/privacy" target="_blank">{t.nav.privacy}</Link>)</span>
        </label>
        <label className="check">
          <input type="checkbox" name="consent_ai" required />
          <span>{a.consentAi}</span>
        </label>
        <p className="muted small">{a.consentNote}</p>
        <SubmitButton label={a.submitRegister} pendingLabel={t.common.working} />
      </ActionForm>
      <p className="muted">{a.haveAccount} <Link href="/login">{t.nav.login}</Link></p>
    </section>
  );
}
