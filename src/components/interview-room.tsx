"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Download,
  Loader2,
  Mic,
  MicOff,
  Play,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  VisualSimulation,
  type StageMode,
} from "@/components/visual-simulation";
import { pickVoiceForPersona, useSpeech } from "@/hooks/use-speech";
import { getPersonaById, INTERVIEW_PERSONAS } from "@/lib/personas";
import type {
  InterviewDifficulty,
  InterviewReport,
  InterviewSession,
  InterviewTrack,
  PersonaId,
  WhiteboardNode,
} from "@/types/interview";

interface InterviewRoomProps {
  onReportCreated: (report: InterviewReport) => void;
}

export function InterviewRoom({ onReportCreated }: InterviewRoomProps) {
  const [roleTitle, setRoleTitle] = useState("Senior Full-Stack Engineer");
  const [track, setTrack] = useState<InterviewTrack>("fullstack");
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>("senior");
  const [personaId, setPersonaId] = useState<PersonaId>("indian_en");
  const [mode, setMode] = useState<"voice" | "text">("voice");
  const [voiceAutoPlay, setVoiceAutoPlay] = useState(true);
  const [overrideVoiceURI, setOverrideVoiceURI] = useState<string>("");

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [stageMode, setStageMode] = useState<StageMode>("studio");
  const [whiteboardNodes, setWhiteboardNodes] = useState<WhiteboardNode[]>([]);
  const [codeSnippet, setCodeSnippet] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedReport, setCompletedReport] =
    useState<InterviewReport | null>(null);

  const {
    listening,
    speaking,
    speechEnergy,
    micBands,
    voices,
    recognitionSupported,
    synthesisSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useSpeech();

  const selectedPersona = useMemo(
    () => getPersonaById(session?.personaId ?? personaId),
    [session?.personaId, personaId]
  );

  const matchedVoice = useMemo(
    () =>
      pickVoiceForPersona(
        voices,
        selectedPersona,
        overrideVoiceURI || undefined
      ),
    [voices, selectedPersona, overrideVoiceURI]
  );

  const activeVoiceLabel = matchedVoice
    ? `${matchedVoice.name} (${matchedVoice.lang})`
    : `${selectedPersona.speechLang} default`;

  function previewPersonaVoice(pId: PersonaId) {
    const p = getPersonaById(pId);
    setPersonaId(pId);
    setOverrideVoiceURI("");
    if (synthesisSupported) {
      speak(p.sampleLine, { persona: p });
    }
  }

  async function startInterview() {
    setLoading(true);
    setError(null);
    setCompletedReport(null);
    setWhiteboardNodes([]);
    setCodeSnippet("");
    setStageMode("studio");
    stopSpeaking();

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          roleTitle,
          track,
          difficulty,
          personaId,
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start interview");
      setSession(data.session);
      const firstMsg = data.session?.messages?.[0]?.content;
      const persona = getPersonaById(data.session?.personaId ?? personaId);
      if (firstMsg && mode === "voice" && voiceAutoPlay && synthesisSupported) {
        speak(firstMsg, {
          persona,
          overrideVoiceURI: overrideVoiceURI || undefined,
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start interview.");
    } finally {
      setLoading(false);
    }
  }

  async function submitAnswer(e?: React.FormEvent) {
    e?.preventDefault();
    if (!session || !answerText.trim() || loading) return;
    if (listening) stopListening();
    setLoading(true);
    setError(null);

    const wbSummary =
      whiteboardNodes.length > 0
        ? whiteboardNodes.map((n) => `${n.label} (${n.kind})`).join(" -> ")
        : undefined;

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "answer",
          sessionId: session.id,
          answer: answerText.trim(),
          codeSnippet: codeSnippet.trim() ? codeSnippet : undefined,
          whiteboardSummary: wbSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit answer");
      setSession(data.session);
      setAnswerText("");
      setCodeSnippet("");

      if (data.readyToComplete) {
        await completeInterview(data.session.id);
      } else {
        const latest =
          data.session.messages[data.session.messages.length - 1]?.content;
        if (latest && mode === "voice" && voiceAutoPlay && synthesisSupported) {
          speak(latest, {
            persona: selectedPersona,
            overrideVoiceURI: overrideVoiceURI || undefined,
          });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setLoading(false);
    }
  }

  async function completeInterview(targetSessionId?: string) {
    const sid = targetSessionId || session?.id;
    if (!sid) return;
    setLoading(true);
    setError(null);
    stopSpeaking();
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete", sessionId: sid }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to complete interview");
      setSession(data.session);
      setCompletedReport(data.report);
      onReportCreated(data.report);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluation failed.");
    } finally {
      setLoading(false);
    }
  }

  async function downloadPdf(report: InterviewReport) {
    const res = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(report),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `interview-report-${report.id}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (completedReport) {
    return (
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              <CardTitle>Interview Assessment Report</CardTitle>
            </div>
            <CardDescription className="mt-1.5">
              {completedReport.roleTitle} · {completedReport.track.replace("_", " ")} ·{" "}
              {completedReport.difficulty} · {completedReport.recommendation}
            </CardDescription>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right pr-2">
              <div className="text-xs text-slate-400">Overall Score</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-sky-400">
                {completedReport.overallScore}/100
              </div>
            </div>
            <Button onClick={() => downloadPdf(completedReport)}>
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setSession(null);
                setCompletedReport(null);
              }}
            >
              New Session
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-5">
          <div>
            <h4 className="mb-1.5 text-xs font-semibold text-slate-400">
              Executive Summary
            </h4>
            <p className="text-sm leading-relaxed text-slate-200">
              {completedReport.summary}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 border-y border-slate-800 py-4 sm:grid-cols-4">
            {Object.entries(completedReport.competencies).map(
              ([key, score]) => (
                <div key={key}>
                  <div className="text-xs text-slate-400 capitalize">
                    {key.replace(/([A-Z])/g, " $1")}
                  </div>
                  <div className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                    {score}
                  </div>
                </div>
              )
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h4 className="mb-2 text-sm font-semibold text-emerald-300">
                Key Strengths
              </h4>
              <ul className="list-disc space-y-1.5 pl-4 text-sm text-slate-300">
                {completedReport.strengths.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-2 text-sm font-semibold text-amber-300">
                Areas for Growth
              </h4>
              <ul className="list-disc space-y-1.5 pl-4 text-sm text-slate-300">
                {completedReport.improvements.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!session) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Choose Interviewer Voice & Accent Model</CardTitle>
            <CardDescription>
              Select an interviewer persona with tailored accent, cadence, and
              language mode. Click Preview Voice to audition before starting.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INTERVIEW_PERSONAS.map((persona) => {
              const active = persona.id === personaId;
              return (
                <div
                  key={persona.id}
                  onClick={() => {
                    setPersonaId(persona.id);
                    setOverrideVoiceURI("");
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setPersonaId(persona.id);
                      setOverrideVoiceURI("");
                    }
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-sky-400 bg-sky-500/10"
                      : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={persona.avatarUrl}
                        alt={persona.name}
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 shrink-0 rounded-full border border-slate-700 object-cover"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-white">
                          {persona.name}
                        </div>
                        <div className="truncate text-xs text-slate-400">
                          {persona.accentLabel}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300">
                      {persona.styleSummary}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3">
                    <span className="text-[11px] text-slate-400">
                      {persona.regionLabel}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        previewPersonaVoice(persona.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-sky-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Volume2 className="h-3 w-3 text-sky-400" />
                      Preview Voice
                    </button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Session Setup</CardTitle>
            <CardDescription>
              Configure your role, track, seniority, and voice or text
              simulation preferences.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  Target Role Title
                </span>
                <input
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  placeholder="e.g. Senior Backend Engineer"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  Track
                </span>
                <select
                  value={track}
                  onChange={(e) => setTrack(e.target.value as InterviewTrack)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  <option value="fullstack">Full-Stack Engineering</option>
                  <option value="frontend">Frontend Architecture</option>
                  <option value="backend">Backend & Databases</option>
                  <option value="system_design">System Design</option>
                  <option value="behavioral">Behavioral & Leadership</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  Difficulty / Level
                </span>
                <select
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as InterviewDifficulty)
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  <option value="junior">Junior / New Grad</option>
                  <option value="mid">Mid-Level</option>
                  <option value="senior">Senior</option>
                  <option value="staff">Staff / Principal</option>
                </select>
              </label>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  Simulation Mode
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMode("voice")}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      mode === "voice"
                        ? "border-sky-400 bg-sky-500/15 text-sky-300"
                        : "border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Visual + Voice
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("text")}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      mode === "text"
                        ? "border-sky-400 bg-sky-500/15 text-sky-300"
                        : "border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Text Only
                  </button>
                </div>
              </div>

              {voices.length > 0 && (
                <label className="block space-y-1.5 md:col-span-2">
                  <span className="text-xs font-medium text-slate-300">
                    Speech Voice Engine (auto-matched to {selectedPersona.accentLabel})
                  </span>
                  <select
                    value={overrideVoiceURI}
                    onChange={(e) => setOverrideVoiceURI(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  >
                    <option value="">
                      Auto-Match ({activeVoiceLabel})
                    </option>
                    {voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-400">
                Speech recognition:{" "}
                {recognitionSupported ? "ready" : "text input fallback"} ·
                Speech synthesis:{" "}
                {synthesisSupported ? "ready" : "captions mode"}
              </p>
              <Button onClick={startInterview} disabled={loading} size="lg">
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                Start Simulation
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const latestInterviewerPrompt =
    [...session.messages]
      .reverse()
      .find((m) => m.role === "interviewer")?.content ?? "";

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Visual Simulation Stage + Response Composer */}
      <div className="space-y-4 lg:col-span-7">
        <VisualSimulation
          persona={selectedPersona}
          speaking={speaking}
          listening={listening}
          speechEnergy={speechEnergy}
          micBands={micBands}
          latestPrompt={latestInterviewerPrompt}
          draftTranscript={answerText}
          activeVoiceLabel={activeVoiceLabel}
          startedAt={session.startedAt}
          stageMode={stageMode}
          onStageModeChange={setStageMode}
          nodes={whiteboardNodes}
          onNodesChange={setWhiteboardNodes}
          codeSnippet={codeSnippet}
          onCodeSnippetChange={setCodeSnippet}
          onReplayPrompt={() =>
            speak(latestInterviewerPrompt, {
              persona: selectedPersona,
              overrideVoiceURI: overrideVoiceURI || undefined,
            })
          }
        />

        <Card>
          <CardContent className="space-y-3 pt-5">
            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={submitAnswer} className="space-y-3">
              <textarea
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                rows={3}
                placeholder={`Respond to ${selectedPersona.name} by voice dictation or typing...`}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {recognitionSupported && (
                    <Button
                      type="button"
                      variant={listening ? "destructive" : "secondary"}
                      size="sm"
                      onClick={() => {
                        if (listening) {
                          stopListening();
                        } else {
                          startListening(
                            (chunk) =>
                              setAnswerText((prev) =>
                                prev ? `${prev} ${chunk}` : chunk
                              ),
                            selectedPersona.recognitionLang
                          );
                        }
                      }}
                    >
                      {listening ? (
                        <MicOff className="h-4 w-4" />
                      ) : (
                        <Mic className="h-4 w-4" />
                      )}
                      {listening ? "Stop Mic" : "Dictate Answer"}
                    </Button>
                  )}

                  {synthesisSupported && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (speaking) stopSpeaking();
                        setVoiceAutoPlay((v) => !v);
                      }}
                    >
                      {voiceAutoPlay ? (
                        <Volume2 className="h-4 w-4 text-sky-400" />
                      ) : (
                        <VolumeX className="h-4 w-4" />
                      )}
                      {voiceAutoPlay ? "Voice On" : "Voice Off"}
                    </Button>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={loading || !answerText.trim()}
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Submit Answer
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Right: Live Session Transcript & Controls */}
      <div className="lg:col-span-5">
        <Card className="flex h-full flex-col">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div>
              <CardTitle className="text-base">{session.roleTitle}</CardTitle>
              <CardDescription className="mt-1 tabular-nums">
                Question {session.currentQuestion} of {session.totalQuestions} ·{" "}
                {session.track.replace("_", " ")} · {session.difficulty}
              </CardDescription>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={loading || session.messages.length < 2}
              onClick={() => completeInterview()}
            >
              Finish & Score
            </Button>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-4">
            <div className="max-h-[440px] space-y-3 overflow-y-auto pr-1">
              {session.messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-xl border p-3.5 ${
                    msg.role === "interviewer"
                      ? "border-slate-800 bg-slate-950/80"
                      : "ml-4 border-slate-700 bg-slate-800/60"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-slate-200">
                      {msg.role === "interviewer"
                        ? selectedPersona.name
                        : "You"}
                    </span>
                    <span className="font-mono tabular-nums">
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-100">
                    {msg.content}
                  </p>
                  {msg.whiteboardSummary && (
                    <div className="mt-2 rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-sky-300">
                      Architecture: {msg.whiteboardSummary}
                    </div>
                  )}
                  {msg.codeSnippet && (
                    <pre className="mt-2 overflow-x-auto rounded-md border border-slate-800 bg-slate-950 p-2.5 text-xs text-emerald-300">
                      <code>{msg.codeSnippet}</code>
                    </pre>
                  )}
                </motion.div>
              ))}
            </div>

            {voices.length > 0 && (
              <div className="border-t border-slate-800 pt-3">
                <label className="block space-y-1">
                  <span className="text-xs text-slate-400">
                    Switch Voice Output Engine
                  </span>
                  <select
                    value={overrideVoiceURI}
                    onChange={(e) => setOverrideVoiceURI(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
                  >
                    <option value="">
                      Auto-Match ({selectedPersona.accentLabel})
                    </option>
                    {voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
