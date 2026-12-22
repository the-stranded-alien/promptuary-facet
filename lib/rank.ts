import type { Story } from "./schema";

const WEIGHTS = { interest: 0.4, depth: 0.25, utility: 0.2, novelty: 0.15 } as const;
export type SortKey = "overall" | keyof typeof WEIGHTS;
export const SORTS: { id: SortKey; label: string }[] = [
  { id: "overall", label: "Overall" },
  { id: "depth", label: "Depth" },
  { id: "utility", label: "Usefulness" },
  { id: "novelty", label: "Novelty" },
];

/** Weighted average of the scores a story has, to one decimal. Missing scores don't count against it. */
export function overall(scores: Story["scores"]): number {
  let sum = 0;
  let weight = 0;
  for (const [k, w] of Object.entries(WEIGHTS)) {
    const v = scores[k as keyof typeof WEIGHTS];
    if (v !== undefined) { sum += v * w; weight += w; }
  }
  return weight ? Math.round((sum / weight) * 10) / 10 : 0;
}

export const scoreOf = (s: Story, by: SortKey): number => (by === "overall" ? overall(s.scores) : (s.scores[by] ?? 0));

/** Highest first; ties keep the edition's own order. */
export function rank(stories: Story[], by: SortKey = "overall"): Story[] {
  return [...stories].sort((a, b) => scoreOf(b, by) - scoreOf(a, by));
}
