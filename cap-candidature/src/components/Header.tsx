import Link from "next/link";
import { logoutAction, setLocaleAction } from "@/app/actions";
import type { User } from "@/lib/auth";
import type { Dict, Locale } from "@/lib/i18n";

export function Header({ t, locale, user }: { t: Dict; locale: Locale; user: User | null }) {
  const other = locale === "fr" ? "en" : "fr";
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link href={user ? "/app" : "/"} className="brand">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>
            <strong>{t.brand}</strong>
            <small>{t.tagline}</small>
          </span>
        </Link>
        <nav aria-label="Navigation">
          {user ? (
            <>
              <Link href="/app">{t.nav.dashboard}</Link>
              <Link href="/app/analyses/new">{t.nav.newAnalysis}</Link>
              <Link href="/app/applications">{t.nav.applications}</Link>
              <Link href="/app/account">{t.nav.account}</Link>
              {user.role === "admin" && <Link href="/admin">{t.nav.admin}</Link>}
              <form action={logoutAction}>
                <button className="linklike">{t.nav.logout}</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login">{t.nav.login}</Link>
              <Link href="/register" className="btn btn-primary btn-sm">{t.nav.register}</Link>
            </>
          )}
          <form action={setLocaleAction}>
            <input type="hidden" name="locale" value={other} />
            <button className="lang" aria-label={other === "en" ? "Switch to English" : "Passer en français"}>
              {other.toUpperCase()}
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}

export function Footer({ t }: { t: Dict }) {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <span>© {new Date().getFullYear()} {t.brand}</span>
        <Link href="/privacy">{t.nav.privacy}</Link>
      </div>
    </footer>
  );
}
