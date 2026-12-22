"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { Story } from "@/lib/schema";
import { skyline } from "@/lib/skyline";
import { HUES } from "@/lib/themes";
import { topicFacet, topicLabel } from "@/lib/taxonomy";
import { StoryLink } from "./StoryPanel";

/**
 * The opening of an edition or a week: its title, its skyline and the short version. It fills the width of the window and
 * stays apart from the stories below, which start on the page's own colour.
 */
export function Stage({ bar, title, about, stories, inFacet, short, shortTitle, day }: {
  bar?: ReactNode; title: string; about?: ReactNode;
  /** Every story gets a tower. The ones that aren't in the reader's facet are only outlined. */
  stories: Story[]; inFacet: Story[];
  short: Story[]; shortTitle: string; day: (s: Story) => string;
}) {
  return (
    <header className="f-stage f-face" data-facet="ink">
      <div className="in">
        {bar}
        <div className="f-stage-head"><h1>{title}</h1>{about}</div>
        <City stories={stories} inFacet={inFacet} />
        {short.length > 0 && (
          <section className="f-short" aria-label={shortTitle}>
            <h2>{shortTitle}</h2>
            <ol>{short.map((s) => <li key={s.id}><i data-facet={topicFacet(s.topic)} className="f-face" aria-hidden="true" /><StoryLink day={day(s)} id={s.id}>{s.gist ?? s.title}</StoryLink></li>)}</ol>
          </section>
        )}
      </div>
    </header>
  );
}

/** Decorative for a screen reader, which has the same stories as a list below. */
function City({ stories, inFacet }: { stories: Story[]; inFacet: Story[] }) {
  const city = useMemo(() => skyline(stories), [stories]);
  const [over, setOver] = useState<string | null>(null);
  const shown = new Set(inFacet.map((s) => s.id));
  const story = stories.find((s) => s.id === over);
  const go = (id: string) => { const el = document.getElementById(id); el?.scrollIntoView({ block: "center" }); el?.focus({ preventScroll: true }); };
  return (
    <div className="f-city" aria-hidden="true" onPointerLeave={() => setOver(null)}>
      <svg viewBox={city.viewBox} focusable="false">
        <defs>
          {HUES.map((h) => (["l", "r"] as const).map((side) => (
            <linearGradient key={h + side} id={`city-${h}-${side}`} x1="0" y1="0" x2="0" y2="1" data-hue={h} data-side={side}><stop offset="0" /><stop offset="1" /></linearGradient>
          )))}
        </defs>
        {city.lots.map((b, i) => <g key={i} className="lot"><polygon points={b.left} /><polygon points={b.right} /><polygon className="t" points={b.top} /></g>)}
        {city.towers.map((t, i) => {
          const hue = topicFacet(t.topic);
          return (
            <g key={t.id} className="tower" data-hue={hue} data-out={!shown.has(t.id) || undefined} data-over={over === t.id || undefined} style={{ animationDelay: `${Math.round((i / city.towers.length) * 520)}ms` }} onPointerEnter={() => setOver(t.id)} onClick={() => shown.has(t.id) && go(t.id)}>
              {t.blocks.map((b, k) => <g key={k}><polygon points={b.left} fill={`url(#city-${hue}-l)`} /><polygon points={b.right} fill={`url(#city-${hue}-r)`} /><polygon className="t" points={b.top} /><path d={b.floors} /></g>)}
            </g>
          );
        })}
      </svg>
      <p>{story ? <><b>{topicLabel(story.topic)}</b> {story.title}</> : <>Every tower is a story. The taller it is, the more it matters.</>}</p>
    </div>
  );
}
