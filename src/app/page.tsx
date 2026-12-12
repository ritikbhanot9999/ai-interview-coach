"use client";

import React, { useEffect, useState } from "react";
import { AnalyticsDashboard } from "@/components/analytics-dashboard";
import { CodingPractice } from "@/components/coding-practice";
import { InterviewRoom } from "@/components/interview-room";
import { ResumeAnalyzer } from "@/components/resume-analyzer";
import { Button } from "@/components/ui/button";
import type { InterviewReport } from "@/types/interview";

type ActiveTab = "interview" | "resume" | "coding" | "analytics";

export default function HomePage() {
  const [tab, setTab] = useState<ActiveTab>("interview");
  const [reports, setReports] = useState<InterviewReport[]>([]);

  useEffect(() => {
    fetch("/api/interview")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.reports)) {
          setReports(data.reports);
        }
      })
      .catch(() => {});
  }, []);

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: "interview", label: "Interview Studio" },
    { id: "resume", label: "Resume Lab" },
    { id: "coding", label: "Coding Practice" },
    { id: "analytics", label: "Reports" },
  ];

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#0b0f17]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => setTab("interview")}
            className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            AI Immersive Interviewer
          </button>

          <nav className="flex items-center gap-6 overflow-x-auto">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "border-sky-400 text-white"
                      : "border-transparent text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden sm:flex items-center shrink-0">
            <Button
              size="sm"
              onClick={() => setTab("interview")}
              className="whitespace-nowrap shrink-0"
            >
              Launch Interview
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {tab === "interview" && (
          <InterviewRoom
            onReportCreated={(rep) => {
              setReports((prev) => [rep, ...prev]);
            }}
          />
        )}
        {tab === "resume" && <ResumeAnalyzer />}
        {tab === "coding" && <CodingPractice />}
        {tab === "analytics" && <AnalyticsDashboard reports={reports} />}
      </main>
    </div>
  );
}
