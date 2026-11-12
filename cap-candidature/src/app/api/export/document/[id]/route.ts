import { getCurrentUser } from "@/lib/auth";
import type { CoverLetter, InterviewPrep, OptimizedCv } from "@/lib/ai/schemas";
import { getAnalysis, getGeneration } from "@/lib/data";
import { cvBlocks, interviewBlocks, letterBlocks, type Block } from "@/lib/docmodel";
import { fileResponse, slug } from "@/lib/download";
import { dicts } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const g = await getGeneration(user.id, (await params).id);
  if (!g) return new Response("Not found", { status: 404 });
  const a = await getAnalysis(user.id, g.meta.analysis_id);
  if (!a) return new Response("Not found", { status: 404 });
  const t = dicts[a.meta.lang];
  let blocks: Block[];
  if (g.meta.kind === "optimized_cv") blocks = cvBlocks(g.stored.content as OptimizedCv, t, g.stored.numbers);
  else if (g.meta.kind === "cover_letter") blocks = letterBlocks(g.stored.content as CoverLetter, t);
  else blocks = interviewBlocks(g.stored.content as InterviewPrep, t, a.meta.job_title);
  if (g.meta.provider === "mock") blocks.unshift({ t: "note", text: `${t.common.demoBadge} — ${t.common.demoNote}` });
  const prefix = { optimized_cv: "cv", cover_letter: "lettre", interview_prep: "entretien" }[g.meta.kind];
  return fileResponse(blocks, t.export.footer, `${prefix}-${slug(a.meta.job_title)}`, new URL(req.url).searchParams.get("format"));
}
