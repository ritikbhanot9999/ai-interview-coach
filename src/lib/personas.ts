import type { InterviewPersona, PersonaId } from "@/types/interview";

export const INTERVIEW_PERSONAS: InterviewPersona[] = [
  {
    id: "indian_en",
    name: "Aarav Mehta",
    role: "Staff Solutions Architect",
    accentLabel: "Indian English (Hindi Accent)",
    regionLabel: "Bengaluru · en-IN",
    speechLang: "en-IN",
    recognitionLang: "en-IN",
    pitch: 0.98,
    rate: 0.97,
    voiceHints: ["ravi", "prabhat", "neerja", "heera", "india", "en-in", "hindi"],
    avatarUrl: "/images/interviewer_hindi_aarav_1797070620626.jpg",
    styleSummary:
      "Warm, pragmatic system-level probing with Indian English cadence and real-world scale focus.",
    sampleLine:
      "Namaste! I am Aarav. Let us walk through your architecture choices, scalability trade-offs, and practical debugging steps.",
  },
  {
    id: "hindi_mix",
    name: "Priya Nair",
    role: "Engineering Manager",
    accentLabel: "Hindi / Hinglish Bilingual",
    regionLabel: "Mumbai · hi-IN",
    speechLang: "hi-IN",
    recognitionLang: "hi-IN",
    pitch: 1.05,
    rate: 0.96,
    voiceHints: ["swara", "madhur", "kalpana", "hemant", "google हिन्दी", "hindi", "hi-in", "en-in"],
    avatarUrl: "/images/interviewer_hindi_priya_1797070621320.jpg",
    styleSummary:
      "Conducts questions in conversational Hinglish while evaluating deep technical clarity.",
    sampleLine:
      "Namaste, main Priya hoon. Aaj hum aapke technical depth aur system design thinking ko Hinglish mein explore karenge.",
  },
  {
    id: "british_rp",
    name: "Eleanor Vance",
    role: "Principal Systems Engineer",
    accentLabel: "British English (RP)",
    regionLabel: "London · en-GB",
    speechLang: "en-GB",
    recognitionLang: "en-GB",
    pitch: 1.02,
    rate: 0.95,
    voiceHints: ["libby", "sonia", "ryan", "daniel", "serena", "kate", "google uk", "en-gb", "british"],
    avatarUrl: "/images/interviewer_british_eleanor_1797070620102.jpg",
    styleSummary:
      "Measured London tech-lead cadence emphasizing precision, edge cases, and architectural clarity.",
    sampleLine:
      "Good afternoon, I am Eleanor. Let us examine how you reason about service boundaries, failure modes, and clean engineering trade-offs.",
  },
  {
    id: "american_us",
    name: "Marcus Cole",
    role: "Staff Infrastructure Lead",
    accentLabel: "American English",
    regionLabel: "San Francisco · en-US",
    speechLang: "en-US",
    recognitionLang: "en-US",
    pitch: 0.95,
    rate: 1.02,
    voiceHints: ["guy", "andrew", "matthew", "alex", "samantha", "google us", "en-us"],
    avatarUrl: "/images/interviewer_us_marcus_1797070620246.jpg",
    styleSummary:
      "Direct Silicon Valley cadence focused on p95 latency, throughput bottlenecks, and ownership.",
    sampleLine:
      "Hey, I am Marcus. Let us jump straight into production trade-offs, system throughput, and how you ship resilient code.",
  },
];

export function getPersonaById(id?: string): InterviewPersona {
  return (
    INTERVIEW_PERSONAS.find((p) => p.id === (id as PersonaId)) ??
    INTERVIEW_PERSONAS[0]
  );
}
