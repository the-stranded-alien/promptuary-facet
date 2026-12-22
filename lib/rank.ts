import type { Story } from "./schema";

const WEIGHTS = { interest: 0.4, depth: 0.25, utility: 0.2, novelty: 0.15 } as const;
export type SortKey = "importance" | "newest" | keyof typeof WEIGHTS;
export const SORTS: { id: SortKey; label: string }[] = [
  { id: "importance", label: "Importance" },
  { id: "newest", label: "Newest" },
  { id: "depth", label: "Depth" },
  { id: "utility", label: "Usefulness" },
  { id: "novelty", label: "Novelty" },
];
const round = (n: number) => Math.round(n * 10) / 10;

/** Weighted average of the scores a story has, to one decimal. Missing scores don't count against it. */
export function overall(scores: Story["scores"]): number {
  let sum = 0;
  let weight = 0;
  for (const [k, w] of Object.entries(WEIGHTS)) {
    const v = scores[k as keyof typeof WEIGHTS];
    if (v !== undefined) { sum += v * w; weight += w; }
  }
  return weight ? round(sum / weight) : 0;
}

export interface Signals {
  /** 1 to 10: how much this changes for readers. */
  impact: number;
  /** Points on Hacker News, or something comparable. Leave out when unknown. */
  points?: number;
  /** How many other places report the same event. */
  also: number;
  /** The people who did the work wrote it. */
  original: boolean;
  /** Hours since it came out. Leave out when unknown. */
  age?: number;
}
/** Impact 35%, discussion 30%, original source 20%, freshness 15%. */
export function importanceOf({ impact, points, also, original, age }: Signals): number {
  // Twice the points is one step up, not twice as important: 20 points is about 4, 400 about 8.
  const discussion = Math.min(10, (points ? 3 + 3.6 * Math.log10(1 + points / 20) : 3) + 1.5 * also);
  const fresh = age === undefined ? 5 : age <= 12 ? 10 : Math.max(5, 10 - ((age - 12) / 24) * 5);
  return round(0.35 * impact + 0.3 * discussion + 0.2 * (original ? 10 : 4) + 0.15 * fresh);
}
/** Stories published before importance existed have quality scores only, so they rank a little below equally good new ones. */
export const importance = (s: Pick<Story, "importance" | "scores">) => s.importance ?? round(overall(s.scores) * 0.7);

export const scoreOf = (s: Story, by: Exclude<SortKey, "newest">): number => (by === "importance" ? importance(s) : (s.scores[by] ?? 0));

/** Highest first; ties keep the edition's own order. */
export function rank<T extends Story>(stories: T[], by: SortKey = "importance"): T[] {
  const value = by === "newest" ? (s: T) => (s.published ? Date.parse(s.published) : 0) : (s: T) => scoreOf(s, by);
  return [...stories].sort((a, b) => value(b) - value(a));
}
