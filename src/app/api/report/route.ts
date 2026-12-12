import { NextRequest, NextResponse } from "next/server";
import { generateReportPdf } from "@/lib/report/pdf";
import { getReport } from "@/lib/server/store";
import type { InterviewReport } from "@/types/interview";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing report id" }, { status: 400 });
  }
  const report = getReport(id);
  if (!report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }
  const pdfBytes = await generateReportPdf(report);
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="interview-report-${report.id}.pdf"`,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const report = (await req.json()) as InterviewReport;
    const pdfBytes = await generateReportPdf(report);
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="interview-report-${report.id || "summary"}.pdf"`,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate PDF report" },
      { status: 400 }
    );
  }
}
