import type { StoredGeneration } from "@/lib/data";
import type { CoverLetter, GenerationKind, InterviewPrep, OptimizedCv } from "@/lib/ai/schemas";
import type { Dict } from "@/lib/i18n";

export function DocumentView({ kind, stored, t, demo }: { kind: GenerationKind; stored: StoredGeneration; t: Dict; demo: boolean }) {
  const d = t.doc;
  const banner = demo && (
    <p className="alert alert-warn">
      <strong>{t.common.demoBadge}.</strong> {t.common.demoNote}
    </p>
  );
  const numbers = stored.numbers.length > 0 && (
    <p className="alert alert-warn">
      <strong>{d.numbers} :</strong> {stored.numbers.join(", ")}
    </p>
  );

  if (kind === "optimized_cv") {
    const cv = stored.content as OptimizedCv;
    return (
      <>
        {banner}
        {numbers}
        <section className="card paper">
          <h2 className="paper-name">{cv.full_name}</h2>
          {cv.headline && <p className="paper-headline">{cv.headline}</p>}
          {cv.contact_line && <p className="muted small">{cv.contact_line}</p>}
          {cv.summary && <p>{cv.summary}</p>}
          {cv.sections.map((s, i) => (
            <div key={i}>
              <h3 className="paper-section">{s.title}</h3>
              {s.entries.map((e, j) => (
                <div key={j} className="paper-entry">
                  {e.heading && <h4>{e.heading}</h4>}
                  {e.subheading && <p className="muted small">{e.subheading}</p>}
                  <ul>{e.bullets.map((b, k) => <li key={k}>{b}</li>)}</ul>
                </div>
              ))}
            </div>
          ))}
        </section>
        {cv.to_complete.length > 0 && (
          <section className="card">
            <h2>{d.toComplete}</h2>
            <ul>{cv.to_complete.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </section>
        )}
        {cv.changes.length > 0 && (
          <section className="card">
            <h2>{d.changes}</h2>
            <ul>{cv.changes.map((c, i) => <li key={i}><b>{c.change}</b>{c.reason && <> — {c.reason}</>}</li>)}</ul>
          </section>
        )}
      </>
    );
  }

  if (kind === "cover_letter") {
    const l = stored.content as CoverLetter;
    return (
      <>
        {banner}
        {numbers}
        <section className="card paper">
          <p><b>{d.subject} :</b> {l.subject}</p>
          <p>{l.greeting}</p>
          {l.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          <p>{l.closing}</p>
          <p>{l.signature}</p>
        </section>
        {l.to_personalize.length > 0 && (
          <section className="card">
            <h2>{d.toPersonalize}</h2>
            <ul>{l.to_personalize.map((x, i) => <li key={i}>{x}</li>)}</ul>
          </section>
        )}
      </>
    );
  }

  const p = stored.content as InterviewPrep;
  return (
    <>
      {banner}
      <section className="card">
        <h2>{d.pitch}</h2>
        <p>{p.pitch}</p>
      </section>
      <section className="card">
        <h2>{d.questions}</h2>
        <ol className="recs">
          {p.questions.map((q, i) => (
            <li key={i}>
              <div className="req-head">
                <h3>{q.question}</h3>
                <span className={`tag ${q.category === "gap" ? "tag-warn" : ""}`}>{d.cat[q.category]}</span>
              </div>
              <p className="small"><b>{d.whyAsked} :</b> {q.why_asked}</p>
              <p className="small"><b>{d.guidance} :</b> {q.answer_guidance}</p>
              {q.cv_anchor && <p className="quote"><b>{d.anchor}</b> {q.cv_anchor}</p>}
            </li>
          ))}
        </ol>
      </section>
      {p.questions_to_ask.length > 0 && (
        <section className="card">
          <h2>{d.toAsk}</h2>
          <ul>{p.questions_to_ask.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
      )}
    </>
  );
}
