"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "@/icons";
import { longDate, monthName, monthWeeks, plural, shortDate, WEEKDAYS } from "@/lib/format";
import { searchDocs } from "@/lib/search";
import { typeLabel } from "@/lib/taxonomy";
import type { EditionMeta } from "@/lib/schema";
import { useFacet } from "./FacetProvider";
import { StoryArt } from "./StoryArt";
import { TopicBar } from "./TopicBar";
import { SearchField } from "./controls";
import { EmptyState } from "./ui";
import { useSearchDocs } from "./useSearchDocs";

export function ArchiveView() {
  const { editions } = useFacet();
  const [query, setQuery] = useState("");
  const [wanted, setWanted] = useState(false);
  const docs = useSearchDocs(wanted);
  const q = query.trim();
  const hits = q && Array.isArray(docs) ? searchDocs(docs, q) : [];
  const months = [...new Set(editions.map((e) => e.date.slice(0, 7)))];
  const years = [...new Set(months.map((m) => m.slice(0, 4)))];

  return (
    <div className="f-page">
      <header className="f-page-head"><h1>Archive</h1><p className="f-lede">Every edition so far: {plural(editions.length, "edition")}, {plural(editions.reduce((n, e) => n + e.count, 0), "story", "stories")}.</p></header>
      <SearchField label="Search stories" placeholder="Search titles, authors and topics" value={query} onFocus={() => setWanted(true)} onChange={(v) => { setWanted(true); setQuery(v); }} />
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

function Month({ month, editions }: { month: string; editions: EditionMeta[] }) {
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
              <span className="f-cover-art"><StoryArt art={e.art} /></span>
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
