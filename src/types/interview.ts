export type InterviewTrack =
  | "frontend"
  | "backend"
  | "fullstack"
  | "system_design"
  | "behavioral";

export type InterviewDifficulty = "junior" | "mid" | "senior" | "staff";

export type PersonaId =
  | "indian_en"
  | "hindi_mix"
  | "british_rp"
  | "american_us";

export type InterviewState =
  | "created"
  | "in_progress"
  | "completing"
  | "completed"
  | "abandoned";

export interface InterviewPersona {
  id: PersonaId;
  name: string;
  role: string;
  accentLabel: string;
  regionLabel: string;
  speechLang: string;
  recognitionLang: string;
  pitch: number;
  rate: number;
  voiceHints: string[];
  avatarUrl: string;
  styleSummary: string;
  sampleLine: string;
}

export interface WhiteboardNode {
  id: string;
  label: string;
  kind: "client" | "gateway" | "service" | "cache" | "database" | "queue";
  x: number;
  y: number;
}

export interface InterviewMessage {
  id: string;
  role: "interviewer" | "candidate";
  content: string;
  codeSnippet?: string;
  whiteboardSummary?: string;
  timestamp: string;
  questionIndex?: number;
}

export interface CompetencyBreakdown {
  technicalDepth: number;
  problemSolving: number;
  communication: number;
  systemThinking: number;
}

export interface InterviewReport {
  id: string;
  roleTitle: string;
  track: InterviewTrack;
  difficulty: InterviewDifficulty;
  personaId?: PersonaId;
  overallScore: number;
  recommendation: string;
  summary: string;
  strengths: string[];
  improvements: string[];
  competencies: CompetencyBreakdown;
  createdAt: string;
  durationMinutes: number;
  questionCount: number;
}

export interface InterviewSession {
  id: string;
  roleTitle: string;
  track: InterviewTrack;
  difficulty: InterviewDifficulty;
  personaId: PersonaId;
  mode: "voice" | "text";
  state: InterviewState;
  messages: InterviewMessage[];
  currentQuestion: number;
  totalQuestions: number;
  startedAt: string;
  completedAt?: string;
  report?: InterviewReport;
}

export interface ResumeAnalysisResult {
  fileName: string;
  targetRole: string;
  matchScore: number;
  summary: string;
  detectedSkills: string[];
  missingKeywords: string[];
  bulletImprovements: Array<{
    original: string;
    improved: string;
    reason: string;
  }>;
  interviewFocusAreas: string[];
  extractedLength: number;
}

export interface CodingTestCase {
  id: string;
  input: string;
  expectedOutput: string;
  isHidden?: boolean;
}

export interface CodingChallenge {
  id: string;
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  category: string;
  description: string;
  examples: Array<{ input: string; output: string; explanation?: string }>;
  constraints: string[];
  starterCode: {
    javascript: string;
    typescript: string;
    python: string;
    java: string;
  };
  testCases: CodingTestCase[];
}
