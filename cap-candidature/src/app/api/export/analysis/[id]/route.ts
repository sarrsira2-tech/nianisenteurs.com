import { getCurrentUser } from "@/lib/auth";
import { getAnalysis } from "@/lib/data";
import { analysisBlocks } from "@/lib/docmodel";
import { fileResponse, slug } from "@/lib/download";
import { dicts, fmtDate } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const a = await getAnalysis(user.id, (await params).id);
  if (!a) return new Response("Not found", { status: 404 });
  const t = dicts[a.meta.lang]; // le rapport est rédigé dans la langue de l'analyse
  const blocks = analysisBlocks(a.stored.result, a.stored.scoring, t, {
    date: fmtDate(a.meta.created_at, a.meta.lang),
    market: t.market[a.meta.market],
    demo: a.meta.provider === "mock",
  });
  return fileResponse(blocks, t.export.footer, `analyse-${slug(a.meta.job_title)}`, new URL(req.url).searchParams.get("format"));
}
