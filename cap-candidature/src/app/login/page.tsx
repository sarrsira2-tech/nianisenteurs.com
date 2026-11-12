import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/client";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";

export default async function Login() {
  if (await getCurrentUser()) redirect("/app");
  const { t } = await getT();
  return (
    <section className="card narrow">
      <h1>{t.auth.loginTitle}</h1>
      <ActionForm action={loginAction} errors={t.errors} className="form">
        <label>{t.auth.email}<input type="email" name="email" autoComplete="email" required /></label>
        <label>{t.auth.password}<input type="password" name="password" autoComplete="current-password" required /></label>
        <SubmitButton label={t.auth.submitLogin} pendingLabel={t.common.working} />
      </ActionForm>
      <p className="muted">{t.auth.noAccount} <Link href="/register">{t.nav.register}</Link></p>
    </section>
  );
}
