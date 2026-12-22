"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Printer, Search } from "@/icons";
import { longDate, plural, shortDate } from "@/lib/format";
import { rank, SORTS, type SortKey } from "@/lib/rank";
import type { Edition } from "@/lib/schema";
import { SOURCES, TYPES } from "@/lib/taxonomy";
import { EditionSummary } from "./EditionSummary";
import { useFacet } from "./FacetProvider";
import { StoryGrid } from "./StoryGrid";
import { TopicStrip } from "./TopicStrip";
import { EmptyState, isTyping } from "./ui";

export function EditionView({ edition }: { edition: Edition }) {
  const { editions, library, libraryState, toggleSaved, markRead, ui } = useFacet();
  const router = useRouter();
  const [source, setSource] = useState("all");
  const [type, setType] = useState("all");
  const [topic, setTopic] = useState("all");
  const [sort, setSort] = useState<SortKey>("overall");
  const [active, setActive] = useState<string | null>(null);

  const at = editions.findIndex((e) => e.date === edition.date);
  const newer = editions[at - 1];
  const older = editions[at + 1];
  const count = (key: "source" | "type" | "topic", id: string) => edition.stories.filter((s) => s[key] === id).length;
  const sources = SOURCES.filter((x) => count("source", x.id));
  const types = TYPES.filter((x) => count("type", x.id));
  const filtered = source !== "all" || type !== "all" || topic !== "all";

  const stories = useMemo(
    () => rank(edition.stories, sort).filter((s) => (source === "all" || s.source === source) && (type === "all" || s.type === type) && (topic === "all" || s.topic === topic)),
    [edition, sort, source, type, topic],
  );
  const read = edition.stories.filter((s) => library.read[s.id]).length;
  const clear = () => { setSource("all"); setType("all"); setTopic("all"); };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target) || document.querySelector('[aria-modal="true"], [role="menu"]')) return;
      const focused = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-story]")?.dataset.story ?? active;
      const i = stories.findIndex((s) => s.id === focused);
      const current = stories[i];
      const go = (n: number) => {
        const s = stories[Math.max(0, Math.min(stories.length - 1, n))];
        if (!s) return;
        setActive(s.id);
        document.getElementById(s.id)?.focus();
      };
      switch (e.key) {
        case "j": go(i + 1); break;
        case "k": go(i < 0 ? 0 : i - 1); break;
        case "[": if (older) router.push(`/${older.date}/`); break;
        case "]": if (newer) router.push(`/${newer.date}/`); break;
        case "o": if (current) { window.open(current.url, "_blank", "noopener,noreferrer"); if (libraryState === "ready") markRead(current.id); } break;
        case "b": if (current && libraryState === "ready") toggleSaved({ ...current, day: edition.date }); break;
        case "n": if (current && libraryState === "ready") { e.preventDefault(); ui.setNote({ ...current, day: edition.date }); } break;
        case "r": if (current && libraryState === "ready") markRead(current.id, !library.read[current.id]); break;
      }
    }
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [active, stories, older, newer, router, libraryState, library.read, markRead, toggleSaved, ui, edition.date]);

  return (
    <div className="f-page f-edition">
      <header className="f-edition-head">
        <div className="f-masthead">
          <p className="f-wordmark" aria-hidden="true">Facet</p>
          <div className="f-masthead-side">
          <p className="f-edition-date"><b>Edition {edition.number}</b><time dateTime={edition.date}>{longDate(edition.date).split(", ").map((x, i) => <Fragment key={x}>{i > 0 && ", "}<span>{x}</span></Fragment>)}</time></p>
          <div className="f-edition-nav">
            <PagerLink to={older?.date} label="Older edition"><ChevronLeft size={18} /></PagerLink>
            <select className="f-select" aria-label="Go to edition" value={edition.date} onChange={(e) => router.push(`/${e.target.value}/`)}>
              {editions.map((e) => <option key={e.date} value={e.date}>{shortDate(e.date)}</option>)}
            </select>
            <PagerLink to={newer?.date} label="Newer edition"><ChevronRight size={18} /></PagerLink>
            <button type="button" className="pr-icon-btn" aria-label="Print or save as PDF" data-tooltip="Print or save as PDF" data-tooltip-align="end" onClick={() => window.print()}><Printer size={18} /></button>
          </div>
          </div>
        </div>
        <TopicStrip topics={edition.stories.map((s) => s.topic)} selected={topic} onSelect={(t) => setTopic(t === topic ? "all" : t)} />
        <div className="f-opening">
          <h1>{edition.title}</h1>
          <div>
            {edition.intro && <p className="f-lede">{edition.intro}</p>}
            <EditionSummary edition={edition} />
          </div>
        </div>
      </header>

      <section className="f-filters" aria-label="Filter stories">
        <div className="f-chips" role="group" aria-label="Source">
          <Chip on={source === "all"} n={edition.stories.length} onClick={() => setSource("all")}>All</Chip>
          {sources.map((s) => <Chip key={s.id} on={source === s.id} n={count("source", s.id)} onClick={() => setSource(s.id)}>{s.label}</Chip>)}
        </div>
        <div className="f-selects">
          <label><span>Type</span><select className="f-select" value={type} onChange={(e) => setType(e.target.value)}><option value="all">All types</option>{types.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
          <label><span>Sort by</span><select className="f-select" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>{SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        </div>
        <p className="f-progress-row" aria-live="polite">
          <span>{filtered ? `Showing ${stories.length} of ${plural(edition.stories.length, "story", "stories")}` : `${read} of ${edition.stories.length} read`}</span>
          {!filtered && <span className="f-progress" aria-hidden="true"><i style={{ width: `${(read / edition.stories.length) * 100}%` }} /></span>}
        </p>
      </section>

      {stories.length ? (
        <StoryGrid stories={stories} day={edition.date} front={!filtered && sort === "overall"} active={active} />
      ) : (
        <EmptyState icon={Search} art="search" title="No stories match these filters" action={<button type="button" className="f-btn f-btn-primary" onClick={clear}>Clear filters</button>}>
          This edition has {plural(edition.stories.length, "story", "stories")} in all.
        </EmptyState>
      )}

      {(older || newer) && (
        <nav className="f-pager" aria-label="More editions">
          {older && <Link href={`/${older.date}/`}><span>Older edition</span><b>{older.title}</b></Link>}
          {newer && <Link href={`/${newer.date}/`} className="next"><span>Newer edition</span><b>{newer.title}</b></Link>}
        </nav>
      )}
    </div>
  );
}

function Chip({ on, n, onClick, children }: { on: boolean; n: number; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className="f-chip" aria-pressed={on} onClick={onClick}>{children} <span className="n">{n}</span></button>;
}
function PagerLink({ to, label, children }: { to?: string; label: string; children: React.ReactNode }) {
  if (!to) return <button type="button" className="pr-icon-btn" aria-label={label} disabled>{children}</button>;
  return <Link className="pr-icon-btn" href={`/${to}/`} aria-label={label} data-tooltip={label} data-tooltip-align="end">{children}</Link>;
}
