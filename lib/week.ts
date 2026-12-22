import { ALL, FACETS, storiesIn } from "./facets";
import { addDays } from "./format";
import type { Edition, Story } from "./schema";

export const WEEK_TOP = 10;
export interface Week {
  /** Its Monday, and its Sunday. */
  start: string; end: string;
  /** The Sunday edition is out, so the list won't change any more. */
  done: boolean;
  days: number; total: number;
  /** The ten most important stories, and enough others for each facet to have its own ten. */
  items: { day: string; story: Story }[];
}
export const mondayOf = (day: string) => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));

/** Every week worth a page, newest first: the one going on now, and those with more stories than fit in ten. */
export function weeksOf(editions: Edition[]): Week[] {
  const by = new Map<string, Edition[]>();
  for (const e of editions) { const m = mondayOf(e.date); by.set(m, [...(by.get(m) ?? []), e]); }
  const newest = editions[0]?.date ?? "";
  return [...by].sort(([a], [b]) => b.localeCompare(a)).map(([start, list]) => {
    const all = list.flatMap((e) => e.stories.map((story) => ({ day: e.date, story })));
    const stories = all.map((x) => x.story);
    const keep = new Set(FACETS.flatMap((f) => storiesIn(stories, f).slice(0, f.id === ALL.id ? WEEK_TOP + 5 : WEEK_TOP).map((s) => s.id)));
    const end = addDays(start, 6);
    return { start, end, done: newest >= end, days: list.length, total: all.length, items: all.filter((x) => keep.has(x.story.id)) };
  }).filter((w, i) => i === 0 || w.total > WEEK_TOP);
}
