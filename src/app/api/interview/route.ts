import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPersonaById } from "@/lib/personas";
import { callLLM } from "@/lib/server/llm";
import {
  getSession,
  listReports,
  saveReport,
  saveSession,
} from "@/lib/server/store";
import { ratingToScore, type CategoricalRating } from "@/lib/utils";
import type {
  InterviewReport,
  InterviewSession,
  InterviewTrack,
  PersonaId,
} from "@/types/interview";

const StartSchema = z.object({
  action: z.literal("start"),
  roleTitle: z.string().min(2).max(120),
  track: z.enum([
    "frontend",
    "backend",
    "fullstack",
    "system_design",
    "behavioral",
  ]),
  difficulty: z.enum(["junior", "mid", "senior", "staff"]),
  personaId: z
    .enum(["indian_en", "hindi_mix", "british_rp", "american_us"])
    .default("indian_en"),
  mode: z.enum(["voice", "text"]),
});

const AnswerSchema = z.object({
  action: z.literal("answer"),
  sessionId: z.string().min(1),
  answer: z.string().min(1).max(8000),
  codeSnippet: z.string().max(12000).optional(),
  whiteboardSummary: z.string().max(4000).optional(),
});

const CompleteSchema = z.object({
  action: z.literal("complete"),
  sessionId: z.string().min(1),
});

const OPENING_QUESTIONS: Record<InterviewTrack, string[]> = {
  frontend: [
    "Walk me through how you diagnose and fix Interaction to Next Paint (INP) and hydration bottlenecks in a complex React application.",
    "How do you structure state boundaries between server-fetched data, URL state, and local client state?",
    "Describe a time you designed a reusable component system with strict keyboard accessibility and screen reader support.",
    "If you had to optimize a dashboard rendering 10,000 live updating rows, what architecture would you choose and why?",
    "How do you approach bundle splitting, caching headers, and safe rollouts for a high-traffic web client?",
  ],
  backend: [
    "How do you design an idempotent payment or webhook ingestion endpoint that safely handles retries and partial failures?",
    "Tell me about a tough database query or locking bottleneck you resolved. How did you verify the fix?",
    "How do you enforce authentication, authorization, and rate limiting across microservices or API routes?",
    "Explain how you structure background job retries, dead-letter queues, and observability for async workflows.",
    "How do you plan zero-downtime schema migrations on a busy production PostgreSQL table?",
  ],
  fullstack: [
    "Walk through how you design end-to-end type safety, validation, and error handling from database schema to React UI.",
    "How do you prevent race conditions when two users edit or submit the same workflow concurrently?",
    "Describe how you handle file uploads securely—checking MIME/content, size limits, and storage access.",
    "What trade-offs do you weigh when choosing between Server Components, edge caching, and client-side fetching?",
    "Tell me about a production incident across frontend and API layers and how you improved monitoring afterwards.",
  ],
  system_design: [
    "Design a real-time collaborative coding and interview platform supporting 50,000 concurrent sessions. Start with requirements and capacity estimates.",
    "How would you partition and replicate session state so disconnects recover seamlessly without data loss?",
    "Where would you introduce queues, rate limiters, and backpressure to protect downstream LLM and code-execution workers?",
    "How do you design multi-region failover while keeping user reports consistent and audit logs durable?",
    "What SLIs, SLOs, and alerting signals would tell you the system is degrading before users notice?",
  ],
  behavioral: [
    "Tell me about a time you disagreed with a senior stakeholder or teammate on an architectural choice. How did you resolve it?",
    "Describe a project where requirements shifted mid-flight. How did you re-scope without sacrificing quality?",
    "Share an example of mentoring a teammate or raising engineering standards across your team.",
    "Tell me about a technical mistake you made in production, how you handled it, and what changed afterwards.",
    "Describe the most ambiguous problem you have owned end-to-end and how you defined success.",
  ],
};

