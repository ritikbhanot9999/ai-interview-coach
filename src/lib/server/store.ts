import "server-only";
import type { InterviewReport, InterviewSession } from "@/types/interview";

// MOCKED in-memory persistence when external Supabase Postgres is not connected
const sessions = new Map<string, InterviewSession>();
const reports = new Map<string, InterviewReport>();

const SEED_REPORTS: InterviewReport[] = [
  {
    id: "rep-seed-1",
    roleTitle: "Senior Frontend Engineer",
    track: "frontend",
    difficulty: "senior",
    overallScore: 85,
    recommendation: "Hire",
    summary:
      "Demonstrated strong command of React rendering lifecycles, state colocation, and Web Vitals optimization. Communicated trade-offs clearly when discussing bundle splitting and accessibility.",
    strengths: [
      "Clear explanation of hydration boundaries and Server Components",
      "Pragmatic debugging workflow for layout shift and INP bottlenecks",
      "Strong emphasis on keyboard navigation and ARIA semantics",
    ],
    improvements: [
      "Elaborate further on cache invalidation strategies under concurrent mutations",
      "Quantify performance gains with concrete baseline metrics",
    ],
    competencies: {
      technicalDepth: 85,
      problemSolving: 85,
      communication: 90,
      systemThinking: 80,
    },
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString(),
    durationMinutes: 24,
    questionCount: 5,
  },
  {
    id: "rep-seed-2",
    roleTitle: "Staff Backend Engineer",
    track: "system_design",
    difficulty: "staff",
    overallScore: 75,
    recommendation: "Leaning Hire",
    summary:
      "Solid architecture instincts around idempotency keys, dead-letter queues, and read-replica lag handling. Could go deeper on partition hotspot mitigation.",
    strengths: [
      "Well-structured capacity estimation before proposing storage layers",
      "Good grasp of backpressure and circuit breaking patterns",
    ],
    improvements: [
      "Address multi-region failover consistency trade-offs more explicitly",
      "Specify concrete observability SLIs and alert thresholds",
    ],
    competencies: {
      technicalDepth: 80,
      problemSolving: 75,
      communication: 75,
      systemThinking: 75,
    },
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    durationMinutes: 31,
    questionCount: 5,
  },
];

for (const rep of SEED_REPORTS) {
  reports.set(rep.id, rep);
}

export function saveSession(session: InterviewSession): void {
  sessions.set(session.id, session);
}

export function getSession(id: string): InterviewSession | undefined {
  return sessions.get(id);
}

export function saveReport(report: InterviewReport): void {
  reports.set(report.id, report);
}

export function getReport(id: string): InterviewReport | undefined {
  return reports.get(id);
}

export function listReports(): InterviewReport[] {
  return Array.from(reports.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
