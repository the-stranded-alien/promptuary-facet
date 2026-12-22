"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { Search } from "@/icons";
import { ALL, hasWord, storiesIn } from "@/lib/facets";
import { longDate, plural } from "@/lib/format";
import { viewStore } from "@/lib/prefs";
import { rank } from "@/lib/rank";
import type { Story } from "@/lib/schema";
import { shades } from "@/lib/front";
import type { ArtId } from "@/lib/art";
import { topicFacet, topicLabel, type TopicId } from "@/lib/taxonomy";
import { useFacet } from "./FacetProvider";
import { FacetTabs } from "./FacetTabs";
import { StoryArt } from "./StoryArt";
import { StoryCard } from "./StoryCard";
import { StoryPanel } from "./StoryPanel";
import { TopicLinks } from "./TopicLinks";
import { EmptyState } from "./ui";

const ART: Record<TopicId, ArtId> = { ai: "tokens", databases: "columns", systems: "agreement", engineering: "pipeline", tools: "tree" };

/** Everything Facet has published on one topic: what mattered most lately, then every day. */
export function TopicView({ topic, items, total }: { topic: TopicId; items: { day: string; story: Story }[]; total: number }) {
  const { facet, facets, prefs, setFacet } = useFacet();
  useEffect(() => { viewStore.follow(); }, []);
  const { shown, counts, dayOf } = useMemo(() => {
    const heard = items.map((i) => i.story).filter((s) => !hasWord(`${s.title} ${s.whyRead}`, prefs.mute));
    return { shown: storiesIn(heard, facet), counts: Object.fromEntries(facets.map((f) => [f.id, storiesIn(heard, f).length])), dayOf: new Map(items.map((i) => [i.story.id, i.day])) };
  }, [items, facet, facets, prefs.mute]);
  const days = [...new Set(items.map((i) => i.day))].map((day) => ({ day, stories: rank(shown.filter((s) => dayOf.get(s.id) === day)) })).filter((d) => d.stories.length);
  // Only once there's enough to choose from; before that the list says it all.
  const recent = days.slice(0, 14).flatMap((d) => d.stories);
  const top = recent.length >= 10 ? rank(recent).slice(0, 3) : [];
  const shade = shades([...top, ...days.flatMap((d) => d.stories).filter((s) => !top.includes(s))]);
  const label = topicLabel(topic);
  const listed = [...top, ...days.flatMap((d) => d.stories).filter((s) => !top.includes(s))].map((story) => ({ day: dayOf.get(story.id)!, story }));
  const since = items.at(-1)?.day;

  return (
    <div className="f-page f-topic-page">
      <header className="f-page-head f-hero f-face" data-facet={topicFacet(topic)}>
        <div className="f-hero-art"><StoryArt art={ART[topic]} /></div>
        <h1>{label}</h1>
        <p className="f-lede">{total ? `${plural(total, "story", "stories")}${since && total === items.length ? ` since ${longDate(since)}` : ""}, newest first.` : "Nothing published on this yet."}{total > items.length && <> These are the latest {items.length}. <Link className="f-link" href="/archive/">Search the archive</Link> for older ones.</>}</p>
      </header>
      <TopicLinks current={topic} />
      <FacetTabs counts={counts} />
      {days.length ? (
        <StoryPanel items={listed}><div className="f-stories">
          {top.length > 0 && <section className="f-tier" aria-label="Most important lately"><h2>Most important lately</h2><div className="f-need">{top.map((s) => <StoryCard key={s.id} story={s} day={dayOf.get(s.id)!} look="need" shade={shade.get(s.id)} under />)}</div></section>}
          {days.map(({ day, stories }) => {
            const rest = stories.filter((s) => !top.includes(s));
            return rest.length > 0 && <section key={day} className="f-tier" aria-label={longDate(day)}><h2><Link href={`/${day}/`}>{longDate(day)}</Link></h2><div className="f-lines">{rest.map((s) => <StoryCard key={s.id} story={s} day={day} look="line" shade={shade.get(s.id)} under />)}</div></section>;
          })}
        </div></StoryPanel>
      ) : (
        <EmptyState icon={Search} art="search" title={`Nothing on ${label} for ${facet.name} yet`} action={facet.id !== ALL.id && items.length > 0 ? <button type="button" className="f-btn f-btn-primary" onClick={() => setFacet(ALL.id)}>Show every story on {label}</button> : undefined}>
          It fills up as new editions come out.
        </EmptyState>
      )}
    </div>
  );
}
