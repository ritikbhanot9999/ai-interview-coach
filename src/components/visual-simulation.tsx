"use client";

import React, { useEffect, useState } from "react";
import {
  Boxes,
  Code2,
  Mic,
  MonitorPlay,
  Plus,
  Trash2,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { InterviewPersona, WhiteboardNode } from "@/types/interview";

export type StageMode = "studio" | "whiteboard" | "code";

interface VisualSimulationProps {
  persona: InterviewPersona;
  speaking: boolean;
  listening: boolean;
  speechEnergy: number;
  micBands: number[];
  latestPrompt: string;
  draftTranscript: string;
  activeVoiceLabel: string;
  startedAt: string;
  stageMode: StageMode;
  onStageModeChange: (mode: StageMode) => void;
  nodes: WhiteboardNode[];
  onNodesChange: (nodes: WhiteboardNode[]) => void;
  codeSnippet: string;
  onCodeSnippetChange: (code: string) => void;
  onReplayPrompt: () => void;
}

const NODE_TEMPLATES: Array<{
  kind: WhiteboardNode["kind"];
  label: string;
}> = [
  { kind: "client", label: "Web Client" },
  { kind: "gateway", label: "API Gateway" },
  { kind: "service", label: "Core Service" },
  { kind: "cache", label: "Redis Cache" },
  { kind: "database", label: "PostgreSQL" },
  { kind: "queue", label: "Job Queue" },
];

function formatElapsed(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function VisualSimulation({
  persona,
  speaking,
  listening,
  speechEnergy,
  micBands,
  latestPrompt,
  draftTranscript,
  activeVoiceLabel,
  startedAt,
  stageMode,
  onStageModeChange,
  nodes,
  onNodesChange,
  codeSnippet,
  onCodeSnippetChange,
  onReplayPrompt,
}: VisualSimulationProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [persona.avatarUrl]);

  useEffect(() => {
    const startMs = new Date(startedAt).getTime();
    const update = () => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  function addNode(kind: WhiteboardNode["kind"], label: string) {
    const col = nodes.length % 3;
    const row = Math.floor(nodes.length / 3) % 3;
    const next: WhiteboardNode = {
      id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      kind,
      label: `${label} ${nodes.filter((n) => n.kind === kind).length + 1}`,
      x: 70 + col * 170,
      y: 65 + row * 92,
    };
    onNodesChange([...nodes, next]);
  }

  function removeNode(id: string) {
    onNodesChange(nodes.filter((n) => n.id !== id));
  }

  // Compute 24 equalizer bar scales from either real mic spectrum or AI speaking cadence
  const equalizerBars = Array.from({ length: 24 }, (_, idx) => {
    if (listening) {
      return micBands[idx] ?? 0.1;
    }
    if (speaking) {
      const wave =
        0.3 +
        0.7 *
          speechEnergy *
          Math.abs(Math.sin((idx + 1) * 0.55 + speechEnergy * 4));
      return Math.max(0.12, Math.min(1, wave));
    }
    return 0.08;
  });

  const captionText = listening
    ? draftTranscript || "Listening to your microphone..."
    : latestPrompt;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
      {/* Stage Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/80 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="font-semibold text-white">{persona.name}</span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="text-slate-400">{persona.accentLabel}</span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-300">
            {formatElapsed(elapsedSec)}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => onStageModeChange("studio")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              stageMode === "studio"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <MonitorPlay className="h-3.5 w-3.5" />
            Studio Stage
          </button>
          <button
            type="button"
            onClick={() => onStageModeChange("whiteboard")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              stageMode === "whiteboard"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Boxes className="h-3.5 w-3.5" />
            Whiteboard ({nodes.length})
          </button>
          <button
            type="button"
            onClick={() => onStageModeChange("code")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              stageMode === "code"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Code Pad
          </button>
        </div>
      </div>

      {/* Studio Visual Simulation View */}
      {stageMode === "studio" && (
        <div className="relative flex min-h-[340px] flex-col justify-between bg-gradient-to-b from-slate-900 via-[#0e1524] to-slate-950 p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Voice profile: {activeVoiceLabel}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onReplayPrompt}
              className="h-7 px-2.5 text-xs"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Replay Question
            </Button>
          </div>

          {/* Center Interviewer Presence + Audio Spectrum */}
          <div className="my-4 flex flex-col items-center justify-center gap-4">
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-full border border-sky-400/40 transition-transform duration-150"
                style={{
                  opacity: speaking ? 0.4 + speechEnergy * 0.5 : 0.12,
                  transform: speaking
                    ? `scale(${1 + speechEnergy * 0.08})`
                    : "scale(1)",
                }}
              />
              <div className="relative h-36 w-36 overflow-hidden rounded-full border border-slate-700 bg-slate-900">
                {!imgFailed ? (
                  <img
                    src={persona.avatarUrl}
                    alt={`${persona.name}, ${persona.role}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover transition-transform duration-150"
                    style={{
                      transform: speaking
                        ? `scale(${1 + speechEnergy * 0.025})`
                        : "scale(1)",
                    }}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-800 text-2xl font-semibold text-slate-200">
                    {persona.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")}
                  </div>
                )}
              </div>
            </div>

            <div className="text-center">
              <div className="text-sm font-semibold text-white">
                {persona.name}
              </div>
              <div className="text-xs text-slate-400">
                {persona.role} · {persona.regionLabel}
              </div>
            </div>

            {/* Real-time 24-band Audio Spectrum */}
            <div className="flex flex-col items-center gap-1.5">
              <div
                className="flex h-9 items-end gap-1"
                aria-label={
                  listening
                    ? "Live microphone audio spectrum"
                    : speaking
                    ? "Interviewer speech cadence spectrum"
                    : "Audio spectrum idle"
                }
              >
                {equalizerBars.map((level, idx) => (
                  <span
                    key={idx}
                    className={`w-1.5 origin-bottom rounded-full transition-transform duration-100 ${
                      listening
                        ? "bg-emerald-400"
                        : speaking
                        ? "bg-sky-400"
                        : "bg-slate-700"
                    }`}
                    style={{
                      height: "32px",
                      transform: `scaleY(${level})`,
                    }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                {listening ? (
                  <>
                    <Mic className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">
                      Microphone active — speak your answer
                    </span>
                  </>
                ) : speaking ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-sky-400" />
                    <span className="text-sky-300">
                      Speaking in {persona.accentLabel}
                    </span>
                  </>
                ) : (
                  <span>Ready for your response</span>
                )}
              </div>
            </div>
          </div>

          {/* Live Subtitles / Captions Scrim */}
          <div className="rounded-lg border border-slate-800/80 bg-gradient-to-t from-black/80 via-slate-950/75 to-slate-900/60 px-4 py-3">
            <div className="mb-0.5 text-[11px] font-medium text-slate-400">
              {listening ? "Live Candidate Transcript" : "Current Prompt"}
            </div>
            <p className="text-sm leading-relaxed text-slate-100">
              {captionText}
            </p>
          </div>
        </div>
      )}

      {/* Interactive Architecture Whiteboard Mode */}
      {stageMode === "whiteboard" && (
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {NODE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.kind}
                  type="button"
                  onClick={() => addNode(tpl.kind, tpl.label)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-sky-400 hover:text-white cursor-pointer"
                >
                  <Plus className="h-3 w-3 text-sky-400" />
                  {tpl.label}
                </button>
              ))}
            </div>
            {nodes.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onNodesChange([])}
                className="h-7 px-2 text-xs text-slate-400 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Board
              </Button>
            )}
          </div>

          <div className="relative h-[280px] overflow-hidden rounded-lg border border-slate-800 bg-[#070b12]">
            {nodes.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center text-sm text-slate-400">
                <p>
                  Add system components above to sketch your architecture flow.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Your diagram nodes are attached automatically when you submit
                  your answer.
                </p>
              </div>
            ) : (
              <svg
                viewBox="0 0 600 280"
                className="h-full w-full"
                role="img"
                aria-label="System design architecture whiteboard"
              >
                <defs>
                  <marker
                    id="wb-arrow"
                    markerWidth="8"
                    markerHeight="8"
                    refX="6"
                    refY="3"
                    orient="auto"
                  >
                    <path d="M0,0 L0,6 L6,3 z" fill="#38bdf8" />
                  </marker>
                </defs>
                {nodes.slice(0, -1).map((node, idx) => {
                  const next = nodes[idx + 1];
                  return (
                    <line
                      key={`${node.id}-${next.id}`}
                      x1={node.x + 58}
                      y1={node.y + 22}
                      x2={next.x}
                      y2={next.y + 22}
                      stroke="#38bdf8"
                      strokeOpacity="0.6"
                      strokeWidth="1.5"
                      markerEnd="url(#wb-arrow)"
                    />
                  );
                })}
                {nodes.map((node) => (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => removeNode(node.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      width="124"
                      height="44"
                      rx="8"
                      fill="#111827"
                      stroke="#334155"
                      strokeWidth="1.2"
                    />
                    <text
                      x="62"
                      y="20"
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {node.label}
                    </text>
                    <text
                      x="62"
                      y="35"
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="9"
                    >
                      click to remove
                    </text>
                  </g>
                ))}
              </svg>
            )}
          </div>
        </div>
      )}

      {/* Inline Code Pad Mode */}
      {stageMode === "code" && (
        <div className="space-y-2 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Code Pad — attached automatically when you submit your response
            </span>
          </div>
          <textarea
            value={codeSnippet}
            onChange={(e) => onCodeSnippetChange(e.target.value)}
            rows={12}
            placeholder="// Write implementation or pseudocode here for the interviewer to review..."
            className="w-full rounded-lg border border-slate-800 bg-[#070b12] p-3 font-mono text-xs text-emerald-300 focus:border-sky-400 focus:outline-none"
          />
        </div>
      )}
    </div>
  );
}
