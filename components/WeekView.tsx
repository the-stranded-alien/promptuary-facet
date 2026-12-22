"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Search } from "@/icons";
import { ALL, hasWord, storiesIn } from "@/lib/facets";
import { plural, weekSpan } from "@/lib/format";
import { WEEK_TOP, type Week } from "@/lib/week";
import { useFacet } from "./FacetProvider";
import { FacetTabs } from "./FacetTabs";
import { StoryGrid } from "./StoryGrid";
import { StoryPanel } from "./StoryPanel";
import { EmptyState } from "./ui";

/** The week's ten most important stories, for whoever missed a few days. */
export function WeekView({ week, others }: { week: Week; others: { start: string; end: string }[] }) {
  const { facet, facets, prefs, setFacet } = useFacet();
  const { top, counts, dayOf } = useMemo(() => {
    const heard = week.items.map((i) => i.story).filter((s) => !hasWord(`${s.title} ${s.whyRead}`, prefs.mute));
    const ten = (f: typeof facet) => storiesIn(heard, f).slice(0, WEEK_TOP);
    return { top: ten(facet), counts: Object.fromEntries(facets.map((f) => [f.id, ten(f).length])), dayOf: new Map(week.items.map((i) => [i.story.id, i.day])) };
  }, [week, facet, facets, prefs.mute]);
  const day = (id: string) => dayOf.get(id)!;
  const what = `${top.length === 1 ? "story" : `${top.length} stories`} that mattered most${facet.id === ALL.id ? "" : ` for ${facet.name}`}`;
  return (
    <div className="f-page f-week">
      <header className="f-page-head">
        <h1>{week.done ? `The week of ${weekSpan(week.start, week.end)}` : "The week so far"}</h1>
        <p className="f-lede">{top.length ? `The ${what}, out of ${week.total} in ${plural(week.days, "edition")}.` : `${week.total} stories in ${plural(week.days, "edition")}.`}{!week.done && ` It changes with every edition until Sunday.`}</p>
      </header>
      <FacetTabs counts={counts} />
      {top.length ? <StoryPanel items={top.map((story) => ({ day: day(story.id), story }))}><StoryGrid stories={top} day={(s) => day(s.id)} front week /></StoryPanel>
        : <EmptyState icon={Search} art="search" title={`Nothing for ${facet.name} this week`} action={<button type="button" className="f-btn f-btn-primary" onClick={() => setFacet(ALL.id)}>Show the top ten</button>}>Other facets have stories this week.</EmptyState>}
      {others.length > 0 && <nav className="f-weeks" aria-label="Other weeks"><h2>Other weeks</h2><ul>{others.map((w) => <li key={w.start}><Link href={`/week/${w.start}/`}>{weekSpan(w.start, w.end)}</Link></li>)}</ul></nav>}
    </div>
  );
}
