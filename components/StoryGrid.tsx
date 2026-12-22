import type { ReactNode } from "react";
import { frontPage, shades } from "@/lib/front";
import { shortDate } from "@/lib/format";
import { topicFacet } from "@/lib/taxonomy";
import { scoreOf, SORTS, type SortKey } from "@/lib/rank";
import type { Story } from "@/lib/schema";
import { StoryCard, type StoryLook } from "./StoryCard";
import { StoryLink } from "./StoryPanel";

interface Props {
  stories: Story[]; /** The edition, or each story's own when they come from several. */ day: string | ((s: Story) => string); /** A week's top stories, numbered and with their day. */ week?: boolean; preview?: boolean; active?: string | null;
  /** Lay it out as a front page. Filtered or re-sorted lists have no lead, so every story gets the same look. */
  front?: boolean;
  /** The order the reader chose, shown on each story. */
  sort?: SortKey;
  /** The page's title, and a few words about it. They sit on the dark panel beside the lead. */
  head?: ReactNode; about?: ReactNode;
}

/** The front page: the lead with the day in short, then three tiers that get quieter. lib/front.ts decides who goes where. */
export function StoryGrid({ stories, day, front, preview, active, sort, head, about, week }: Props) {
  const dayOf = typeof day === "function" ? day : () => day;
  const name = week ? "The week in 30 seconds" : "The day in 30 seconds";
  const noteFor = (s: Story) => week ? new Date(`${dayOf(s)}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }) : !sort ? undefined : sort === "newest" ? (s.published ? shortDate(s.published.slice(0, 10)) : undefined) : `${SORTS.find((x) => x.id === sort)!.label} ${scoreOf(s, sort)} of 10`;
  const shade = shades(stories);
  const card = (s: Story, look: StoryLook, under = false) => <StoryCard key={s.id} under={under} story={s} day={dayOf(s)} look={look} shade={shade.get(s.id)} preview={preview} active={active === s.id} note={noteFor(s)} />;
  if (!front) return <div className="f-stories"><div className="f-briefs">{stories.map((s) => card(s, "brief"))}</div></div>;
  const { layout, lead, short, need, worth, brief } = frontPage(stories);
  return (
    <div className="f-stories">
      <div className="f-front">
        <div className="f-top" data-layout={layout}>
          {card(lead, "lead")}
          {(head || about || short.length > 0) && (
            <div className="f-side f-face" data-facet="ink">
              {head && <div className="f-top-head">{head}{about}</div>}
              {short.length > 0 && (
                <section className="f-short" aria-label={name}>
                  <p className="h">{name}</p>
                  <ol>{short.map((s) => <li key={s.id}><i data-facet={topicFacet(s.topic)} className="f-face" aria-hidden="true" />{preview ? <span>{s.gist ?? s.title}</span> : <StoryLink day={dayOf(s)} id={s.id}>{s.gist ?? s.title}</StoryLink>}</li>)}</ol>
                </section>
              )}
            </div>
          )}
        </div>
        {need.length > 0 && <Tier title="Need to know" className="f-need">{need.map((s) => card(s, "need", true))}</Tier>}
        {worth.length > 0 && <Tier title={layout === "quiet" ? week ? "Also this week" : "Also today" : "Worth your time"} className="f-briefs">{worth.map((s) => card(s, "brief", true))}</Tier>}
        {brief.length > 0 && <Tier title="In brief" className="f-lines">{brief.map((s) => card(s, "line", true))}</Tier>}
      </div>
    </div>
  );
}

function Tier({ title, className, children }: { title: string; className: string; children: ReactNode }) {
  return <section className="f-tier" aria-label={title}><h2>{title}</h2><div className={className}>{children}</div></section>;
}