const HINGLISH_QUESTIONS: Record<InterviewTrack, string[]> = {
  frontend: [
    "Namaste! Chaliye shuru karte hain — jab ek complex React app mein INP aur hydration bottlenecks aate hain, toh aap unhe step-by-step kaise diagnose aur fix karte hain?",
    "Bahut badhiya. Ab batayein aap server data, URL parameters, aur local UI state ke beech boundaries kaise decide karte hain?",
    "Agar aapko 10,000 live updating rows wala dashboard optimize karna ho, toh aapka rendering aur virtualization approach kya hoga?",
    "Accessibility aur keyboard navigation ke liye aap reusable component system kaise design karte hain?",
    "Last question: production rollout mein bundle splitting aur caching strategy kaise manage karte hain?",
  ],
  backend: [
    "Namaste! Shuru karte hain — agar aapko ek idempotent payment ya webhook endpoint design karna ho jo retries safely handle kare, toh architecture kaisa hoga?",
    "Accha approach hai. Koi aisa database locking ya slow query issue share karein jo aapne production mein resolve kiya ho.",
    "Microservices ya API routes mein authentication, rate limiting, aur authorization aap kaise enforce karte hain?",
    "Async workflows mein dead-letter queues aur retry backoff strategy aap kaise set up karte hain?",
    "Busy PostgreSQL table par zero-downtime schema migration aap kaise plan karte hain?",
  ],
  fullstack: [
    "Namaste! Chaliye start karte hain — database schema se React UI tak end-to-end type safety aur validation aap kaise maintain karte hain?",
    "Badhiya point hai. Agar do users ek hi workflow ko ek saath submit karein, toh race conditions kaise rokेंगे?",
    "Secure file uploads ke liye content validation, size limit, aur private storage kaise implement karte hain?",
    "Server Components, edge caching, aur client fetching ke beech trade-offs aap kaise evaluate karte hain?",
    "Ek production incident ke baare mein batayein jo frontend aur backend dono ko affect kar raha tha, aur aapne monitoring kaise improve ki?",
  ],
  system_design: [
    "Namaste! Aaj hum ek real-time collaborative interview platform design karenge jo 50,000 concurrent users handle kare. Capacity estimates se shuru karein.",
    "Bahut accha. Agar user ka connection drop ho jaye, toh session state bina data loss ke recover kaise hoga?",
    "LLM aur code execution workers ko overload se bachane ke liye queues aur backpressure kahan lagayenge?",
    "Multi-region failover aur consistent audit logs ke liye replication strategy kya hogi?",
    "System degrade hone se pehle alert milne ke liye kaunse SLIs aur SLOs track karenge?",
  ],
  behavioral: [
    "Namaste! Ek aisa instance batayein jab aapka kisi senior teammate ke saath architectural choice par disagreement hua, aur aapne use kaise resolve kiya?",
    "Jab project requirements mid-sprint change ho jayein, toh quality compromise kiye bina aap scope kaise manage karte hain?",
    "Apne kisi teammate ko mentor karne ya team standards improve karne ka koi example share karein.",
    "Koi production mistake aur uske baad aapne jo safeguards add kiye, uske baare mein batayein.",
    "Aapka sabse ambiguous end-to-end project kaunsa raha hai aur aapne success kaise measure ki?",
  ],
};

function formatPersonaGreeting(
  personaId: PersonaId,
  track: InterviewTrack,
  questionIndex: number
): string {
  if (personaId === "hindi_mix") {
    return HINGLISH_QUESTIONS[track][questionIndex - 1] ?? HINGLISH_QUESTIONS[track][0];
  }
  const baseQ = OPENING_QUESTIONS[track][questionIndex - 1] ?? OPENING_QUESTIONS[track][0];
  if (questionIndex === 1) {
    if (personaId === "indian_en") {
      return `Namaste, I am Aarav. Glad to connect with you today. Let us start right away: ${baseQ}`;
    }
    if (personaId === "british_rp") {
      return `Good afternoon, I am Eleanor. Lovely to meet you. Shall we begin with our first scenario: ${baseQ}`;
    }
    return `Hey there, I am Marcus. Excited to dive in. Let us kick off with this: ${baseQ}`;
  }
  return baseQ;
}

