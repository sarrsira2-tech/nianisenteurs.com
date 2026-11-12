import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MIN_CV_CHARS = 300;
export const MAX_CV_CHARS = 60_000;

export type ExtractError = "too_large" | "unsupported" | "unreadable" | "too_short" | "too_long";
export type Extracted = { ok: true; kind: "pdf" | "docx"; text: string } | { ok: false; error: ExtractError };

// Le type est déterminé par la signature binaire, pas par l'extension déclarée.
function sniff(buf: Buffer): "pdf" | "docx" | null {
  if (buf.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) return "docx";
  return null;
}

export function cleanText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t ]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractResume(buf: Buffer): Promise<Extracted> {
  if (buf.length > MAX_FILE_BYTES) return { ok: false, error: "too_large" };
  const kind = sniff(buf);
  if (!kind) return { ok: false, error: "unsupported" };
  let text: string;
  try {
    if (kind === "pdf") {
      const pdf = await getDocumentProxy(new Uint8Array(buf));
      // Une page par bloc : les sauts de ligne internes sont conservés pour la lisibilité.
      text = (await extractText(pdf, { mergePages: false })).text.join("\n\n");
    } else {
      text = (await mammoth.extractRawText({ buffer: buf })).value;
    }
  } catch {
    return { ok: false, error: "unreadable" };
  }
  text = cleanText(text);
  // Un PDF scanné (image) ne contient pas de texte : on le dit plutôt que d'analyser du vide.
  if (text.length < MIN_CV_CHARS) return { ok: false, error: "too_short" };
  if (text.length > MAX_CV_CHARS) return { ok: false, error: "too_long" };
  return { ok: true, kind, text };
}
