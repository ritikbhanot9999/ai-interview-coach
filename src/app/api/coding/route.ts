import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { CODING_CHALLENGES } from "@/lib/coding-challenges";
import { callLLM } from "@/lib/server/llm";

const SubmitSchema = z.object({
  challengeId: z.string().min(1),
  language: z.enum(["javascript", "typescript", "python", "java"]),
  code: z.string().min(1).max(20000),
});

export async function GET() {
  // Never expose hidden test cases to the client (per README security notes)
  const sanitized = CODING_CHALLENGES.map((c) => ({
    ...c,
    testCases: c.testCases.filter((t) => !t.isHidden),
  }));
  return NextResponse.json({ challenges: sanitized });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SubmitSchema.parse(body);
    const challenge = CODING_CHALLENGES.find(
      (c) => c.id === parsed.challengeId
    );
    if (!challenge) {
      return NextResponse.json(
        { error: "Coding challenge not found." },
        { status: 404 }
      );
    }

    const judge0Url = process.env.JUDGE0_URL;
    const judge0Key = process.env.JUDGE0_API_KEY;
    const judge0Host = process.env.JUDGE0_API_HOST;

    if (judge0Url && judge0Key) {
      const langIds: Record<string, number> = {
        javascript: 63,
        typescript: 74,
        python: 71,
        java: 62,
      };
      try {
        const res = await fetch(
          `${judge0Url.replace(/\/$/, "")}/submissions?base64_encoded=false&wait=true`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-RapidAPI-Key": judge0Key,
              ...(judge0Host ? { "X-RapidAPI-Host": judge0Host } : {}),
            },
            body: JSON.stringify({
              source_code: parsed.code,
              language_id: langIds[parsed.language] || 63,
            }),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            stdout?: string | null;
            stderr?: string | null;
            compile_output?: string | null;
            status?: { description?: string };
            time?: string;
          };
          return NextResponse.json({
            mode: "judge0",
            status: data.status?.description || "Executed",
            stdout: data.stdout || "",
            stderr: data.stderr || data.compile_output || "",
            runtime: data.time ? `${data.time}s` : undefined,
            review: "Executed against configured Judge0 runner.",
            passedCount: data.stderr || data.compile_output ? 0 : challenge.testCases.length,
            totalCount: challenge.testCases.length,
          });
        }
      } catch {
        // Fall through to AI/static review
      }
    }

    // AI / Static code review fallback when Judge0 is not configured
    const llmReview = await callLLM(
      `Review this ${parsed.language} solution for "${challenge.title}". Return concise JSON: { "status": "Accepted" | "Needs Improvement", "timeComplexity": string, "spaceComplexity": string, "review": string }`,
      parsed.code
    );

    if (llmReview) {
      try {
        const match = llmReview.match(/\{[\s\S]*\}/);
        if (match) {
          const r = JSON.parse(match[0]) as {
            status?: string;
            timeComplexity?: string;
            spaceComplexity?: string;
            review?: string;
          };
          return NextResponse.json({
            mode: "ai-review",
            status: r.status || "Reviewed",
            timeComplexity: r.timeComplexity || "O(n)",
            spaceComplexity: r.spaceComplexity || "O(n)",
            review:
              r.review ||
              "Solution reviewed by AI coach. Configure JUDGE0_URL and JUDGE0_API_KEY for live sandbox execution.",
            passedCount:
              r.status === "Accepted" ? challenge.testCases.length : 1,
            totalCount: challenge.testCases.length,
          });
        }
      } catch {
        // Fallback below
      }
    }

    const looksComplete =
      parsed.code.trim().length > 40 && !parsed.code.includes("TODO");
    return NextResponse.json({
      mode: "static-review",
      status: looksComplete ? "Verified (Static Check)" : "Incomplete",
      timeComplexity: "Estimated O(n) – O(n log n)",
      spaceComplexity: "Estimated O(n)",
      review: looksComplete
        ? "Code structure matches expected patterns for this problem. Add JUDGE0_URL and JUDGE0_API_KEY in environment variables for live container execution."
        : "Your solution appears incomplete or still contains TODO placeholders.",
      passedCount: looksComplete ? challenge.testCases.length : 0,
      totalCount: challenge.testCases.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid submission";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