function formatPersonaAck(
  personaId: PersonaId,
  hasCode: boolean,
  hasBoard: boolean
): string {
  const artifactNote = hasCode && hasBoard
    ? "I appreciate you combining the whiteboard topology with concrete code. "
    : hasCode
    ? "Thanks for sketching that implementation in the code pad. "
    : hasBoard
    ? "Clear visual layout on the architecture whiteboard. "
    : "";

  if (personaId === "hindi_mix") {
    return `${artifactNote}Bahut accha breakdown diya aapne. `;
  }
  if (personaId === "indian_en") {
    return `${artifactNote}Solid reasoning there—let us build on that. `;
  }
  if (personaId === "british_rp") {
    return `${artifactNote}Quite clear, thank you. Moving on to the next aspect: `;
  }
  return `${artifactNote}Got it, makes sense. Let's push a bit deeper: `;
}

function buildDeterministicEvaluation(session: InterviewSession): InterviewReport {
  const candidateTurns = session.messages.filter(
    (m) => m.role === "candidate"
  );
  const avgLen =
    candidateTurns.reduce((sum, m) => sum + m.content.trim().length, 0) /
    Math.max(1, candidateTurns.length);

  const hasCode = candidateTurns.some((m) => Boolean(m.codeSnippet?.trim()));
  const hasBoard = candidateTurns.some((m) =>
    Boolean(m.whiteboardSummary?.trim())
  );
  const baseRating: CategoricalRating =
    avgLen > 240 ? "strong_hire" : avgLen > 120 ? "hire" : "leaning_hire";

  const tech = ratingToScore(
    hasCode || avgLen > 180 ? baseRating : "leaning_hire"
  );
  const prob = ratingToScore(baseRating);
  const comm = ratingToScore(avgLen > 150 ? "hire" : "leaning_hire");
  const sys = ratingToScore(
    hasBoard || session.difficulty === "senior" || session.difficulty === "staff"
      ? baseRating
      : "hire"
  );

  const rawAvg = (tech + prob + comm + sys) / 4;
  const overallScore = Math.round(rawAvg / 5) * 5;
  const durationMinutes = Math.max(
    5,
    Math.round((Date.now() - new Date(session.startedAt).getTime()) / 60000) ||
      candidateTurns.length * 4
  );

  const persona = getPersonaById(session.personaId);

  return {
    id: `rep-${Date.now()}`,
    roleTitle: session.roleTitle,
    track: session.track,
    difficulty: session.difficulty,
    personaId: session.personaId,
    overallScore,
    recommendation:
      overallScore >= 90
        ? "Strong Hire"
        : overallScore >= 75
        ? "Hire"
        : overallScore >= 60
        ? "Leaning Hire"
        : "Needs Practice",
    summary: `Interviewed by ${persona.name} (${persona.accentLabel}) across ${candidateTurns.length} turns for ${session.roleTitle}. Responses showed structured reasoning${hasCode ? ", working code pad examples" : ""}${hasBoard ? ", and system whiteboard architecture" : ""}.`,
    strengths: [
      "Maintained clear progression across technical follow-up prompts",
      hasBoard
        ? "Mapped out service dependencies clearly on the architecture whiteboard"
        : hasCode
        ? "Translated architectural ideas directly into code pad examples"
        : "Addressed core trade-offs directly without losing focus",
    ],
    improvements: [
      "Include concrete latency, throughput, or complexity metrics when comparing options",
      "Call out failure modes and edge cases proactively before being prompted",
    ],
    competencies: {
      technicalDepth: tech,
      problemSolving: prob,
      communication: comm,
      systemThinking: sys,
    },
    createdAt: new Date().toISOString(),
    durationMinutes,
    questionCount: candidateTurns.length,
  };
}

