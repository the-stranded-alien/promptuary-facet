import { TOPICS } from "@/lib/taxonomy";

const tally = (topics: string[]) => TOPICS.map((t) => ({ ...t, n: topics.filter((x) => x === t.id).length })).filter((t) => t.n).sort((a, b) => b.n - a.n);

/** What the edition is made of: one coloured block per topic, as wide as its share of the stories. Pressing one filters by it. */
export function TopicStrip({ topics, selected, onSelect }: { topics: string[]; selected: string; onSelect: (id: string) => void }) {
  return (
    <div className="f-strip" role="group" aria-label="Topic" data-filtered={selected !== "all" || undefined}>
      {tally(topics).map((t) => (
        <button key={t.id} type="button" data-facet={t.facet} aria-pressed={selected === t.id} style={{ flexGrow: t.n }} onClick={() => onSelect(t.id)}>
          <i aria-hidden="true" /><b>{t.label}</b> <span>{t.n}</span>
        </button>
      ))}
    </div>
  );
}
/** The same strip without labels, for lists of editions. */
export function TopicBar({ topics }: { topics: string[] }) {
  return <span className="f-topicbar" aria-hidden="true">{tally(topics).map((t) => <i key={t.id} data-facet={t.facet} style={{ flexGrow: t.n }} />)}</span>;
}
