import { z } from "zod";

const API = "https://generativelanguage.googleapis.com/v1beta/models";

// image: an optional photo sent along with the prompt (e.g. a blackboard), as base64 JPEG/PNG.
type Image = { mimeType: "image/jpeg" | "image/png" | "image/webp"; base64: string };
type AskOptions = { system?: string; temperature?: number; retries?: number; image?: Image };

// Google answers 429 / 500 / 503 / 504 when it is busy. Those are worth waiting out.
const BUSY = new Set([429, 500, 503, 504]);
const WAITS_MS = [1000, 3000, 7000]; // how long to wait before each retry on a busy model

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Sends one prompt to Gemini and returns the reply text.
// Retries when the model is busy, then falls back to GEMINI_FALLBACK_MODEL if it is set.
async function generate(message: string, system: string | undefined, temperature: number, image?: Image): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  const main = process.env.GEMINI_MODEL;
  const fallback = process.env.GEMINI_FALLBACK_MODEL;
  if (!key || !main) throw new Error("Missing GEMINI_API_KEY or GEMINI_MODEL in .env.local");

  const models = fallback && fallback !== main ? [main, fallback] : [main];
  let lastError = "";

  for (const model of models) {
    for (let attempt = 0; attempt <= WAITS_MS.length; attempt++) {
      const res = await fetch(`${API}/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          ...(system && { systemInstruction: { parts: [{ text: system }] } }),
          contents: [{ role: "user", parts: [...(image ? [{ inlineData: { mimeType: image.mimeType, data: image.base64 } }] : []), { text: message }] }],
          generationConfig: { responseMimeType: "application/json", temperature },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const parts: { text?: string; thought?: boolean }[] = data.candidates?.[0]?.content?.parts ?? [];
        return parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("");
      }

      lastError = `${model} → ${res.status}: ${await res.text()}`;
      if (!BUSY.has(res.status)) throw new Error(`AI request failed (${lastError})`); // bad key, bad model name: retrying won't help
      if (attempt < WAITS_MS.length) {
        console.warn(`[ai] ${model} busy (${res.status}), retrying in ${WAITS_MS[attempt]}ms`);
        await sleep(WAITS_MS[attempt]);
      }
    }
    if (model !== models[models.length - 1]) console.warn(`[ai] ${model} still busy, switching to ${fallback}`);
  }
  throw new Error(`AI is busy right now, please try again in a minute (${lastError})`);
}

// Asks the AI for JSON, checks it against a schema, and retries once with the error if it's wrong.
export async function askJSON<T>(prompt: string, schema: z.ZodType<T>, opts: AskOptions = {}): Promise<T> {
  const { system, temperature = 0.4, retries = 1, image } = opts;
  let message = prompt;
  let lastError = "";

  for (let attempt = 0; attempt <= retries; attempt++) {
    const text = await generate(message, system, temperature, image);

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