export async function GET() {
  return NextResponse.json({ reports: listReports() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (body?.action === "start") {
      const parsed = StartSchema.parse(body);
      const id = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const persona = getPersonaById(parsed.personaId);

      const personaDirective =
        persona.id === "hindi_mix"
          ? "Speak in warm conversational Hinglish (Hindi written in Roman script mixed naturally with English technical terms)."
          : persona.id === "british_rp"
          ? "Adopt a polished, articulated British Principal Engineer tone using UK phrasing."
          : persona.id === "indian_en"
          ? "Adopt a warm, pragmatic Indian senior engineering leader tone (occasional 'Namaste' greeting, clear structured English)."
          : "Adopt a direct Silicon Valley Staff Engineer tone.";

      const llmOpening = await callLLM(
        `You are ${persona.name}, a ${persona.role} (${persona.accentLabel}) interviewing for ${parsed.roleTitle} (${parsed.difficulty} level, ${parsed.track} track). ${personaDirective} Greet briefly and ask one concise opening interview question.`,
        `Start the interview with question 1 of 5.`
      );

      const firstPrompt =
        llmOpening?.trim() ||
        formatPersonaGreeting(persona.id, parsed.track, 1);

      const session: InterviewSession = {
        id,
        roleTitle: parsed.roleTitle,
        track: parsed.track,
        difficulty: parsed.difficulty,
        personaId: persona.id,
        mode: parsed.mode,
        state: "in_progress",
        currentQuestion: 1,
        totalQuestions: 5,
        startedAt: new Date().toISOString(),
        messages: [
          {
            id: `msg-${Date.now()}`,
            role: "interviewer",
            content: firstPrompt,
            timestamp: new Date().toISOString(),
            questionIndex: 1,
          },
        ],
      };
      saveSession(session);
      return NextResponse.json({ session });
    }

    if (body?.action === "answer") {
      const parsed = AnswerSchema.parse(body);
      const session = getSession(parsed.sessionId);
      if (!session) {
        return NextResponse.json(
          { error: "Interview session not found. Please start a new session." },
          { status: 404 }
        );
      }

      session.messages.push({
        id: `msg-${Date.now()}-cand`,
        role: "candidate",
        content: parsed.answer,
        codeSnippet: parsed.codeSnippet,
        whiteboardSummary: parsed.whiteboardSummary,
        timestamp: new Date().toISOString(),
        questionIndex: session.currentQuestion,
      });

      const nextIndex = session.currentQuestion + 1;
      if (nextIndex > session.totalQuestions) {
        session.state = "completing";
        saveSession(session);
        return NextResponse.json({ session, readyToComplete: true });
      }

      const persona = getPersonaById(session.personaId);
      const transcript = session.messages
        .map(
          (m) =>
            `${m.role.toUpperCase()}: ${m.content}${
              m.codeSnippet ? `\n[Code Pad]:\n${m.codeSnippet}` : ""
            }${
              m.whiteboardSummary
                ? `\n[Whiteboard]:\n${m.whiteboardSummary}`
                : ""
            }`
        )
        .join("\n\n");

      const personaDirective =
        persona.id === "hindi_mix"
          ? "Respond in natural Hinglish (Roman Hindi + English technical terms)."
          : persona.id === "british_rp"
          ? "Respond in measured British English phrasing."
          : persona.id === "indian_en"
          ? "Respond in warm Indian English engineering lead cadence."
          : "Respond in crisp American engineering lead cadence.";

      const llmReply = await callLLM(
        `You are ${persona.name} (${persona.accentLabel}) interviewing a candidate for ${session.roleTitle} (${session.difficulty}, ${session.track}). ${personaDirective} Give a 1-sentence constructive acknowledgment (reviewing any code pad or whiteboard notes if present) and ask question ${nextIndex} of ${session.totalQuestions}.`,
        transcript
      );

      const ack = formatPersonaAck(
        persona.id,
        Boolean(parsed.codeSnippet?.trim()),
        Boolean(parsed.whiteboardSummary?.trim())
      );
      const nextPrompt = formatPersonaGreeting(
        persona.id,
        session.track,
        nextIndex
      );
      const replyContent = llmReply?.trim() || `${ack}${nextPrompt}`;

      session.currentQuestion = nextIndex;
      session.messages.push({
        id: `msg-${Date.now()}-int`,
        role: "interviewer",
        content: replyContent,
        timestamp: new Date().toISOString(),
        questionIndex: nextIndex,
      });
      saveSession(session);
      return NextResponse.json({ session, readyToComplete: false });
    }

    if (body?.action === "complete") {
      const parsed = CompleteSchema.parse(body);
      const session = getSession(parsed.sessionId);
      if (!session) {
        return NextResponse.json(
          { error: "Interview session not found." },
          { status: 404 }
        );
      }

      const transcript = session.messages
        .map(
          (m) =>
            `${m.role.toUpperCase()}: ${m.content}${
              m.codeSnippet ? `\n[Code]:\n${m.codeSnippet}` : ""
            }${
              m.whiteboardSummary
                ? `\n[Whiteboard]:\n${m.whiteboardSummary}`
                : ""
            }`
        )
        .join("\n\n");

      const llmEval = await callLLM(
        `Return strict JSON only with keys: overallRating ("strong_hire"|"hire"|"leaning_hire"|"leaning_no"|"no_hire"), technicalRating, problemSolvingRating, communicationRating, systemRating (same enum), summary (string), strengths (string[]), improvements (string[]).`,
        `Evaluate this ${session.roleTitle} (${session.difficulty}) interview:\n\n${transcript}`
      );

      let report: InterviewReport | null = null;
      if (llmEval) {
        try {
          const jsonMatch = llmEval.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsedEval = JSON.parse(jsonMatch[0]) as {
              overallRating?: CategoricalRating;
              technicalRating?: CategoricalRating;
              problemSolvingRating?: CategoricalRating;
              communicationRating?: CategoricalRating;
              systemRating?: CategoricalRating;
              summary?: string;
              strengths?: string[];
              improvements?: string[];
            };
            const tech = ratingToScore(parsedEval.technicalRating || "hire");
            const prob = ratingToScore(
              parsedEval.problemSolvingRating || "hire"
            );
            const comm = ratingToScore(
              parsedEval.communicationRating || "hire"
            );
            const sys = ratingToScore(parsedEval.systemRating || "hire");
            const overallScore =
              Math.round((tech + prob + comm + sys) / 4 / 5) * 5;
            report = {
              id: `rep-${Date.now()}`,
              roleTitle: session.roleTitle,
              track: session.track,
              difficulty: session.difficulty,
              personaId: session.personaId,
              overallScore,
              recommendation:
                overallScore >= 90
                  ? "Strong Hire"
                  : overallScore >= 75
                  ? "Hire"
                  : overallScore >= 60
                  ? "Leaning Hire"
                  : "Needs Practice",
              summary:
                parsedEval.summary ||
                "Interview evaluation completed across technical and communication dimensions.",
              strengths: parsedEval.strengths?.slice(0, 4) || [
                "Structured problem decomposition",
              ],
              improvements: parsedEval.improvements?.slice(0, 4) || [
                "Expand on edge-case trade-offs",
              ],
              competencies: {
                technicalDepth: tech,
                problemSolving: prob,
                communication: comm,
                systemThinking: sys,
              },
              createdAt: new Date().toISOString(),
              durationMinutes: Math.max(
                5,
                Math.round(
                  (Date.now() - new Date(session.startedAt).getTime()) / 60000
                )
              ),
              questionCount: session.messages.filter(
                (m) => m.role === "candidate"
              ).length,
            };
          }
        } catch {
          report = null;
        }
      }

      if (!report) {
        report = buildDeterministicEvaluation(session);
      }

      session.state = "completed";
      session.completedAt = new Date().toISOString();
      session.report = report;
      saveSession(session);
      saveReport(report);

      return NextResponse.json({ session, report });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Bad request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
