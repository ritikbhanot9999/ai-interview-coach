"use client";

import React, { useState } from "react";
import { FileText, Loader2, Sparkles, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ResumeAnalysisResult } from "@/types/interview";

export function ResumeAnalyzer() {
  const [targetRole, setTargetRole] = useState("Senior Full-Stack Engineer");
  const [resumeText, setResumeText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResumeAnalysisResult | null>(null);

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      let res: Response;
      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        formData.append("targetRole", targetRole);
        res = await fetch("/api/resume", { method: "POST", body: formData });
      } else {
        res = await fetch("/api/resume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ targetRole, resumeText }),
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      setResult(data.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze resume");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-sky-400" />
            Resume Upload & Parsing
          </CardTitle>
          <CardDescription>
            Upload a PDF, DOCX, or TXT file (max 4 MB) or paste resume text to
            benchmark against your target role.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAnalyze} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">
                Target Role
              </span>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-6 text-center transition-colors hover:border-sky-400/60">
              <Upload className="mb-2 h-6 w-6 text-sky-400" />
              <span className="text-sm font-medium text-slate-200">
                {selectedFile
                  ? selectedFile.name
                  : "Click to select PDF, DOCX, or TXT"}
              </span>
              <span className="mt-1 text-xs text-slate-400">
                Checked by content and 4 MB max size
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setSelectedFile(f);
                }}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">
                Or Paste Resume Text
              </span>
              <textarea
                value={resumeText}
                onChange={(e) => {
                  setResumeText(e.target.value);
                  if (e.target.value.trim()) setSelectedFile(null);
                }}
                rows={6}
                placeholder="Paste experience, projects, and technical skills..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </label>

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading || (!selectedFile && resumeText.trim().length < 30)}
              className="w-full"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Analyze Resume Fit
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Role-Fit Analysis</CardTitle>
          <CardDescription>
            Detected skills, keyword gaps, and rewrite suggestions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!result ? (
            <div className="flex h-64 items-center justify-center rounded-lg border border-slate-800 bg-slate-950/40 text-sm text-slate-400">
              Upload or paste a resume to generate a structured review.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 p-4">
                <div>
                  <div className="text-xs text-slate-400">
                    {result.fileName} · {result.targetRole}
                  </div>
                  <p className="mt-1 text-sm text-slate-200">{result.summary}</p>
                </div>
                <div className="ml-4 shrink-0 text-right">
                  <div className="text-xs uppercase text-slate-400">Match</div>
                  <div className="text-2xl font-bold text-sky-400">
                    {result.matchScore}%
                  </div>
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Detected Skills
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {result.detectedSkills.map((skill) => (
                    <Badge key={skill} variant="success">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              {result.missingKeywords.length > 0 && (
                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Recommended Keywords to Highlight
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {result.missingKeywords.map((kw) => (
                      <Badge key={kw} variant="warning">
                        {kw}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Bullet Rewrite Suggestions
                </h4>
                <div className="space-y-2.5">
                  {result.bulletImprovements.map((b, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs"
                    >
                      <div className="text-slate-400 line-through">
                        {b.original}
                      </div>
                      <div className="mt-1 font-medium text-emerald-300">
                        {b.improved}
                      </div>
                      <div className="mt-1 text-slate-400">{b.reason}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
