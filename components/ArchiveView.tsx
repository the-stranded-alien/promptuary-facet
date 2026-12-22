"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "@/icons";
import { ALL, fromDoc, inFacet } from "@/lib/facets";
import { longDate, monthName, monthWeeks, plural, shortDate, weekDate, WEEKDAYS } from "@/lib/format";
import { searchDocs } from "@/lib/search";
import { SHADES } from "@/lib/themes";
import { TOPICS, topicFacet, typeLabel } from "@/lib/taxonomy";
import type { EditionMeta } from "@/lib/schema";
import { useFacet } from "./FacetProvider";
import { FacetTabs } from "./FacetTabs";
import { StoryArt } from "./StoryArt";
import { StoryLink } from "./StoryPanel";
import { TopicLinks } from "./TopicLinks";
import { SearchField } from "./controls";
import { EmptyState } from "./ui";
import { useEditions, useSearchDocs } from "./useSearchDocs";

/** Months shown before “Show older months”. */
const MONTHS = 3;

export function ArchiveView({ totals }: { totals: { editions: number; stories: number; facets: Record<string, number> } }) {
  const { editions: newest, facet, facets } = useFacet();
  const every = useEditions(true);
  // The page is built with the newest editions; the rest arrive right after.
  const partial = every === newest && totals.editions > newest.length;
  const [months, setMonths] = useState(MONTHS);
  const [query, setQuery] = useState("");
  const [wanted, setWanted] = useState(false);
  const mine = facets.some((f) => f.id.startsWith("my-"));
  const docs = useSearchDocs(wanted || mine);
  // Built-in facets are counted when the site is built. Ones the reader made are counted here, from the search index.
  const own = useMemo(() => {
    const out: Record<string, Record<string, number>> = {};
    if (Array.isArray(docs)) for (const f of facets.filter((x) => x.id.startsWith("my-"))) { const by: Record<string, number> = (out[f.id] = {}); for (const d of docs) if (inFacet(fromDoc(d), f)) by[d.day] = (by[d.day] ?? 0) + 1; }
    return out;
  }, [docs, facets]);
  const countIn = (e: EditionMeta, id: string) => (id.startsWith("my-") ? own[id]?.[e.date] ?? 0 : e.facets[id] ?? 0);
  const counting = facet.id.startsWith("my-") && !own[facet.id];
  const editions = every.filter((e) => countIn(e, facet.id)).map((e) => ({ ...e, count: countIn(e, facet.id) }));
  const counts = Object.fromEntries(facets.map((f) => [f.id, f.id.startsWith("my-") && !own[f.id] ? undefined : partial ? totals.facets[f.id] ?? 0 : every.reduce((n, e) => n + countIn(e, f.id), 0)]));
  const q = query.trim();
  const hits = q && Array.isArray(docs) ? searchDocs(docs.filter((d) => inFacet(fromDoc(d), facet)), q) : [];
  const allMonths = [...new Set(editions.map((e) => e.date.slice(0, 7)))];
  const shown = allMonths.slice(0, months);
  const years = [...new Set(shown.map((m) => m.slice(0, 4)))];
  const whole = partial && facet.id === ALL.id;

  return (
    <div className="f-page">
      <header className="f-page-head"><h1>Archive</h1><p className="f-lede">{facet.id === ALL.id ? "Every edition so far" : `Every edition with something for ${facet.name}`}: {plural(whole ? totals.editions : editions.length, "edition")}, {plural(whole ? totals.stories : editions.reduce((n, e) => n + e.count, 0), "story", "stories")}. <Link className="f-link" href="/week/">See this week in ten stories</Link>.</p><TopicLinks /></header>
      <FacetTabs counts={counts} />
      <SearchField label="Search stories" placeholder="Search titles, authors and topics" value={query} onFocus={() => setWanted(true)} onChange={(v) => { setWanted(true); setQuery(v); }} />
      {q ? (
        <section aria-label="Search results">
          <p className="f-muted" role="status">{docs === null ? "Loading…" : docs === "failed" ? "Search couldn't load. Check your connection and reload the page." : plural(hits.length, "story", "stories")}</p>
          {hits.length > 0 && (
            <ul className="f-list">
              {hits.map((d) => (
                <li key={d.id}><div><h2><StoryLink day={d.day} id={d.id}>{d.title}</StoryLink></h2><span className="f-muted">{typeLabel(d.type)}, {shortDate(d.day)}</span><p className="why">{d.why}</p></div></li>
              ))}
            </ul>
          )}
          {Array.isArray(docs) && !hits.length && <EmptyState icon={Search} title={`Nothing matches “${q}”`}>{facet.id === ALL.id ? "Try fewer words, or part of a title." : `This searched ${facet.name} only. Choose All above to search everything.`}</EmptyState>}
        </section>
      ) : !editions.length ? (
        <EmptyState icon={Search} title={counting ? (docs === "failed" ? "This view can't be counted offline" : "Counting stories…") : `No edition has a story for ${facet.name} yet`}>{counting ? "Views you made are matched on your device." : "It fills up as new editions come out."}</EmptyState>
      ) : years.map((y) => (
        <section key={y} className="f-year" aria-labelledby={`y${y}`}>
          <h2 id={`y${y}`}>{y}</h2>
          {shown.filter((m) => m.startsWith(y)).map((m) => <Month key={m} list={editions[0].number} month={m} editions={editions.filter((e) => e.date.startsWith(m))} />)}
        </section>
      ))}
      {!q && allMonths.length > months && <button type="button" className="f-btn f-btn-secondary" onClick={() => setMonths(months + 6)}>Show older months</button>}
    </div>
  );
}

/** The colour of the topic an edition covers most tints its cover. */
const mainTopic = (topics: string[]) => topicFacet(TOPICS.map((t) => ({ id: t.id, n: topics.filter((x) => x === t.id).length })).sort((a, b) => b.n - a.n)[0].id);

function Month({ month, editions, list }: { /** The newest edition's number, so shades take turns from there. */ list: number; month: string; editions: EditionMeta[] }) {
  const byDay = new Map(editions.map((e) => [e.date, e]));
  return (
    <div className="f-month">
      <div>
        <h3 id={`m${month}`}>{monthName(month)}</h3>
        <table className="f-cal" aria-labelledby={`m${month}`}>
          <thead><tr>{WEEKDAYS.map((d) => <th key={d} scope="col"><abbr aria-label={d}>{d[0]}</abbr></th>)}</tr></thead>
          <tbody>
            {monthWeeks(month).map((week, w) => (
              <tr key={w}>{week.map((d, i) => {
                const e = d ? byDay.get(d) : undefined;
                return <td key={i}>{e ? <Link href={`/${e.date}/`} aria-label={`${longDate(e.date)}: ${e.title}`}>{Number(e.date.slice(8))}</Link> : d && Number(d.slice(8))}</td>;
              })}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="f-editions">
        {editions.map((e) => (
          <li key={e.date}>
            <Link href={`/${e.date}/`} className="f-cover">
              <span className="f-cover-page f-face" data-facet={mainTopic(e.topics)} data-shade={SHADES[(list - e.number) % SHADES.length]}>
                <span className="f-cover-head"><span>Newsletter</span><span>No. {e.number}</span></span>
                <b>{e.title}</b>
                <span className="f-cover-art"><StoryArt art={e.art} /></span>
                <span className="f-cover-lead">{e.lead}</span>
              </span>
              <span className="f-cover-foot"><span>{weekDate(e.date)}</span> <span>{plural(e.count, "story", "stories")}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
