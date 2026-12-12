import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { InterviewReport } from "@/types/interview";

function sanitizeAscii(input: string): string {
  // Built-in PDF fonts only support Latin/ASCII cleanly (per README known limits)
  return input.replace(/[^\x20-\x7E\n]/g, "?");
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = sanitizeAscii(text).split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateReportPdf(
  report: InterviewReport
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  let page = pdfDoc.addPage([612, 792]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  let y = 740;
  const marginX = 50;

  const ensureSpace = (needed: number) => {
    if (y - needed < 50) {
      page = pdfDoc.addPage([612, 792]);
      y = 740;
    }
  };

  page.drawText("AI Immersive Interviewer - Assessment Report", {
    x: marginX,
    y,
    size: 18,
    font: fontBold,
    color: rgb(0.08, 0.35, 0.58),
  });
  y -= 28;

  page.drawText(
    sanitizeAscii(
      `${report.roleTitle} (${report.track.toUpperCase()} / ${report.difficulty.toUpperCase()})`
    ),
    { x: marginX, y, size: 13, font: fontBold, color: rgb(0.1, 0.12, 0.16) }
  );
  y -= 20;

  page.drawText(
    sanitizeAscii(
      `Overall Score: ${report.overallScore}/100  |  Recommendation: ${report.recommendation}  |  Date: ${report.createdAt.slice(0, 10)}`
    ),
    { x: marginX, y, size: 10, font: fontRegular, color: rgb(0.3, 0.35, 0.42) }
  );
  y -= 28;

  const drawSection = (title: string, items: string[]) => {
    ensureSpace(40);
    page.drawText(title, {
      x: marginX,
      y,
      size: 12,
      font: fontBold,
      color: rgb(0.08, 0.35, 0.58),
    });
    y -= 18;
    for (const item of items) {
      const wrapped = wrapLines(item, 82);
      for (const line of wrapped) {
        ensureSpace(16);
        page.drawText(line, {
          x: marginX,
          y,
          size: 10,
          font: fontRegular,
          color: rgb(0.15, 0.18, 0.22),
        });
        y -= 14;
      }
      y -= 4;
    }
    y -= 10;
  };

  drawSection("Executive Summary", [report.summary]);
  drawSection("Competency Breakdown", [
    `Technical Depth: ${report.competencies.technicalDepth}/100`,
    `Problem Solving: ${report.competencies.problemSolving}/100`,
    `Communication: ${report.competencies.communication}/100`,
    `System Thinking: ${report.competencies.systemThinking}/100`,
  ]);
  drawSection(
    "Key Strengths",
    report.strengths.map((s) => `- ${s}`)
  );
  drawSection(
    "Areas for Improvement",
    report.improvements.map((s) => `- ${s}`)
  );

  return pdfDoc.save();
}
