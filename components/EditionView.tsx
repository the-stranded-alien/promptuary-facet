"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Printer, Search, Sliders } from "@/icons";
import { longDate, plural, weekDate } from "@/lib/format";
import { ALL, describeFacet, fromDoc, hasWord, inFacet, storiesIn } from "@/lib/facets";
import { viewStore } from "@/lib/prefs";
import { rank, SORTS, type SortKey } from "@/lib/rank";
import type { Edition, Story } from "@/lib/schema";
import { SOURCES, TOPICS, TYPES, topicFacet } from "@/lib/taxonomy";
import { EditionSummary } from "./EditionSummary";
import { useFacet } from "./FacetProvider";
import { FacetTabs } from "./FacetTabs";
import { Stage } from "./Stage";
import { StoryGrid } from "./StoryGrid";
import { StoryPanel } from "./StoryPanel";
import { DateButton } from "./controls";
import { arrive, takeTurn, turnPage } from "./motion";
import { useDrag } from "./useDrag";
import { Dialog, EmptyState, isTyping, PHONE, useMedia } from "./ui";
import { useEditions, useSearchDocs } from "./useSearchDocs";

/** An edition next to this one. */
export interface Near { date: string; title: string }

export function EditionView({ edition, older, newer }: { edition: Edition; older?: Near; newer?: Near }) {
  const { library, libraryState, toggleSaved, markRead, ui, prefs, facet, facets, setFacet, toast } = useFacet();
  const router = useRouter();
  const [source, setSource] = useState("all");
  const [type, setType] = useState("all");
  const [topic, setTopic] = useState("all");
  /** null keeps the facet's own order. */
  const [chosen, setSort] = useState<SortKey | null>(null);
  const [showMuted, setShowMuted] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [filtering, setFiltering] = useState(false);
  const panelId = useId();
  const phone = useMedia(PHONE);

  const [calendar, setCalendar] = useState(false);
  const editions = useEditions(calendar);
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => { const from = takeTurn(); if (from) arrive(page.current?.querySelector(".f-stories"), from); }, []);
  const turn = (to: Near | undefined, from: 1 | -1) => { if (!to) return; turnPage(from); router.push(`/${to.date}/`); };

  // The facet comes first, then the reader's muted words, then the filters.
  const { all, muted, counts } = useMemo(() => {
    const quiet = (s: Story) => !hasWord(`${s.title} ${s.whyRead}`, prefs.mute);
    const inIt = storiesIn(edition.stories, facet);
    const heard = inIt.filter(quiet);
    return { all: showMuted ? inIt : heard, muted: inIt.length - heard.length, counts: Object.fromEntries(facets.map((f) => [f.id, storiesIn(edition.stories, f).filter(quiet).length])) };
  }, [edition, facet, facets, prefs.mute, showMuted]);
  const sort = chosen ?? facet.sort;
  const count = (key: "source" | "type" | "topic", id: string) => all.filter((s) => s[key] === id).length;
  const sources = SOURCES.filter((x) => count("source", x.id));
  const types = TYPES.filter((x) => count("type", x.id));
  const topics = TOPICS.filter((x) => count("topic", x.id)).sort((a, b) => count("topic", b.id) - count("topic", a.id));
  const filtered = source !== "all" || type !== "all" || topic !== "all";

  const stories = useMemo(
    () => (chosen ? rank(all, chosen) : all).filter((s) => (source === "all" || s.source === source) && (type === "all" || s.type === type) && (topic === "all" || s.topic === topic)),
    [all, chosen, source, type, topic],
  );
  const read = all.filter((s) => library.read[s.id]).length;
  const changed = filtered || chosen !== null;
  const clear = () => { setSource("all"); setType("all"); setTopic("all"); setSort(null); };
  const pick = (id: string) => { clear(); setActive(null); setFacet(id); };

  // A link to one story always shows it, also when it isn't in the reader's facet.
  const linked = useRef<string | null>(null);
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id || linked.current === id || facet.id !== viewStore.wanted() || !edition.stories.some((s) => s.id === id)) return;
    linked.current = id;
    if (all.some((s) => s.id === id)) { if (facet.id !== ALL.id) document.getElementById(id)?.scrollIntoView(); return; }
    toast({ message: storiesIn(edition.stories, facet).some((s) => s.id === id) ? "Showing a story with a word you muted." : `Showing every story, because this one isn't in ${facet.name}.` });
    requestAnimationFrame(() => {
      setShowMuted(true);
      setFacet(ALL.id);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    });
  }, [edition, facet, all, setFacet, toast]);

  // The address says which facet this is, so it can be shared or bookmarked.
  useEffect(() => { viewStore.follow(); }, [edition.date]);
  useEffect(() => {
    if (facet.id !== viewStore.wanted()) return;
    const u = new URL(location.href);
    if (facet.id === ALL.id && prefs.facet === ALL.id) u.searchParams.delete("facet"); else u.searchParams.set("facet", facet.id);
    if (u.href !== location.href) history.replaceState(history.state, "", u);
  }, [facet.id, prefs.facet, edition.date]);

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
      const nth = /^[1-9]$/.test(e.key) ? facets[Number(e.key) - 1] : undefined;
      if (nth) { pick(nth.id); return; }
      switch (e.key) {
        case "j": go(i + 1); break;
        case "k": go(i < 0 ? 0 : i - 1); break;
        case "f": setFiltering((o) => !o); break;
        case "[": turn(older, -1); break;
        case "]": turn(newer, 1); break;
        case "o": if (current) { window.open(current.url, "_blank", "noopener,noreferrer"); if (libraryState === "ready") markRead(current.id); } break;
        case "b": if (current && libraryState === "ready") toggleSaved({ ...current, day: edition.date }); break;
        case "n": if (current && libraryState === "ready") { e.preventDefault(); ui.setNote({ ...current, day: edition.date }); } break;
        case "r": if (current && libraryState === "ready") markRead(current.id, !library.read[current.id]); break;
      }
    }
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [active, stories, older, newer, router, libraryState, library.read, markRead, toggleSaved, ui, edition.date, facets]); // eslint-disable-line react-hooks/exhaustive-deps -- pick only sets state

  const choices = (
    <>
      <Choices label="Topic" all="All topics" value={topic} onChange={setTopic} options={topics.map((t) => ({ ...t, n: count("topic", t.id), dot: true }))} />
      <Choices label="Source" all="All sources" value={source} onChange={setSource} options={sources.map((s) => ({ ...s, n: count("source", s.id) }))} />
      <Choices label="Type" all="All types" value={type} onChange={setType} options={types.map((t) => ({ ...t, n: count("type", t.id) }))} />
      <Choices label="Sort by" value={sort} onChange={(v) => setSort(v === facet.sort ? null : (v as SortKey))} options={SORTS} />
    </>
  );
  const bar = useRef<HTMLDivElement>(null);
  // Like turning a page: pulling to the left brings the newer day.
  useDrag(bar, { axis: "x", can: (d) => Boolean(d < 0 ? newer : older), onDrag: (d) => (d < 0 ? turn(newer, 1) : turn(older, -1)) });
  const items = useMemo(() => stories.map((story) => ({ day: edition.date, story })), [stories, edition.date]);
  const front = !changed && stories.length > 0;
  const words = facet.id.startsWith("my-") ? describeFacet(facet) : facet.about;
  const about = <>{edition.intro && <p className="f-lede">{edition.intro}</p>}<EditionSummary key={facet.id} stories={all} /></>;
  const date = (
    <div ref={bar} className="f-bar">
      <p className="f-bar-date">
        <DateButton title="Go to another day" className="f-day" onOpen={() => setCalendar(true)} value={edition.date} about={(d) => editions.find((e) => e.date === d)?.title} onPick={(d) => turn({ date: d, title: "" }, d > edition.date ? 1 : -1)}>
          <time dateTime={edition.date}><span className="f-hide-sm">{longDate(edition.date)}</span><span className="f-only-sm">{weekDate(edition.date)}</span></time><span className="sr-only">. Go to another day</span> <ChevronDown size={14} />
        </DateButton>
        <span>Edition {edition.number}</span>
      </p>
      <div className="f-bar-end">
        <PagerLink to={older?.date} from={-1} label="Older edition"><ChevronLeft size={18} /></PagerLink>
        <PagerLink to={newer?.date} from={1} label="Newer edition"><ChevronRight size={18} /></PagerLink>
        <Link className="pr-icon-btn f-hide-sm" href={`/print/${edition.date}/`} aria-label="Print or save as PDF" data-tooltip="Print or save as PDF" data-tooltip-align="end"><Printer size={18} /></Link>
      </div>
    </div>
  );
  return (
    <div ref={page} className="f-page f-edition">
      <StoryPanel items={items}>
      <Stage bar={date} title={edition.title} about={about} stories={edition.stories} inFacet={stories} short={stories.length > 4 ? stories.slice(0, 3) : []} shortTitle="The day in 30 seconds" day={() => edition.date} />

      <div className="f-readbar">
        <FacetTabs counts={counts} />
        <button type="button" className="f-btn f-btn-ghost f-btn-sm" aria-expanded={filtering} aria-controls={phone ? undefined : panelId} aria-haspopup={phone ? "dialog" : undefined} data-on={changed || undefined} onClick={() => setFiltering(!filtering)}><Sliders size={16} /> <span className="t">Filter</span></button>
      </div>
      {phone ? (
        <Dialog open={filtering} onClose={() => setFiltering(false)} title="Filter and sort">
          <div className="f-dialog-body f-filters">{choices}</div>
          <div className="f-dialog-foot"><button type="button" className="f-btn f-btn-primary f-btn-lg" onClick={() => setFiltering(false)}>{stories.length ? `Show ${plural(stories.length, "story", "stories")}` : "No stories match"}</button></div>
        </Dialog>
      ) : <section id={panelId} className="f-filters" aria-label="Filter and sort" hidden={!filtering}>{choices}</section>}
      <div className="f-read-head">
        <h2>{facet.name}</h2>
        {words && <p>{words}</p>}
        <p className="n" aria-live="polite">{filtered ? `Showing ${stories.length} of ${plural(all.length, "story", "stories")}` : changed ? `Sorted by ${SORTS.find((s) => s.id === sort)!.label.toLowerCase()}` : read ? `${read} of ${all.length} read` : plural(all.length, "story", "stories")}{changed && stories.length > 0 && <> <button type="button" className="f-link f-linkbtn" onClick={clear}>Clear</button></>}</p>
      </div>

      {stories.length ? (
        <StoryGrid stories={stories} day={edition.date} front={front} sort={chosen ?? undefined} active={active} />
      ) : all.length ? (
        <EmptyState icon={Search} art="search" title="No stories match these filters" action={<button type="button" className="f-btn f-btn-primary" onClick={clear}>Clear filters</button>}>
          {facet.id === ALL.id ? "This edition" : facet.name} has {plural(all.length, "story", "stories")} in all.
        </EmptyState>
      ) : <NothingHere edition={edition} />}
      </StoryPanel>
      {muted > 0 && (
        <p className="f-muted-note">{showMuted ? "Showing stories with words you muted." : `${plural(muted, "story", "stories")} hidden by your muted words.`} <button type="button" className="f-link f-linkbtn" onClick={() => setShowMuted(!showMuted)}>{showMuted ? "Hide them" : "Show"}</button></p>
      )}

      <p className="f-only-sm f-print-link"><Link className="f-link" href={`/print/${edition.date}/`}>Print this edition or save it as a PDF</Link></p>
      <Link className="f-week-link f-face" data-facet="violet" href="/week/"><span><b>The week in ten stories</b><span>What mattered most since Monday</span></span><ChevronRight size={18} /></Link>
      {(older || newer) && (
        <nav className="f-pager" aria-label="More editions">
          {older && <Link href={`/${older.date}/`} onClick={() => turnPage(-1)}><span>Older edition</span><b>{older.title}</b></Link>}
          {newer && <Link href={`/${newer.date}/`} onClick={() => turnPage(1)} className="next"><span>Newer edition</span><b>{newer.title}</b></Link>}
        </nav>
      )}
    </div>
  );
}

