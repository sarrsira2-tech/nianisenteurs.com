import type { Block } from "./docmodel";
import { renderDocx, renderPdf } from "./export";

export const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).toLowerCase() || "document";

export async function fileResponse(blocks: Block[], footer: string, name: string, format: string | null) {
  const docx = format === "docx";
  const buf = docx ? await renderDocx(blocks, footer) : await renderPdf(blocks, footer);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": docx ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/pdf",
      "Content-Disposition": `attachment; filename="${name}.${docx ? "docx" : "pdf"}"`,
      "Cache-Control": "no-store",
    },
  });
}
