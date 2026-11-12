import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";

export default async function Landing() {
  if (await getCurrentUser()) redirect("/app");
  const { t } = await getT();
  const l = t.landing;
  return (
    <>
      <section className="hero">
        <p className="eyebrow">{l.eyebrow}</p>
        <h1>{l.title}</h1>
        <p className="lead">{l.lead}</p>
        <p className="actions">
          <Link href="/register" className="btn btn-primary">{l.cta}</Link>
          <Link href="/login" className="btn">{l.secondary}</Link>
        </p>
      </section>
      <section className="grid-2">
        {[[l.f1t, l.f1d], [l.f2t, l.f2d], [l.f3t, l.f3d], [l.f4t, l.f4d]].map(([title, desc]) => (
          <article key={title} className="card">
            <h2>{title}</h2>
            <p>{desc}</p>
          </article>
        ))}
      </section>
      <section className="card">
        <h2>{l.how}</h2>
        <ol className="steps">
          {[l.s1, l.s2, l.s3, l.s4].map((s) => <li key={s}>{s}</li>)}
        </ol>
      </section>
    </>
  );
}
