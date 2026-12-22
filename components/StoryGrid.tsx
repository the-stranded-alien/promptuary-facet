import type { Story } from "@/lib/schema";
import { StoryCard, type StoryLook } from "./StoryCard";

/**
 * The front page: a lead, three ranked stories beside it, then features and briefs.
 * Filtered or re-sorted lists have no lead, so every story gets the same look.
 */
export function StoryGrid({ stories, day, front, preview, active }: { stories: Story[]; day: string; front?: boolean; preview?: boolean; active?: string | null }) {
  const card = (s: Story, look: StoryLook, place?: number) => <StoryCard key={s.id} story={s} day={day} look={look} place={place} preview={preview} active={active === s.id} />;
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
        {wire.length > 0 && <div className="f-wire">{wire.map((s, i) => card(s, "wire", i + 2))}</div>}
      </div>
      {across > 0 && <div className="f-features" data-across={across}>{rest.slice(0, across).map((s) => card(s, "feature"))}</div>}
      {rest.length > across && <div className="f-briefs">{rest.slice(across).map((s) => card(s, "brief"))}</div>}
    </div>
    </div>
  );
}
