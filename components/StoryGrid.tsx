import { shortDate } from "@/lib/format";
import { scoreOf, SORTS, type SortKey } from "@/lib/rank";
import type { Story } from "@/lib/schema";
import { StoryCard, type StoryLook } from "./StoryCard";

/**
 * The front page: a lead, three stories beside it, then features and briefs.
 * Filtered or re-sorted lists have no lead, so every story gets the same look.
 */
export function StoryGrid({ stories, day, front, preview, active, sort }: { stories: Story[]; day: string; front?: boolean; preview?: boolean; active?: string | null; /** The order the reader chose, shown on each story. */ sort?: SortKey }) {
  const noteFor = (s: Story) => !sort ? undefined : sort === "newest" ? (s.published ? shortDate(s.published.slice(0, 10)) : undefined) : `${SORTS.find((x) => x.id === sort)!.label} ${scoreOf(s, sort)} of 10`;
  const card = (s: Story, look: StoryLook) => (
    <StoryCard key={s.id} story={s} day={day} look={look} preview={preview} active={active === s.id}
      note={noteFor(s)} />
  );
  if (!front) return <div className="f-stories"><div className="f-briefs">{stories.map((s) => card(s, "brief"))}</div></div>;
  const wire = stories.slice(1, 4);
  const rest = stories.slice(4);
  // An odd number starts with a row of three and an even one with a row of two, so pairs always fill the rows after it.
  const across = rest.length < 2 ? 0 : rest.length % 2 ? 3 : 2;
  return (
    <div className="f-stories">
      <div className="f-front">
        <div className="f-top" data-alone={!wire.length || undefined}>
          {card(stories[0], "lead")}
          {wire.length > 0 && <div className="f-wire">{wire.map((s) => card(s, "wire"))}</div>}
        </div>
        {across > 0 && <div className="f-features" data-across={across}>{rest.slice(0, across).map((s) => card(s, "feature"))}</div>}
        {rest.length > across && <div className="f-briefs">{rest.slice(across).map((s) => card(s, "brief"))}</div>}
      </div>
    </div>
  );
}
