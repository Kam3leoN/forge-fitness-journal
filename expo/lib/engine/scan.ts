// Reading a training sheet with an AI provider: the request each provider expects and what comes back.

export type ProviderKind = "openai" | "anthropic" | "gemini" | "compatible";

export interface Provider {
  kind: ProviderKind;
  baseUrl: string;
  model: string;
}

export const PROVIDER_DEFAULTS: Record<ProviderKind, { baseUrl: string; model: string }> = {
  openai: { baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini" },
  anthropic: { baseUrl: "https://api.anthropic.com/v1", model: "claude-sonnet-4-5" },
  gemini: { baseUrl: "https://generativelanguage.googleapis.com/v1beta", model: "gemini-2.5-flash" },
  compatible: { baseUrl: "http://192.168.1.10:11434/v1", model: "" },
};

export const SCAN_PROMPT =
  'This photo is a strength training sheet. List every exercise on it. Answer with JSON only, in this shape: {"exercises":[{"name":"Bench press","sets":3,"reps":"8-12","restSec":90}]}. ' +
  "Keep each exercise name as written on the sheet. Use 0 for a value the sheet does not give. No text outside the JSON.";

const trimUrl = (url: string) => url.trim().replace(/\/+$/, "");

/** True when the address is a computer on the user's own network: nothing leaves home. */
export function isLocalHost(baseUrl: string): boolean {
  const host = /^[a-z]+:\/\/([^/:]+)/i.exec(baseUrl.trim())?.[1]?.toLowerCase() ?? "";
  return host === "localhost" || host.endsWith(".local") || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);
}

export interface HttpRequest {
  url: string;
  headers: Record<string, string>;
  body: string;
}

/** `image` is base64 without a data: prefix; leave it out for a text-only test. */
export function buildRequest(p: Provider, key: string, prompt: string, image?: { base64: string; mime: string }): HttpRequest {
  const base = trimUrl(p.baseUrl);
  const json = { "Content-Type": "application/json" };
  if (p.kind === "anthropic") {
    const content: unknown[] = [{ type: "text", text: prompt }];
    if (image) content.unshift({ type: "image", source: { type: "base64", media_type: image.mime, data: image.base64 } });
    return {
      url: `${base}/messages`,
      headers: { ...json, "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model: p.model, max_tokens: 2000, messages: [{ role: "user", content }] }),
    };
  }
  if (p.kind === "gemini") {
    const parts: unknown[] = [{ text: prompt }];
    if (image) parts.unshift({ inline_data: { mime_type: image.mime, data: image.base64 } });
    return {
      url: `${base}/models/${encodeURIComponent(p.model)}:generateContent`,
      headers: { ...json, "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts }] }),
    };
  }
  const content: unknown[] = [{ type: "text", text: prompt }];
  if (image) content.push({ type: "image_url", image_url: { url: `data:${image.mime};base64,${image.base64}` } });
  return {
    url: `${base}/chat/completions`,
    headers: key ? { ...json, Authorization: `Bearer ${key}` } : json,
    body: JSON.stringify({ model: p.model, messages: [{ role: "user", content }] }),
  };
}

/** The text of the provider's answer, or "" when the reply has none. */
export function readReply(kind: ProviderKind, reply: unknown): string {
  const r = reply as Record<string, any>;
  try {
    if (kind === "anthropic") return (r.content as any[]).map((c) => c.text ?? "").join("");
    if (kind === "gemini") return (r.candidates[0].content.parts as any[]).map((c) => c.text ?? "").join("");
    const content = r.choices[0].message.content;
    return typeof content === "string" ? content : (content as any[]).map((c) => c.text ?? "").join("");
  } catch {
    return "";
  }
}

export interface ScanItem {
  name: string;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
}

const int = (v: unknown) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** Reads the provider's answer, with or without a code fence around the JSON. Empty when nothing usable. */
export function parseScan(text: string): ScanItem[] {
  const from = text.indexOf("{");
  const to = text.lastIndexOf("}");
  if (from < 0 || to <= from) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.slice(from, to + 1));
  } catch {
    return [];
  }
  const list = (parsed as { exercises?: unknown }).exercises;
  if (!Array.isArray(list)) return [];
  const out: ScanItem[] = [];
  for (const raw of list as Record<string, unknown>[]) {
    const name = String(raw?.name ?? "").trim();
    if (!name) continue;
    const reps = (String(raw.reps ?? "").match(/\d+/g) ?? []).map(Number).filter((n) => n > 0);
    const repMin = int(raw.repMin) || reps[0] || 0;
    const repMax = Math.max(repMin, int(raw.repMax) || reps[reps.length - 1] || 0);
    out.push({ name, sets: int(raw.sets), repMin, repMax, restSec: int(raw.restSec ?? raw.rest) });
  }
  return out;
}

export const normalizeName = (name: string) =>
  name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** The catalog exercise a scanned name refers to, or null when it is a new one. */
export function matchExercise(name: string, catalog: { id: string; name: string }[]): string | null {
  const wanted = normalizeName(name);
  if (!wanted) return null;
  const exact = catalog.find((e) => normalizeName(e.name) === wanted);
  if (exact) return exact.id;
  if (wanted.length < 5) return null;
  return catalog.find((e) => normalizeName(e.name).length >= 5 && (normalizeName(e.name).includes(wanted) || wanted.includes(normalizeName(e.name))))?.id ?? null;
}
