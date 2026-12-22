"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Printer, Search, Sliders } from "@/icons";
import { longDate, plural, weekDate } from "@/lib/format";
import { rank, SORTS, type SortKey } from "@/lib/rank";
import type { Edition } from "@/lib/schema";
import { SOURCES, TOPICS, TYPES, topicFacet } from "@/lib/taxonomy";
import { EditionSummary } from "./EditionSummary";
import { useFacet } from "./FacetProvider";
import { StoryGrid } from "./StoryGrid";
import { DateButton } from "./controls";
import { Dialog, EmptyState, isTyping, PHONE, useMedia } from "./ui";

export function EditionView({ edition }: { edition: Edition }) {
  const { editions, library, libraryState, toggleSaved, markRead, ui } = useFacet();
  const router = useRouter();
  const [source, setSource] = useState("all");
  const [type, setType] = useState("all");
  const [topic, setTopic] = useState("all");
  const [sort, setSort] = useState<SortKey>("overall");
  const [active, setActive] = useState<string | null>(null);
  const [filtering, setFiltering] = useState(false);
  const panelId = useId();
  const phone = useMedia(PHONE);

  const at = editions.findIndex((e) => e.date === edition.date);
  const newer = editions[at - 1];
  const older = editions[at + 1];
  const count = (key: "source" | "type" | "topic", id: string) => edition.stories.filter((s) => s[key] === id).length;
  const sources = SOURCES.filter((x) => count("source", x.id));
  const types = TYPES.filter((x) => count("type", x.id));
  const topics = TOPICS.filter((x) => count("topic", x.id)).sort((a, b) => count("topic", b.id) - count("topic", a.id));
  const filtered = source !== "all" || type !== "all" || topic !== "all";

  const stories = useMemo(
    () => rank(edition.stories, sort).filter((s) => (source === "all" || s.source === source) && (type === "all" || s.type === type) && (topic === "all" || s.topic === topic)),
    [edition, sort, source, type, topic],
  );
  const read = edition.stories.filter((s) => library.read[s.id]).length;
  const changed = filtered || sort !== "overall";
  const clear = () => { setSource("all"); setType("all"); setTopic("all"); setSort("overall"); };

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
        case "f": setFiltering((o) => !o); break;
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

  const choices = (
    <>
      <Choices label="Topic" all="All topics" value={topic} onChange={setTopic} options={topics.map((t) => ({ ...t, n: count("topic", t.id), dot: true }))} />
      <Choices label="Source" all="All sources" value={source} onChange={setSource} options={sources.map((s) => ({ ...s, n: count("source", s.id) }))} />
      <Choices label="Type" all="All types" value={type} onChange={setType} options={types.map((t) => ({ ...t, n: count("type", t.id) }))} />
      <Choices label="Sort by" value={sort} onChange={(v) => setSort(v as SortKey)} options={SORTS} />
    </>
  );
  return (
    <div className="f-page f-edition">
      <header className="f-edition-head">
        <div className="f-bar">
          <p className="f-bar-date">
            <DateButton title="Go to another day" className="f-day" value={edition.date} about={(d) => editions.find((e) => e.date === d)?.title} onPick={(d) => router.push(`/${d}/`)}>
              <time dateTime={edition.date}><span className="f-hide-sm">{longDate(edition.date)}</span><span className="f-only-sm">{weekDate(edition.date)}</span></time><span className="sr-only">. Go to another day</span> <ChevronDown size={14} />
            </DateButton>
            <span>Edition {edition.number}</span>
            <span aria-live="polite">{read ? `${read} of ${edition.stories.length} read` : plural(edition.stories.length, "story", "stories")}</span>
          </p>
          <div className="f-bar-end">
            <PagerLink to={older?.date} label="Older edition"><ChevronLeft size={18} /></PagerLink>
            <PagerLink to={newer?.date} label="Newer edition"><ChevronRight size={18} /></PagerLink>
            <button type="button" className="pr-icon-btn f-hide-sm" aria-label="Print or save as PDF" data-tooltip="Print or save as PDF" data-tooltip-align="end" onClick={() => window.print()}><Printer size={18} /></button>
            <button type="button" className="f-btn f-btn-ghost f-btn-sm" aria-expanded={filtering} aria-controls={phone ? undefined : panelId} aria-haspopup={phone ? "dialog" : undefined} data-on={changed || undefined} onClick={() => setFiltering(!filtering)}><Sliders size={16} /> Filter</button>
          </div>
        </div>
        {phone ? (
          <Dialog open={filtering} onClose={() => setFiltering(false)} title="Filter and sort">
            <div className="f-dialog-body f-filters">{choices}</div>
            <div className="f-dialog-foot"><button type="button" className="f-btn f-btn-primary f-btn-lg" onClick={() => setFiltering(false)}>{stories.length ? `Show ${plural(stories.length, "story", "stories")}` : "No stories match"}</button></div>
          </Dialog>
        ) : <section id={panelId} className="f-filters" aria-label="Filter and sort" hidden={!filtering}>{choices}</section>}
        {changed && (
          <p className="f-showing" role="status">
            <span>{filtered ? `Showing ${stories.length} of ${plural(edition.stories.length, "story", "stories")}` : `Sorted by ${SORTS.find((s) => s.id === sort)!.label.toLowerCase()}`}</span>
            {stories.length > 0 && <button type="button" className="f-link f-linkbtn" onClick={clear}>Clear</button>}
          </p>
        )}
        <div className="f-opening">
          <h1>{edition.title}</h1>
          <div>
            {edition.intro && <p className="f-lede">{edition.intro}</p>}
            <EditionSummary edition={edition} />
          </div>
        </div>
      </header>

      {stories.length ? (
        <StoryGrid stories={stories} day={edition.date} front={!filtered && sort === "overall"} sort={sort} active={active} />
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

interface Choice { id: string; label: string; n?: number; dot?: boolean }
/** One row of the filter panel. `all` adds a first choice that switches the filter off. */
function Choices({ label, all, value, options, onChange }: { label: string; all?: string; value: string; options: Choice[]; onChange: (id: string) => void }) {
  const id = useId();
  return (
    <div className="f-choices" role="group" aria-labelledby={id}>
      <span className="l" id={id}>{label}</span>
      <div className="f-chips">
        {[...(all ? [{ id: "all", label: all } as Choice] : []), ...options].map((o) => (
          <button key={o.id} type="button" className="f-chip" aria-pressed={value === o.id} onClick={() => onChange(all && value === o.id ? "all" : o.id)}>
            {o.dot && <i className="f-dot" data-facet={topicFacet(o.id)} aria-hidden="true" />}{o.label}{o.n !== undefined && <> <span className="n">{o.n}</span></>}
          </button>
        ))}
      </div>
    </div>
  );
}
function PagerLink({ to, label, children }: { to?: string; label: string; children: React.ReactNode }) {
  if (!to) return <button type="button" className="pr-icon-btn" aria-label={label} disabled>{children}</button>;
  return <Link className="pr-icon-btn" href={`/${to}/`} aria-label={label} data-tooltip={label} data-tooltip-align="end">{children}</Link>;
}
