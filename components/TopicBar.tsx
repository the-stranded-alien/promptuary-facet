import { TOPICS } from "@/lib/taxonomy";

/** What an edition is made of: one block per topic, as wide as its share of the stories. */
export function TopicBar({ topics }: { topics: string[] }) {
  const tally = TOPICS.map((t) => ({ ...t, n: topics.filter((x) => x === t.id).length })).filter((t) => t.n).sort((a, b) => b.n - a.n);
  return <span className="f-topicbar" aria-hidden="true">{tally.map((t) => <i key={t.id} data-facet={t.facet} style={{ flexGrow: t.n }} />)}</span>;
}
