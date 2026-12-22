/** Chrome's built-in Summarizer. Runs on the device; the text never leaves the browser. */
type Availability = "unavailable" | "downloadable" | "downloading" | "available";
interface CreateOptions {
  type: "tldr" | "key-points" | "teaser";
  format: "plain-text";
  length: "short" | "medium" | "long";
  outputLanguage?: string;
  expectedInputLanguages?: readonly string[];
  sharedContext?: string;
}
interface SummarizerSession { summarize(text: string, o?: { signal?: AbortSignal; context?: string }): Promise<string>; destroy(): void }
interface SummarizerApi {
  availability(o?: CreateOptions): Promise<Availability>;
  create(o: CreateOptions & { signal?: AbortSignal; monitor?: (m: EventTarget) => void }): Promise<SummarizerSession>;
}

const api = () => (globalThis as { Summarizer?: SummarizerApi }).Summarizer;
const base = { format: "plain-text", outputLanguage: "en", expectedInputLanguages: ["en"] } as const;

export async function aiAvailable(): Promise<boolean> {
  try {
    const s = api();
    return !!s && (await s.availability({ ...base, type: "tldr", length: "short" })) !== "unavailable";
  } catch {
    return false;
  }
}

export async function summarize(text: string, o: { type: CreateOptions["type"]; length: CreateOptions["length"]; signal: AbortSignal; onProgress?: (percent: number) => void }): Promise<string> {
  const s = api();
  if (!s) throw new Error("This browser has no on-device AI.");
  const session = await s.create({
    ...base, type: o.type, length: o.length, signal: o.signal,
    monitor: (m) => m.addEventListener("downloadprogress", (e) => o.onProgress?.(Math.round(((e as ProgressEvent).loaded ?? 0) * 100))),
  });
  try {
    return (await session.summarize(text, { signal: o.signal })).trim();
  } finally {
    session.destroy();
  }
}
