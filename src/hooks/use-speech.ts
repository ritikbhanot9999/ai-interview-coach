"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { InterviewPersona } from "@/types/interview";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export interface SpeakOptions {
  persona?: InterviewPersona;
  overrideVoiceURI?: string;
}

export function pickVoiceForPersona(
  voices: SpeechSynthesisVoice[],
  persona?: InterviewPersona,
  overrideVoiceURI?: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  if (overrideVoiceURI) {
    const manual = voices.find((v) => v.voiceURI === overrideVoiceURI);
    if (manual) return manual;
  }
  if (!persona) return voices[0] ?? null;

  const targetLang = persona.speechLang.toLowerCase();
  const baseLang = targetLang.split("-")[0];

  // 1. Exact locale + voice hint match
  for (const hint of persona.voiceHints) {
    const match = voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith(targetLang) &&
        v.name.toLowerCase().includes(hint)
    );
    if (match) return match;
  }

  // 2. Exact locale match (e.g. en-IN, hi-IN, en-GB, en-US)
  const localeMatch = voices.find(
    (v) => v.lang.toLowerCase() === targetLang
  );
  if (localeMatch) return localeMatch;

  // 3. Name hint across any English/Hindi voice
  for (const hint of persona.voiceHints) {
    const hintMatch = voices.find((v) =>
      v.name.toLowerCase().includes(hint)
    );
    if (hintMatch) return hintMatch;
  }

  // 4. Base language match (e.g. "hi" or "en")
  const baseMatch = voices.find((v) =>
    v.lang.toLowerCase().startsWith(baseLang)
  );
  if (baseMatch) return baseMatch;

  // 5. Fallback to English if Hindi voice isn't installed in browser
  const enFallback = voices.find((v) => v.lang.toLowerCase().startsWith("en"));
  return enFallback ?? voices[0] ?? null;
}

export function useSpeech() {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speechEnergy, setSpeechEnergy] = useState(0);
  const [micBands, setMicBands] = useState<number[]>(() =>
    Array.from({ length: 24 }, () => 0.08)
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const [synthesisSupported, setSynthesisSupported] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const speakPulseRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      speechSynthesis?: SpeechSynthesis;
    };
    setRecognitionSupported(
      Boolean(w.SpeechRecognition || w.webkitSpeechRecognition)
    );
    setSynthesisSupported(Boolean(w.speechSynthesis));

    if (w.speechSynthesis) {
      const loadVoices = () => {
        const list = w.speechSynthesis?.getVoices() ?? [];
        if (list.length > 0) setVoices(list);
      };
      loadVoices();
      w.speechSynthesis.addEventListener("voiceschanged", loadVoices);
      return () => {
        w.speechSynthesis?.removeEventListener("voiceschanged", loadVoices);
      };
    }
  }, []);

  const stopMicAnalyser = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicBands(Array.from({ length: 24 }, () => 0.08));
  }, []);

  const startMicAnalyser = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia)
      return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const bands: number[] = [];
        for (let i = 0; i < 24; i++) {
          const val = (data[i] ?? 0) / 255;
          bands.push(Math.max(0.08, Math.min(1, val * 1.3)));
        }
        setMicBands(bands);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Microphone visualization unavailable; recognition can still operate
    }
  }, []);

  const startListening = useCallback(
    (onTranscript: (text: string) => void, lang = "en-US") => {
      if (typeof window === "undefined") return;
      const w = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (!Ctor) return;

      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = lang;

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript + " ";
          }
        }
        if (finalTranscript.trim()) {
          onTranscript(finalTranscript.trim());
        }
      };

      rec.onerror = () => {
        setListening(false);
        stopMicAnalyser();
      };
      rec.onend = () => {
        setListening(false);
        stopMicAnalyser();
      };

      recognitionRef.current = rec;
      rec.start();
      setListening(true);
      void startMicAnalyser();
    },
    [startMicAnalyser, stopMicAnalyser]
  );

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
    stopMicAnalyser();
  }, [stopMicAnalyser]);

  const clearSpeakPulse = useCallback(() => {
    if (speakPulseRef.current !== null) {
      window.clearInterval(speakPulseRef.current);
      speakPulseRef.current = null;
    }
    setSpeechEnergy(0);
  }, []);

  const speak = useCallback(
    (text: string, options?: SpeakOptions) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      window.speechSynthesis.cancel();
      clearSpeakPulse();

      const utterance = new SpeechSynthesisUtterance(text);
      const selectedVoice = pickVoiceForPersona(
        voices,
        options?.persona,
        options?.overrideVoiceURI
      );

      if (selectedVoice) {
        utterance.voice = selectedVoice;
        utterance.lang = selectedVoice.lang;
      } else if (options?.persona?.speechLang) {
        utterance.lang = options.persona.speechLang;
      }

      utterance.rate = options?.persona?.rate ?? 1.0;
      utterance.pitch = options?.persona?.pitch ?? 1.0;

      utterance.onstart = () => {
        setSpeaking(true);
        setSpeechEnergy(0.65);
        speakPulseRef.current = window.setInterval(() => {
          setSpeechEnergy(0.35 + Math.random() * 0.55);
        }, 140);
      };
      utterance.onboundary = () => {
        setSpeechEnergy(0.95);
      };
      utterance.onend = () => {
        setSpeaking(false);
        clearSpeakPulse();
      };
      utterance.onerror = () => {
        setSpeaking(false);
        clearSpeakPulse();
      };

      window.speechSynthesis.speak(utterance);
    },
    [voices, clearSpeakPulse]
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    clearSpeakPulse();
  }, [clearSpeakPulse]);

  useEffect(() => {
    return () => {
      stopMicAnalyser();
      clearSpeakPulse();
    };
  }, [stopMicAnalyser, clearSpeakPulse]);

  return {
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
  };
}
