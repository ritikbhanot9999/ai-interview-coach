import "server-only";

export interface ServiceHealth {
  llm: { configured: boolean; provider: string };
  supabase: { configured: boolean; mode: "live" | "in-memory-mock" };
  judge0: { configured: boolean };
  stt: { configured: boolean };
}

export function getServiceHealth(): ServiceHealth {
  const provider =
    process.env.LLM_PROVIDER ||
    (process.env.ANTHROPIC_API_KEY
      ? "anthropic"
      : process.env.OPENAI_API_KEY
      ? "openai"
      : "local-simulator");

  const llmConfigured = Boolean(
    process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY
  );
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const judge0Configured = Boolean(
    process.env.JUDGE0_URL && process.env.JUDGE0_API_KEY
  );
  const sttConfigured = Boolean(process.env.STT_API_KEY);

  return {
    llm: { configured: llmConfigured, provider },
    supabase: {
      configured: supabaseConfigured,
      mode: supabaseConfigured ? "live" : "in-memory-mock",
    },
    judge0: { configured: judge0Configured },
    stt: { configured: sttConfigured },
  };
}

export async function callLLM(
  systemPrompt: string,
  userPrompt: string
): Promise<string | null> {
  const provider = (
    process.env.LLM_PROVIDER ||
    (process.env.ANTHROPIC_API_KEY ? "anthropic" : "openai")
  ).toLowerCase();

  try {
    if (provider === "anthropic" && process.env.ANTHROPIC_API_KEY) {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: process.env.LLM_MODEL || "claude-3-5-sonnet-latest",
          max_tokens: 1200,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        content?: Array<{ type: string; text?: string }>;
      };
      return data.content?.find((c) => c.type === "text")?.text ?? null;
    }

    if (process.env.OPENAI_API_KEY) {
      const baseUrl = (
        process.env.LLM_BASE_URL || "https://api.openai.com/v1"
      ).replace(/\/$/, "");
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.LLM_MODEL || "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.4,
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return data.choices?.[0]?.message?.content ?? null;
    }
  } catch (err) {
    console.warn("[AI Studio] LLM request failed, falling back:", err);
  }
  return null;
}
