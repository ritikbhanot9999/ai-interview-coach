import "server-only";
import mammoth from "mammoth";
import { extractText } from "unpdf";

export const MAX_RESUME_BYTES = 4 * 1024 * 1024; // 4 MB limit per README

export async function parseResumeBuffer(
  fileName: string,
  buffer: Buffer
): Promise<string> {
  if (buffer.byteLength > MAX_RESUME_BYTES) {
    throw new Error("Resume exceeds the 4 MB maximum file size.");
  }

  const lower = fileName.toLowerCase();

  if (lower.endsWith(".pdf")) {
    const result = await extractText(new Uint8Array(buffer), {
      mergePages: true,
    });
    const text = Array.isArray(result.text)
      ? result.text.join("\n")
      : String(result.text || "");
    return text.trim();
  }

  if (lower.endsWith(".docx")) {
    const result = await mammoth.extractRawText({ buffer });
    return (result.value || "").trim();
  }

  if (lower.endsWith(".txt") || lower.endsWith(".md")) {
    return buffer.toString("utf-8").trim();
  }

  throw new Error("Unsupported file format. Please upload PDF, DOCX, or TXT.");
}
