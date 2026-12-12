import { NextRequest, NextResponse } from "next/server";
import { MAX_RESUME_BYTES, parseResumeBuffer } from "@/lib/resume/parser";
import { callLLM } from "@/lib/server/llm";
import type { ResumeAnalysisResult } from "@/types/interview";

const COMMON_TECH_SKILLS = [
  "TypeScript",
  "JavaScript",
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "PostgreSQL",
  "SQL",
  "Docker",
  "Kubernetes",
  "AWS",
  "GraphQL",
  "REST",
  "Redis",
  "Tailwind CSS",
  "System Design",
  "CI/CD",
  "Testing",
];

function analyzeDeterministically(
  text: string,
  fileName: string,
  targetRole: string
): ResumeAnalysisResult {
  const lower = text.toLowerCase();
  const detectedSkills = COMMON_TECH_SKILLS.filter((skill) =>
    lower.includes(skill.toLowerCase())
  );
  const roleLower = targetRole.toLowerCase();
  const desired =
    roleLower.includes("front")
      ? ["TypeScript", "React", "Next.js", "Tailwind CSS", "Testing"]
      : roleLower.includes("back")
      ? ["Node.js", "Python", "PostgreSQL", "Docker", "Redis", "System Design"]
      : ["TypeScript", "React", "Node.js", "PostgreSQL", "System Design", "Testing"];

  const missingKeywords = desired.filter(
    (k) => !detectedSkills.some((d) => d.toLowerCase() === k.toLowerCase())
  );

  const hasMetrics = /\d+%|\$\d+|\d+x|\d+\s*(ms|users|requests)/i.test(text);
  const baseScore = Math.min(
    95,
    45 + detectedSkills.length * 5 + (hasMetrics ? 15 : 0)
  );
  const matchScore = Math.round(baseScore / 5) * 5;

  return {
    fileName,
    targetRole,
    matchScore,
    summary: `Extracted ${text.length} characters from ${fileName}. Detected ${detectedSkills.length} relevant technical competencies${hasMetrics ? " with quantified impact metrics" : ""}.`,
    detectedSkills:
      detectedSkills.length > 0 ? detectedSkills : ["General Software Engineering"],
    missingKeywords,
    bulletImprovements: [
      {
        original: "Built and maintained core web services and user interfaces.",
        improved:
          "Architected full-stack services and React workflows, cutting p95 latency by 35% across 120k monthly sessions.",
        reason:
          "Pair ownership verbs with measurable latency, scale, or reliability outcomes.",
      },
      {
        original: "Worked with databases and APIs for application features.",
        improved:
          "Designed indexed PostgreSQL schemas and idempotent REST endpoints with automated integration tests.",
        reason:
          "Highlight data modeling, reliability patterns, and verification rigor.",
      },
    ],
    interviewFocusAreas: [
      `Deep dive into ${targetRole} architecture trade-offs`,
      missingKeywords[0]
        ? `Expect probing questions around ${missingKeywords[0]}`
        : "Expect scenario questions on production debugging & observability",
      "Walkthrough of quantified project impact and cross-team collaboration",
    ],
    extractedLength: text.length,
  };
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let resumeText = "";
    let fileName = "pasted-resume.txt";
    let targetRole = "Senior Full-Stack Engineer";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      const roleField = formData.get("targetRole");
      const textField = formData.get("resumeText");

      if (typeof roleField === "string" && roleField.trim()) {
        targetRole = roleField.trim();
      }

      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_RESUME_BYTES) {
          return NextResponse.json(
            { error: "File exceeds the 4 MB upload limit." },
            { status: 400 }
          );
        }
        fileName = file.name;
        const buffer = Buffer.from(await file.arrayBuffer());
        resumeText = await parseResumeBuffer(file.name, buffer);
      } else if (typeof textField === "string") {
        resumeText = textField.trim();
      }
    } else {
      const json = (await req.json()) as {
        resumeText?: string;
        targetRole?: string;
        fileName?: string;
      };
      resumeText = (json.resumeText || "").trim();
      targetRole = (json.targetRole || targetRole).trim();
      fileName = json.fileName || fileName;
    }

    if (resumeText.length < 30) {
      return NextResponse.json(
        {
          error:
            "Could not extract enough resume text. Please upload a valid PDF, DOCX, TXT, or paste at least 30 characters.",
        },
        { status: 400 }
      );
    }

    const llmOutput = await callLLM(
      `Analyze the candidate resume for the target role "${targetRole}". Return strict JSON only with keys: matchScore (number 0-100), summary (string), detectedSkills (string[]), missingKeywords (string[]), bulletImprovements (array of {original, improved, reason}), interviewFocusAreas (string[]).`,
      resumeText.slice(0, 8000)
    );

    if (llmOutput) {
      try {
        const match = llmOutput.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]) as Partial<ResumeAnalysisResult>;
          return NextResponse.json({
            analysis: {
              fileName,
              targetRole,
              matchScore: Math.round((parsed.matchScore ?? 75) / 5) * 5,
              summary: parsed.summary || "Resume analyzed successfully.",
              detectedSkills: parsed.detectedSkills || [],
              missingKeywords: parsed.missingKeywords || [],
              bulletImprovements: parsed.bulletImprovements || [],
              interviewFocusAreas: parsed.interviewFocusAreas || [],
              extractedLength: resumeText.length,
            } satisfies ResumeAnalysisResult,
          });
        }
      } catch {
        // Fallback to deterministic parser below
      }
    }

    return NextResponse.json({
      analysis: analyzeDeterministically(resumeText, fileName, targetRole),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to analyze resume.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
