import { z } from "zod";

const API = "https://generativelanguage.googleapis.com/v1beta/models";

type AskOptions = { system?: string; temperature?: number; retries?: number };

// Asks the AI for JSON, checks it against a schema, and retries once with the error if it's wrong.
export async function askJSON<T>(prompt: string, schema: z.ZodType<T>, opts: AskOptions = {}): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!key || !model) throw new Error("Missing GEMINI_API_KEY or GEMINI_MODEL in .env.local");

  const { system, temperature = 0.4, retries = 1 } = opts;
  let message = prompt;
  let lastError = "";

  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(`${API}/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        ...(system && { systemInstruction: { parts: [{ text: system }] } }),
        contents: [{ role: "user", parts: [{ text: message }] }],
        generationConfig: { responseMimeType: "application/json", temperature },
      }),
    });
    if (!res.ok) throw new Error(`AI request failed (${res.status}): ${await res.text()}`);

    const data = await res.json();
    const parts: { text?: string; thought?: boolean }[] = data.candidates?.[0]?.content?.parts ?? [];
    const text = parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("");

    try {
      const parsed = schema.safeParse(JSON.parse(text));
      if (parsed.success) return parsed.data;
      lastError = parsed.error.message;
    } catch {
      lastError = "The reply was not valid JSON.";
    }
    message = `${prompt}\n\nYour previous reply was rejected: ${lastError}\nReturn only JSON in the exact shape asked for.`;
  }
  throw new Error(`AI returned bad JSON after ${retries + 1} tries: ${lastError}`);
}