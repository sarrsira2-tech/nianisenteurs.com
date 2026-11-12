import type { Dict } from "./i18n/fr";
import type { AnalysisResult, CoverLetter, InterviewPrep, OptimizedCv } from "./ai/schemas";
import type { Scoring } from "./scoring";

// Modèle de document intermédiaire : une seule description, deux rendus (PDF, DOCX).
export type Block =
  | { t: "title" | "h2" | "h3" | "p" | "li" | "note" | "small"; text: string }
  | { t: "kv"; label: string; text: string }
  | { t: "gap" };

const pts = (n: number) => String(Math.round(n * 10) / 10).replace(/\.0$/, "");

export function analysisBlocks(
  result: AnalysisResult,
  scoring: Scoring,
  t: Dict,
  meta: { date: string; market: string; demo: boolean },
): Block[] {
  const b: Block[] = [
    { t: "title", text: `${t.report.title} — ${result.job.title}` },
    { t: "small", text: [result.job.company, meta.market, `${t.report.generatedOn} ${meta.date}`].filter(Boolean).join(" · ") },
  ];
  if (meta.demo) b.push({ t: "note", text: `${t.common.demoBadge} — ${t.common.demoNote}` });
  b.push(
    { t: "h2", text: `${t.report.index} : ${scoring.score} / 100` },
    { t: "note", text: t.report.indexNote },
    { t: "small", text: t.report.formula },
    { t: "small", text: t.report.weights },
    { t: "small", text: t.report.credits },
    { t: "small", text: t.report.capRule },
    { t: "small", text: `${t.report.earned} : ${pts(scoring.earned)} / ${pts(scoring.total)}` },
  );
  if (result.job.summary) b.push({ t: "h2", text: t.report.summary }, { t: "p", text: result.job.summary });

  b.push({ t: "h2", text: t.report.requirements });
  result.requirements.forEach((r, i) => {
    const s = scoring.items[i];
    b.push(
      { t: "h3", text: `${i + 1}. ${r.label}` },
      {
        t: "small",
        text: `${t.report.importance[r.importance]} · ${t.report.status[r.status]}${s.capped ? ` (${t.report.capped})` : ""} · ${pts(s.weight * s.credit)} / ${s.weight}`,
      },
    );
    if (r.job_evidence) b.push({ t: "kv", label: t.report.jobSays, text: `« ${r.job_evidence} »` });
    if (r.cv_evidence)
      b.push({
        t: "kv",
        label: t.report.cvSays,
        text: `« ${r.cv_evidence} »${s.verified ? "" : ` — ${t.report.unverified}`}`,
      });
    if (r.comment) b.push({ t: "p", text: r.comment });
  });

  if (result.strengths.length) {
    b.push({ t: "h2", text: t.report.strengths });
    result.strengths.forEach((s) => b.push({ t: "li", text: s }));
  }
  b.push({ t: "h2", text: t.report.recommendations });
  result.recommendations.forEach((r, i) => {
    b.push(
      { t: "h3", text: `${i + 1}. ${r.action}` },
      { t: "small", text: `${t.report.priority[r.priority]} · ${r.section}${r.requires_candidate_input ? ` · ${t.report.needsInput}` : ""}` },
      { t: "kv", label: t.report.why, text: r.rationale },
    );
    if (r.example) b.push({ t: "kv", label: t.report.example, text: r.example });
  });
  if (result.missing_keywords.length)
    b.push(
      { t: "h2", text: t.report.keywords },
      { t: "p", text: result.missing_keywords.join(" · ") },
      { t: "small", text: t.report.keywordsNote },
    );
  if (result.format_observations.length) {
    b.push({ t: "h2", text: t.report.format });
    result.format_observations.forEach((s) => b.push({ t: "li", text: s }));
  }
  if (result.cautions.length) {
    b.push({ t: "h2", text: t.report.cautions });
    result.cautions.forEach((s) => b.push({ t: "li", text: s }));
  }
  return b;
}

export function cvBlocks(cv: OptimizedCv, t: Dict, numbers: string[]): Block[] {
  const b: Block[] = [{ t: "title", text: cv.full_name }];
  if (cv.headline) b.push({ t: "h3", text: cv.headline });
  if (cv.contact_line) b.push({ t: "small", text: cv.contact_line });
  if (cv.summary) b.push({ t: "gap" }, { t: "p", text: cv.summary });
  for (const s of cv.sections) {
    b.push({ t: "h2", text: s.title });
    for (const e of s.entries) {
      if (e.heading) b.push({ t: "h3", text: e.heading });
      if (e.subheading) b.push({ t: "small", text: e.subheading });
      e.bullets.forEach((x) => b.push({ t: "li", text: x }));
    }
  }
  // Annexe de validation : à retirer par le candidat avant envoi.
  b.push({ t: "gap" }, { t: "h2", text: `— ${t.doc.toComplete} —` });
  if (numbers.length) b.push({ t: "note", text: `${t.doc.numbers} : ${numbers.join(", ")}` });
  cv.to_complete.forEach((x) => b.push({ t: "li", text: x }));
  if (cv.changes.length) {
    b.push({ t: "h2", text: `— ${t.doc.changes} —` });
    cv.changes.forEach((c) => b.push({ t: "li", text: c.reason ? `${c.change} — ${c.reason}` : c.change }));
  }
  return b;
}

export function letterBlocks(l: CoverLetter, t: Dict): Block[] {
  const b: Block[] = [{ t: "kv", label: t.doc.subject, text: l.subject }, { t: "gap" }, { t: "p", text: l.greeting }];
  l.paragraphs.forEach((p) => b.push({ t: "p", text: p }));
  b.push({ t: "p", text: l.closing }, { t: "gap" }, { t: "p", text: l.signature });
  if (l.to_personalize.length) {
    b.push({ t: "gap" }, { t: "h2", text: `— ${t.doc.toPersonalize} —` });
    l.to_personalize.forEach((x) => b.push({ t: "li", text: x }));
  }
  return b;
}

export function interviewBlocks(p: InterviewPrep, t: Dict, jobTitle: string): Block[] {
  const b: Block[] = [
    { t: "title", text: `${t.report.gen.interview_prep} — ${jobTitle}` },
    { t: "h2", text: t.doc.pitch },
    { t: "p", text: p.pitch },
    { t: "h2", text: t.doc.questions },
  ];
  p.questions.forEach((q, i) => {
    b.push(
      { t: "h3", text: `${i + 1}. ${q.question}` },
      { t: "small", text: t.doc.cat[q.category] },
      { t: "kv", label: t.doc.whyAsked, text: q.why_asked },
      { t: "kv", label: t.doc.guidance, text: q.answer_guidance },
    );
    if (q.cv_anchor) b.push({ t: "kv", label: t.doc.anchor, text: q.cv_anchor });
  });
  if (p.questions_to_ask.length) {
    b.push({ t: "h2", text: t.doc.toAsk });
    p.questions_to_ask.forEach((x) => b.push({ t: "li", text: x }));
  }
  return b;
}
