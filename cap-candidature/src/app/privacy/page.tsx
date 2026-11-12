import { getT } from "@/lib/i18n";

export default async function Privacy() {
  const { t } = await getT();
  return (
    <article className="card prose">
      <h1>{t.privacy.title}</h1>
      <p className="alert alert-warn">{t.privacy.draft}</p>
      {t.privacy.sections.map(([title, body]) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{body}</p>
        </section>
      ))}
    </article>
  );
}
