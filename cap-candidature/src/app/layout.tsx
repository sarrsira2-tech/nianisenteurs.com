import type { Metadata } from "next";
import "./globals.css";
import { Footer, Header } from "@/components/Header";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Cap Candidature",
  description: "Analyse de CV, lettres de motivation et préparation d'entretien — Canada, France, international.",
  robots: { index: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ t, locale }, user] = await Promise.all([getT(), getCurrentUser()]);
  return (
    <html lang={locale}>
      <body>
        <Header t={t} locale={locale} user={user} />
        <main className="wrap main">{children}</main>
        <Footer t={t} />
      </body>
    </html>
  );
}
