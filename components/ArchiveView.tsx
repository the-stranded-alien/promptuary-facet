"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Search } from "@/icons";
import { longDate, monthName, plural, shortDate } from "@/lib/format";
import { searchDocs } from "@/lib/search";
import { topicFacet, typeLabel } from "@/lib/taxonomy";
import type { EditionMeta } from "@/lib/schema";
import { useFacet } from "./FacetProvider";
import { StoryArt } from "./StoryArt";
import { TopicBar } from "./TopicStrip";
import { EmptyState } from "./ui";
import { useSearchDocs } from "./useSearchDocs";

export function ArchiveView() {
  const { editions } = useFacet();
  const [query, setQuery] = useState("");
  const [wanted, setWanted] = useState(false);
  const docs = useSearchDocs(wanted);
  const id = useId();
  const q = query.trim();
  const hits = q && Array.isArray(docs) ? searchDocs(docs, q) : [];
  const months = [...new Set(editions.map((e) => e.date.slice(0, 7)))];
  const years = [...new Set(months.map((m) => m.slice(0, 4)))];

  return (
    <div className="f-page">
      <header className="f-page-head"><h1>Archive</h1><p className="f-lede">Every edition so far: {plural(editions.length, "edition")}, {plural(editions.reduce((n, e) => n + e.count, 0), "story", "stories")}.</p></header>
      <div className="f-field f-search" style={{ marginBottom: 32 }}>
        <label htmlFor={id}>Search stories</label>
        <input id={id} type="search" className="f-input" value={query} placeholder="A title, author or topic" onFocus={() => setWanted(true)} onChange={(e) => { setWanted(true); setQuery(e.target.value); }} />
      </div>
      {q ? (
        <section aria-label="Search results">
          <p className="f-muted" role="status">{docs === null ? "Loading…" : docs === "failed" ? "Search couldn't load. Check your connection and reload the page." : plural(hits.length, "story", "stories")}</p>
          {hits.length > 0 && (
            <ul className="f-list">
              {hits.map((d) => (
                <li key={d.id}><div><h2><Link href={`/${d.day}/#${d.id}`}>{d.title}</Link></h2><span className="f-muted">{typeLabel(d.type)} · {shortDate(d.day)}</span><p className="why">{d.why}</p></div></li>
              ))}
            </ul>
          )}
          {Array.isArray(docs) && !hits.length && <EmptyState icon={Search} title={`Nothing matches “${q}”`}>Try fewer words, or part of a title.</EmptyState>}
        </section>
      ) : years.map((y) => (
        <section key={y} className="f-year" aria-labelledby={`y${y}`}>
          <h2 id={`y${y}`}>{y}</h2>
          {months.filter((m) => m.startsWith(y)).map((m) => <Month key={m} month={m} editions={editions.filter((e) => e.date.startsWith(m))} />)}
        </section>
      ))}
    </div>
  );
}

const DAYS = [["M", "Monday"], ["T", "Tuesday"], ["W", "Wednesday"], ["T", "Thursday"], ["F", "Friday"], ["S", "Saturday"], ["S", "Sunday"]];

function Month({ month, editions }: { month: string; editions: EditionMeta[] }) {
  const [y, m] = month.split("-").map(Number);
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => (i >= lead && i < lead + days ? i - lead + 1 : null));
  const byDay = new Map(editions.map((e) => [Number(e.date.slice(8)), e]));
  return (
    <div className="f-month">
      <div>
        <h3 id={`m${month}`}>{monthName(month)}</h3>
        <table className="f-cal" aria-labelledby={`m${month}`}>
          <thead><tr>{DAYS.map(([s, l]) => <th key={l} scope="col"><abbr aria-label={l} style={{ textDecoration: "none" }}>{s}</abbr></th>)}</tr></thead>
          <tbody>
            {Array.from({ length: cells.length / 7 }, (_, w) => (
              <tr key={w}>{cells.slice(w * 7, w * 7 + 7).map((d, i) => {
                const e = d ? byDay.get(d) : undefined;
                return <td key={i}>{e ? <Link href={`/${e.date}/`} aria-label={`${longDate(e.date)}: ${e.title}`}>{d}</Link> : d}</td>;
              })}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="f-editions">
        {editions.map((e) => (
          <li key={e.date}>
            <Link href={`/${e.date}/`} className="f-cover">
              <span className="f-cover-art" data-facet={topicFacet(e.topics[0])}><StoryArt art={e.art} /></span>
              <TopicBar topics={e.topics} />
              <b>{e.title}</b>
              <span className="f-muted">Edition {e.number}, {shortDate(e.date)}, {plural(e.count, "story", "stories")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