/** The facet has no stories in this edition, so offer the last one that did. */
function NothingHere({ edition }: { edition: Edition }) {
  const { facet, setFacet } = useFacet();
  const editions = useEditions(true);
  const mine = facet.id.startsWith("my-");
  const docs = useSearchDocs(mine);
  const days = new Set(mine && Array.isArray(docs) ? docs.filter((d) => inFacet(fromDoc(d), facet)).map((d) => d.day) : []);
  const has = editions.filter((e) => (mine ? days.has(e.date) : e.facets[facet.id]));
  const last = has.find((e) => e.date < edition.date) ?? has.at(-1);
  return (
    <EmptyState icon={Search} art="search" title={`Nothing for ${facet.name} in this edition`} action={(
      <div className="f-row">
        {last && <Link className="f-btn f-btn-primary" href={`/${last.date}/`}>Open {weekDate(last.date)}</Link>}
        <button type="button" className={`f-btn ${last ? "f-btn-secondary" : "f-btn-primary"}`} onClick={() => setFacet(ALL.id)}>Show all {plural(edition.stories.length, "story", "stories")}</button>
      </div>
    )}>
      {last ? `The ${last.date < edition.date ? "last" : "next"} edition that had something is “${last.title}”.` : "No edition has had a story for it yet."}
    </EmptyState>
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
function PagerLink({ to, from, label, children }: { to?: string; from: 1 | -1; label: string; children: React.ReactNode }) {
  if (!to) return <button type="button" className="pr-icon-btn" aria-label={label} disabled>{children}</button>;
  return <Link className="pr-icon-btn" href={`/${to}/`} onClick={() => turnPage(from)} aria-label={label} data-tooltip={label} data-tooltip-align="end">{children}</Link>;
}
