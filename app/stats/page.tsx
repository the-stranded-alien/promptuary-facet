import type { Metadata } from "next";
import { StatsView } from "@/components/StatsView";
import { getEditions, getStats } from "@/lib/content";
import { sourceLabel, topicLabel, typeLabel } from "@/lib/taxonomy";

export const metadata: Metadata = { title: "Stats", description: "What the newsletter has covered so far.", alternates: { canonical: "/stats/" } };

export default function Page() {
  const editions = getEditions();
  const stories = editions.flatMap((e) => e.stories);
  const tally = (label: (s: (typeof stories)[number]) => string): [string, number][] => {
    const n = new Map<string, number>();
    for (const s of stories) n.set(label(s), (n.get(label(s)) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  };
  return <StatsView data={{
    editions: editions.map((e) => ({ date: e.date, count: e.stories.length })).reverse(),
    types: tally((s) => typeLabel(s.type)), topics: tally((s) => topicLabel(s.topic)), sources: tally((s) => sourceLabel(s.source)), ai: getStats(),
  }} />;
}
