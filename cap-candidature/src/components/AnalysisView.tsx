import type { StoredAnalysis } from "@/lib/data";
import type { Dict } from "@/lib/i18n";

const pts = (n: number) => String(Math.round(n * 10) / 10).replace(/\.0$/, "");

export function AnalysisView({ stored, t, demo }: { stored: StoredAnalysis; t: Dict; demo: boolean }) {
  const { result, scoring } = stored;
  const r = t.report;
  return (
    <>
      {demo && (
        <p className="alert alert-warn">
          <strong>{t.common.demoBadge}.</strong> {t.common.demoNote}
        </p>
      )}

      <section className="card score-card">
        <div className="score" aria-label={`${r.index} ${scoring.score} / 100`}>
          <span className="score-num">{scoring.score}</span>
          <span className="score-den">/ 100</span>
        </div>
        <div>
          <h2>{r.index}</h2>
          <p className="muted">{r.indexNote}</p>
          <div className="meter" aria-hidden="true">
            <span style={{ width: `${scoring.score}%` }} />
          </div>
          <details>
            <summary>{r.how}</summary>
            <p className="formula">{r.formula}</p>
            <ul className="plain small">
              <li>{r.weights}</li>
              <li>{r.credits}</li>
              <li>{r.capRule}</li>
              <li>
                <strong>
                  {r.earned} : {pts(scoring.earned)} / {pts(scoring.total)}
                </strong>
              </li>
            </ul>
            <table className="mini">
              <thead>
                <tr>
                  <th>{r.colImp}</th>
                  <th>{r.status.demonstrated}</th>
                  <th>{r.status.partial}</th>
                  <th>{r.status.absent}</th>
                </tr>
              </thead>
              <tbody>
                {(["essential", "important", "nice_to_have"] as const).map((k) => (
                  <tr key={k}>
                    <td>{r.importance[k]}</td>
                    <td>{scoring.byImportance[k].demonstrated}</td>
                    <td>{scoring.byImportance[k].partial}</td>
                    <td>{scoring.byImportance[k].absent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>
      </section>

      {result.job.summary && (
        <section className="card">
          <h2>{r.summary}</h2>
          <p>{result.job.summary}</p>
        </section>
      )}

      <section className="card">
        <h2>{r.requirements}</h2>
        <ol className="reqs">
          {result.requirements.map((q, i) => {
            const s = scoring.items[i];
            return (
              <li key={i} className={`req req-${q.status}`}>
                <div className="req-head">
                  <h3>{q.label}</h3>
                  <span className={`tag imp-${q.importance}`}>{r.importance[q.importance]}</span>
                  <span className={`tag st-${q.status}`}>{r.status[q.status]}</span>
                  <span className="points">
                    {pts(s.weight * s.credit)} / {s.weight}
                    {s.capped && <em> · {r.capped}</em>}
                  </span>
                </div>
                {q.job_evidence && (
                  <p className="quote">
                    <b>{r.jobSays}</b> « {q.job_evidence} »
                  </p>
                )}
                {q.cv_evidence && (
                  <p className="quote">
                    <b>{r.cvSays}</b> « {q.cv_evidence} »
                    {!s.verified && <span className="flag"> ⚠ {r.unverified}</span>}
                  </p>
                )}
                {q.comment && <p className="small">{q.comment}</p>}
              </li>
            );
          })}
        </ol>
      </section>

      {result.strengths.length > 0 && (
        <section className="card">
          <h2>{r.strengths}</h2>
          <ul>{result.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </section>
      )}

      <section className="card">
        <h2>{r.recommendations}</h2>
        <ol className="recs">
          {result.recommendations.map((x, i) => (
            <li key={i}>
              <div className="req-head">
                <h3>{x.action}</h3>
                <span className={`tag pr-${x.priority}`}>{r.priority[x.priority]}</span>
                <span className="tag">{x.section}</span>
                {x.requires_candidate_input && <span className="tag tag-warn">{r.needsInput}</span>}
              </div>
              <p className="small"><b>{r.why} :</b> {x.rationale}</p>
              {x.example && <p className="example"><b>{r.example} :</b> {x.example}</p>}
            </li>
          ))}
        </ol>
      </section>

      {result.missing_keywords.length > 0 && (
        <section className="card">
          <h2>{r.keywords}</h2>
          <p className="chips">{result.missing_keywords.map((k, i) => <span key={i} className="tag">{k}</span>)}</p>
          <p className="muted small">{r.keywordsNote}</p>
        </section>
      )}
      {result.format_observations.length > 0 && (
        <section className="card">
          <h2>{r.format}</h2>
          <ul>{result.format_observations.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </section>
      )}
      {result.cautions.length > 0 && (
        <section className="card card-muted">
          <h2>{r.cautions}</h2>
          <ul>{result.cautions.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </section>
      )}
    </>
  );
}
