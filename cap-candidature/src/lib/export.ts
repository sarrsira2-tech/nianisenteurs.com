import PDFDocument from "pdfkit";
import { Document, Packer, Paragraph, TextRun } from "docx";
import type { Block } from "./docmodel";

const INK = "#14213d";
const MUTED = "#5b6475";
const ACCENT = "#9a6b1f";

// Les polices PDF standard couvrent le jeu Windows-1252 (français et anglais
// complets). Les caractères hors de ce jeu sont translittérés ou remplacés.
const MAP: Record<string, string> = { "Σ": "somme", "→": "->", "✓": "+", "✔": "+", "≥": ">=", "≤": "<=", " ": " ", " ": " ", "✦": "*", "▪": "•", "●": "•", "‑": "-" };
const CP1252_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
function pdfSafe(s: string): string {
  return [...s]
    .map((ch) => {
      if (MAP[ch]) return MAP[ch];
      const c = ch.codePointAt(0)!;
      if (c === 10 || (c >= 32 && c <= 126) || (c >= 160 && c <= 255) || CP1252_EXTRA.includes(ch)) return ch;
      const base = ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
      return base.length === 1 && base.charCodeAt(0) < 127 ? base : "?";
    })
    .join("");
}

export function renderPdf(blocks: Block[], footer: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margins: { top: 56, bottom: 64, left: 56, right: 56 }, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    for (const b of blocks) {
      if (b.t === "gap") {
        doc.moveDown(0.8);
        continue;
      }
      const text = pdfSafe(b.text);
      switch (b.t) {
        case "title":
          doc.font("Times-Bold").fontSize(20).fillColor(INK).text(text);
          doc.moveDown(0.2);
          break;
        case "h2":
          doc.moveDown(0.9);
          doc.font("Times-Bold").fontSize(14).fillColor(INK).text(text);
          doc.moveTo(doc.x, doc.y + 2).lineTo(doc.page.width - 56, doc.y + 2).lineWidth(0.5).strokeColor(ACCENT).stroke();
          doc.moveDown(0.5);
          break;
        case "h3":
          doc.moveDown(0.5);
          doc.font("Helvetica-Bold").fontSize(10.5).fillColor(INK).text(text);
          break;
        case "p":
          doc.font("Helvetica").fontSize(10).fillColor("#1f2430").text(text, { lineGap: 2 });
          doc.moveDown(0.4);
          break;
        case "li":
          doc.font("Helvetica").fontSize(10).fillColor("#1f2430").text(`•  ${text}`, { lineGap: 2 });
          doc.moveDown(0.15);
          break;
        case "small":
          doc.font("Helvetica").fontSize(8.5).fillColor(MUTED).text(text, { lineGap: 1 });
          break;
        case "note":
          doc.font("Helvetica-Oblique").fontSize(9).fillColor(ACCENT).text(text, { lineGap: 1 });
          doc.moveDown(0.3);
          break;
        case "kv":
          doc.font("Helvetica-Bold").fontSize(9.5).fillColor(MUTED).text(`${pdfSafe(b.label)} : `, { continued: true, lineGap: 2 });
          doc.font("Helvetica").fillColor("#1f2430").text(text, { lineGap: 2 });
          doc.moveDown(0.15);
          break;
      }
    }

    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(i);
      const y = doc.page.height - 44;
      doc.page.margins.bottom = 0; // évite la création d'une page lors de l'écriture du pied
      doc.font("Helvetica").fontSize(7.5).fillColor(MUTED);
      doc.text(pdfSafe(footer), 56, y, { width: doc.page.width - 160, lineBreak: false });
      doc.text(`${i + 1} / ${range.count}`, doc.page.width - 100, y, { width: 44, align: "right", lineBreak: false });
    }
    doc.end();
  });
}

export function renderDocx(blocks: Block[], footer: string): Promise<Buffer> {
  const ink = INK.slice(1);
  const muted = MUTED.slice(1);
  const accent = ACCENT.slice(1);
  const run = (text: string, o: Partial<{ bold: boolean; italics: boolean; size: number; color: string; font: string }> = {}) =>
    new TextRun({ text, font: o.font ?? "Calibri", size: o.size ?? 21, bold: o.bold, italics: o.italics, color: o.color });
  const children: Paragraph[] = [];
  for (const b of blocks) {
    switch (b.t) {
      case "gap":
        children.push(new Paragraph({ children: [] }));
        break;
      case "title":
        children.push(new Paragraph({ spacing: { after: 80 }, children: [run(b.text, { bold: true, size: 38, color: ink, font: "Georgia" })] }));
        break;
      case "h2":
        children.push(
          new Paragraph({
            spacing: { before: 280, after: 120 },
            border: { bottom: { style: "single", size: 4, color: accent, space: 2 } },
            children: [run(b.text, { bold: true, size: 27, color: ink, font: "Georgia" })],
          }),
        );
        break;
      case "h3":
        children.push(new Paragraph({ spacing: { before: 160, after: 40 }, children: [run(b.text, { bold: true, size: 22, color: ink })] }));
        break;
      case "p":
        children.push(new Paragraph({ spacing: { after: 120 }, children: [run(b.text)] }));
        break;
      case "li":
        children.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 40 }, children: [run(b.text)] }));
        break;
      case "small":
        children.push(new Paragraph({ spacing: { after: 20 }, children: [run(b.text, { size: 18, color: muted })] }));
        break;
      case "note":
        children.push(new Paragraph({ spacing: { after: 80 }, children: [run(b.text, { size: 19, italics: true, color: accent })] }));
        break;
      case "kv":
        children.push(new Paragraph({ spacing: { after: 40 }, children: [run(`${b.label} : `, { bold: true, size: 20, color: muted }), run(b.text, { size: 20 })] }));
        break;
    }
  }
  children.push(new Paragraph({ spacing: { before: 400 }, children: [run(footer, { size: 15, color: muted })] }));
  return Packer.toBuffer(new Document({ sections: [{ properties: { page: { margin: { top: 1100, bottom: 1100, left: 1100, right: 1100 } } }, children }] }));
}
