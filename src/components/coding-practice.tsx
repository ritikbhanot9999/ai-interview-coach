"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { CheckCircle2, Code2, Loader2, Play, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { CodingChallenge } from "@/types/interview";

const MonacoEditor = dynamic(
  async () => {
    const mod = await import("@monaco-editor/react");
    mod.loader.config({ paths: { vs: "/monaco/vs" } });
    return mod.default;
  },
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] items-center justify-center rounded-lg border border-slate-800 bg-slate-950 text-sm text-slate-400">
        Loading editor...
      </div>
    ),
  }
);

type Language = "javascript" | "typescript" | "python" | "java";

interface SubmissionFeedback {
  mode: string;
  status: string;
  stdout?: string;
  stderr?: string;
  runtime?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  review: string;
  passedCount: number;
  totalCount: number;
}

export function CodingPractice() {
  const [challenges, setChallenges] = useState<CodingChallenge[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [language, setLanguage] = useState<Language>("typescript");
  const [code, setCode] = useState<string>("");
  const [running, setRunning] = useState(false);
  const [feedback, setFeedback] = useState<SubmissionFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/coding")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.challenges) && data.challenges.length > 0) {
          setChallenges(data.challenges);
          const first = data.challenges[0] as CodingChallenge;
          setSelectedId(first.id);
          setCode(first.starterCode[language]);
        }
      })
      .catch(() => setError("Could not load coding challenges."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = challenges.find((c) => c.id === selectedId) || null;

  function selectChallenge(ch: CodingChallenge) {
    setSelectedId(ch.id);
    setCode(ch.starterCode[language]);
    setFeedback(null);
    setError(null);
  }

  function changeLanguage(nextLang: Language) {
    setLanguage(nextLang);
    if (current) {
      setCode(current.starterCode[nextLang]);
    }
    setFeedback(null);
  }

  async function handleRun() {
    if (!current || !code.trim()) return;
    setRunning(true);
    setError(null);
    try {
      const res = await fetch("/api/coding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId: current.id,
          language,
          code,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Execution failed");
      setFeedback(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run code");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Code2 className="h-5 w-5 text-sky-400" />
              Challenges ({challenges.length})
            </CardTitle>
            <CardDescription>
              Select a coding challenge and run or review your solution.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {challenges.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => selectChallenge(ch)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                  ch.id === selectedId
                    ? "border-sky-400 bg-sky-500/10 text-white"
                    : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700"
                }`}
              >
                <div>
                  <div className="font-medium">{ch.title}</div>
                  <div className="text-xs text-slate-400">{ch.category}</div>
                </div>
                <Badge
                  variant={
                    ch.difficulty === "Easy"
                      ? "success"
                      : ch.difficulty === "Medium"
                      ? "warning"
                      : "danger"
                  }
                >
                  {ch.difficulty}
                </Badge>
              </button>
            ))}
          </CardContent>
        </Card>

        {current && (
          <Card>
            <CardHeader>
              <CardTitle>{current.title}</CardTitle>
              <CardDescription>{current.category}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-300">
              <p className="leading-relaxed">{current.description}</p>
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Examples
                </h4>
                {current.examples.map((ex, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs"
                  >
                    <div>
                      <span className="text-slate-400">Input: </span>
                      {ex.input}
                    </div>
                    <div className="mt-1 text-emerald-300">
                      <span className="text-slate-400">Output: </span>
                      {ex.output}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="space-y-4 lg:col-span-7">
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={(e) => changeLanguage(e.target.value as Language)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                <option value="typescript">TypeScript</option>
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
              </select>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  current && setCode(current.starterCode[language])
                }
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>
            <Button onClick={handleRun} disabled={running || !current}>
              {running ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Run & Evaluate
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="overflow-hidden rounded-lg border border-slate-800">
              <MonacoEditor
                height="380px"
                language={language}
                theme="vs-dark"
                value={code}
                onChange={(val) => setCode(val ?? "")}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                }}
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
                {error}
              </div>
            )}

            {feedback && (
              <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/80 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    {feedback.status}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>
                      {feedback.passedCount}/{feedback.totalCount} test cases
                    </Badge>
                    {feedback.timeComplexity && (
                      <Badge variant="secondary">
                        Time: {feedback.timeComplexity}
                      </Badge>
                    )}
                    {feedback.spaceComplexity && (
                      <Badge variant="secondary">
                        Space: {feedback.spaceComplexity}
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="text-slate-300">{feedback.review}</p>
                {feedback.stdout && (
                  <pre className="rounded bg-slate-900 p-2 font-mono text-xs text-slate-200">
                    {feedback.stdout}
                  </pre>
                )}
                {feedback.stderr && (
                  <pre className="rounded bg-rose-950/50 p-2 font-mono text-xs text-rose-300">
                    {feedback.stderr}
                  </pre>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
