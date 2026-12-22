"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, Download, Printer } from "@/icons";
import { artFor, type ArtId } from "@/lib/art";
import { byline, domainOf, longDate, plural, shortDate, today } from "@/lib/format";
import { ALL, hasWord, storiesIn } from "@/lib/facets";
import { frontPage } from "@/lib/front";
import { bestFit, columnWidth, gap, MM, PAGE, PAPERS, paperFor, paginate, pieces, qr, STYLES, type PaperId, type StyleId } from "@/lib/print";
import type { PrintPrefs } from "@/lib/prefs";
import type { Edition, Story } from "@/lib/schema";
import { SITE_URL, topicFacet, topicLabel, typeLabel } from "@/lib/taxonomy";
import { cssVars, themeOf } from "@/lib/themes";
import { Loading, Segmented, Select, Switch } from "./controls";
import { useFacet } from "./FacetProvider";
import { StoryArt } from "./StoryArt";
import { EmptyState } from "./ui";
import { useSearchDocs } from "./useSearchDocs";

interface Item {
  key: string; id: string; day: string; title: string; url: string; by: string; topic?: string; type?: string;
  why?: string; gist?: string; summary?: string; art?: ArtId; note?: string; read?: boolean; /** The rest of a long note. */ more?: boolean;
  /** Its section. Those in the last one get their summary when there's room, and move up a section. */
  part: number;
}
interface Look { style: StyleId; pictures: boolean; codes: boolean }

const site = SITE_URL.replace("https://", "");
const never = () => () => undefined;
const usePaper = (chosen?: PaperId): PaperId => { const mine = useSyncExternalStore(never, () => paperFor(navigator.language), () => "a4" as const); return chosen ?? mine; };

/** Choose a style and the stories, and see every page before it's printed. */
export function PrintEdition({ edition }: { edition: Edition }) {
  const { prefs, setPrefs, facet, facets } = useFacet();
  const [picked, setPicked] = useState<string | null>(null);
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const from = facets.find((f) => f.id === picked) ?? facet;
  const style: StyleId = prefs.print.style ?? "magazine";
  const all = useMemo(() => storiesIn(edition.stories, from).filter((s) => !hasWord(`${s.title} ${s.whyRead}`, prefs.mute)), [edition, from, prefs.mute]);
  const stories = useMemo(() => all.filter((s) => !off.has(s.id)), [all, off]);
  const { lead, items } = useMemo(() => {
    if (!stories.length) return { lead: undefined, items: [] };
    const f = frontPage(stories);
    const item = (part: number) => (s: Story): Item => ({ ...s, key: s.id, day: edition.date, by: byline(s.authors), why: s.whyRead, art: part === 0 ? artFor(s) : undefined, part });
    return { lead: f.lead, items: style === "compact" ? stories.map(item(0)) : [...f.need.map(item(0)), ...f.worth.map(item(1)), ...f.brief.map(item(2))] };
  }, [stories, edition.date, style]);
  const titleBlock = <><b>{from.id === ALL.id ? "Newsletter" : from.name}</b><p><span>{longDate(edition.date)}</span><span>Edition {edition.number}, {plural(stories.length, "story", "stories")}</span></p></>;

  return (
    <Studio
      title="Print this edition" back={{ href: `/${edition.date}/`, label: edition.title }} running={longDate(edition.date)} foot={`${site}/${edition.date}`} style={style} items={items} titleBlock={titleBlock}
      cover={style === "magazine" && lead ? (pageOf, look) => <Cover lead={lead} edition={edition} titleBlock={titleBlock} items={items} pageOf={pageOf} look={look} /> : undefined}
      extra={process.env.NODE_ENV === "production" && <a className="f-btn f-btn-secondary" href={`/pdf/${edition.date}.pdf`} download={`promptuary-newsletter-${edition.date}.pdf`}><Download size={16} /> Download the ready PDF</a>}
      choices={<Setting label="Style">{(id) => <Segmented labelledBy={id} value={style} onChange={(v) => setPrefs({ print: { ...prefs.print, style: v as "magazine" } })} options={[{ id: "magazine", label: "Magazine" }, { id: "compact", label: "Compact" }]} />}</Setting>}
      pick={(
        <div className="f-picks" role="group" aria-label="Stories to print">
          <div className="f-row"><Select label="Stories" value={from.id} options={facets.map((f) => ({ id: f.id, label: f.id === ALL.id ? "Every story" : f.name }))} onChange={(v) => { setPicked(v); setOff(new Set()); }} />
            <button type="button" className="f-btn f-btn-ghost f-btn-sm" onClick={() => setOff(stories.length ? new Set(all.map((s) => s.id)) : new Set())}>{stories.length ? "Clear all" : "Choose all"}</button></div>
          <ul>{all.map((s) => <li key={s.id}><label><input type="checkbox" checked={!off.has(s.id)} onChange={() => { const next = new Set(off); if (!next.delete(s.id)) next.add(s.id); setOff(next); }} /><span>{s.title}</span></label></li>)}</ul>
        </div>
      )}
      empty={<EmptyState icon={Printer} art="search" title="No stories to print">Choose at least one on the left, or show every story.</EmptyState>}
    />
  );
}

/** The reading list on paper: a box to tick, the reader's own notes, and lines to write on. */
export function PrintList() {
  const { library, libraryState } = useFacet();
  const docs = useSearchDocs(true);
  const [show, setShow] = useState("unread");
  const items = useMemo(() => {
    const about = new Map(Array.isArray(docs) ? docs.map((d) => [`${d.day}/${d.id}`, d]) : []);
    const rows = [...new Set([...Object.keys(library.saved), ...Object.keys(library.notes)])].flatMap((id) => {
      const saved = library.saved[id], note = library.notes[id]?.body.trim() || undefined, ref = saved ?? library.notes[id];
      const inIt = show === "all" ? saved || note : show === "notes" ? note : saved?.status === show;
      return inIt ? [{ ref, note, read: Boolean(library.read[id]) || saved?.status === "read", at: Math.max(saved?.savedAt ?? 0, library.notes[id]?.updatedAt ?? 0) }] : [];
    }).sort((a, b) => b.at - a.at);
    return rows.flatMap(({ ref, note, read }): Item[] => {
      const d = about.get(`${ref.day}/${ref.id}`);
      const [first, ...rest] = note ? pieces(note) : [undefined];
      const base = { id: ref.id, day: ref.day, title: ref.title, url: ref.url, part: 0 };
      return [{ ...base, key: ref.id, by: d?.authors ? byline(d.authors.split(", ")) : "", topic: d?.topic, type: d?.type, why: d?.why, note: first, read }, ...rest.map((n, i) => ({ ...base, key: `${ref.id} ${i}`, by: "", note: n, more: true }))];
    });
  }, [library, docs, show]);
  const n = items.filter((i) => !i.more).length;
  const waiting = libraryState === "loading" || docs === null;
  return (
    <Studio
      title="Print your reading list" back={{ href: "/reading-list/", label: "Reading list" }} running="Reading list" foot={`${site}/reading-list`} style="list" items={waiting ? [] : items}
      titleBlock={<><b>Reading list</b><p><span>{waiting ? "" : longDate(today())}</span><span>{plural(n, "story", "stories")}</span></p></>}
      choices={<Setting label="Stories">{(id) => <Segmented labelledBy={id} value={show} onChange={setShow} options={[{ id: "unread", label: "Unread" }, { id: "notes", label: "Notes" }, { id: "all", label: "All" }]} />}</Setting>}
      empty={waiting ? <Loading>Opening your reading list…</Loading> : <EmptyState icon={Printer} art="shelf" title="Nothing here to print" action={<Link className="f-btn f-btn-primary" href="/">Open the latest edition</Link>}>Save a story or write a note, and it shows up here.</EmptyState>}
    />
  );
}

function Setting({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return <div className="f-print-set"><span id={id}>{label}</span>{children(id)}</div>;
}

const PARTS = ["Need to know", "Worth your time", "In brief"];
interface Plan { pages: string[][][]; scale: number; full: number; short: boolean; style: StyleId; paper: PaperId }

function Studio({ title, back, running, foot, style, items, titleBlock, cover, choices, pick, extra, empty }: {
  title: string; back: { href: string; label: string }; running: string; foot: string; style: StyleId; items: Item[]; titleBlock: ReactNode;
  cover?: (pageOf: (key: string) => number | undefined, look: Look) => ReactNode; choices: ReactNode; pick?: ReactNode; extra?: ReactNode; empty: ReactNode;
}) {
  const { prefs, setPrefs, theme, highContrast } = useFacet();
  const set = (p: Partial<PrintPrefs>) => setPrefs({ print: { ...prefs.print, ...p } });
  const paper = usePaper(prefs.print.paper);
  const bw = prefs.print.bw ?? theme.id === "ink";
  const pictures = prefs.print.pictures ?? true, codes = prefs.print.codes ?? true;
  const look = useMemo<Look>(() => ({ style, pictures, codes }), [style, pictures, codes]);
  const { w, h, css } = PAPERS[paper];
  const { cols } = STYLES[style];
  const ruler = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const covered = Boolean(cover);
  // Only a browser can measure, so the built page leaves the stories out.
  const browser = useSyncExternalStore(never, () => true, () => false);

  // Measures every story at each size, then lays the pages out.
  useLayoutEffect(() => {
    if (!browser) return;
    let live = true;
    const el = ruler.current!;
    void el.offsetHeight; // starts loading the fonts it needs
    void document.fonts.ready.then(() => {
      if (!live) return;
      const { cols: columns, scales, aim } = STYLES[style];
      const room = PAPERS[paper].h - PAGE.top - PAGE.foot - PAGE.bottom;
      const height = (page: number) => (room - (page === 0 && !covered ? PAGE.title : PAGE.head)) * MM - 1;
      const measured = new Map<number, { tall: number[]; low: number[]; head: number }>();
      const measure = (scale: number) => {
        const known = measured.get(scale);
        if (known) return known;
        const heights = () => [...el.children].map((c) => c.getBoundingClientRect().height);
        el.style.setProperty("--ps", String(scale));
        const tall = heights();
        el.dataset.brief = "";
        const m = { head: tall.pop()!, tall, low: heights() };
        delete el.dataset.brief;
        measured.set(scale, m);
        return m;
      };
      const lay = (scale: number, full: number) => {
        const m = measure(scale);
        const part = (i: number) => partOf(items, i, full);
        const blocks = items.map((_, i) => ({ h: (i < full ? m.tall[i] : m.low[i]) + (style === "magazine" && part(i) !== part(i - 1) ? m.head : 0), part: part(i) }));
        const pages = paginate(blocks, columns, height);
        return { pages, gap: gap(pages, blocks, height) };
      };
      const few = items.filter((i) => i.part < 2).length;
      delete el.dataset.short;
      let fit = bestFit(scales, aim, few, items.length, lay);
      const short = style === "compact" && fit.pages.length > aim;
      if (short) { el.dataset.short = ""; measured.clear(); fit = bestFit(scales, aim, few, items.length, lay); }
      setPlan({ pages: fit.pages.map((p) => p.map((c) => c.map((i) => items[i].key))), scale: fit.scale, full: fit.full, short, style, paper });
    });
    return () => { live = false; };
  }, [browser, items, style, paper, covered, look, prefs.font, highContrast]);

  // The preview shrinks to the space there is.
  const table = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.5);
  useEffect(() => {
    const el = table.current!;
    const o = new ResizeObserver(([e]) => { const wide = e.contentRect.width; setZoom(Math.min(1, (wide >= 720 ? (wide - 24) / 2 : wide) / (w * MM))); });
    o.observe(el);
    return () => o.disconnect();
  }, [w]);

  const byKey = new Map(items.map((item, i) => {
    const full = plan?.full ?? 0, part = partOf(items, i, full);
    return [item.key, { item, brief: i >= full, heading: style === "magazine" && part !== partOf(items, i - 1, full) ? (part === 1 && items[0].part === 1 ? "More stories" : PARTS[part]) : undefined }];
  }));
  const ready = plan !== null && plan.style === style && plan.paper === paper;
  const first = covered ? 1 : 0;
  const total = (plan?.pages.length ?? 0) + first;
  const pageOf = (key: string) => { const at = plan?.pages.findIndex((p) => p.some((c) => c.includes(key))) ?? -1; return at < 0 ? undefined : at + 1 + first; };
  const p = themeOf(bw ? "ink" : "light");
  const vars = { ...cssVars(highContrast ? p.high : p.normal), "--sheet-w": `${w}mm`, "--sheet-h": `${h}mm`, "--cols": cols, "--ps": plan?.scale ?? 1, "--z": zoom } as CSSProperties;
  const some = covered || items.length > 0;

  return (
    <div className="f-page f-print">
      <style>{`@page { size: ${css}; margin: 0; }`}</style>
      <div className="f-print-side">
        <Link className="f-link f-print-back" href={back.href}><ChevronLeft size={16} /> {back.label}</Link>
        <h1>{title}</h1>
        {choices}
        <Setting label="Paper">{(id) => <Segmented labelledBy={id} value={paper} onChange={(v) => set({ paper: v as PaperId })} options={[{ id: "a4", label: "A4" }, { id: "letter", label: "US Letter" }]} />}</Setting>
        <Setting label="Ink">{(id) => <Segmented labelledBy={id} value={bw ? "bw" : "colour"} onChange={(v) => set({ bw: v === "bw" })} options={[{ id: "colour", label: "Colour" }, { id: "bw", label: "Black and white" }]} />}</Setting>
        {style === "magazine" && <Setting label="Pictures">{(id) => <Switch checked={pictures} onChange={(v) => set({ pictures: v })} labelledBy={id} />}</Setting>}
        <Setting label="QR codes to the articles">{(id) => <Switch checked={codes} onChange={(v) => set({ codes: v })} labelledBy={id} />}</Setting>
        {pick}
        <div className="f-print-go">
          <p role="status">{some && ready ? `${plural(total, "page")}${style === "compact" && total === 2 ? ", one sheet printed on both sides" : ""}` : ""}</p>
          <button type="button" className="f-btn f-btn-primary f-btn-lg" disabled={!some || !ready} onClick={() => window.print()}><Printer size={18} /> Print or save as PDF</button>
          {extra}
        </div>
      </div>
      <div ref={table} className="f-sheets" data-style={style} data-bw={bw || undefined} data-short={plan?.short || undefined} data-print-ready={ready || undefined} style={vars}>
        <div ref={ruler} className="f-ruler" aria-hidden="true" inert style={{ width: `${columnWidth(paper, cols)}mm` }}>{browser && items.map((i) => <Piece key={i.key} item={i} look={look} />)}<h2 className="part">{PARTS[0]}</h2></div>
        {!some ? empty : !ready ? <Loading>Laying out the pages…</Loading> : (
          <>
            {cover && <section className="f-sheet f-cover-sheet" aria-label={`Page 1 of ${total}`}>{cover(pageOf, look)}<Foot left={foot} n={1} total={total} /></section>}
            {plan.pages.map((page, n) => (
              <section key={n} className="f-sheet" aria-label={`Page ${n + 1 + first} of ${total}`}>
                {n === 0 && !covered ? <header className="title">{titleBlock}</header> : <header className="head"><b>Newsletter</b><span>{running}</span></header>}
                <div className="cols" data-last={n === plan.pages.length - 1 || undefined}>{page.map((c, i) => <div key={i}>{c.map((k) => { const x = byKey.get(k); return x && <Piece key={k} {...x} look={look} />; })}</div>)}</div>
                <Foot left={foot} n={n + 1 + first} total={total} />
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

/** Section of a story when the first `full` ones have their summary. -1 before the first. */
const partOf = (items: Item[], i: number, full: number) => (i < 0 ? -1 : items[i].part === 2 && i < full ? 1 : items[i].part);

const Foot = ({ left, n, total }: { left: string; n: number; total: number }) => <footer className="foot"><span>{left}</span><span>{n === total ? "Chosen and summarised by AI" : ""}</span><span>{n}</span></footer>;
const Meta = ({ topic, type }: { topic?: string; type?: string }) => <p className="meta">{topic && <span><i className="f-dot" data-facet={topicFacet(topic)} aria-hidden="true" />{topicLabel(topic)}</span>}{type && <span>{typeLabel(type)}</span>}</p>;
const Paragraphs = ({ text }: { text: string }) => text.split(/\n{2,}/).map((x, i) => <p key={i}>{x}</p>);

/** Every dot is the same size on paper, so every code scans equally well. */
function Code({ item }: { item: { url: string; id: string; day: string } }) {
  const { size, path } = useMemo(() => qr(item.url, { day: item.day, id: item.id }), [item.url, item.day, item.id]);
  return <svg className="qr" viewBox={`0 0 ${size} ${size}`} style={{ width: `${(size * 0.36).toFixed(2)}mm` }} shapeRendering="crispEdges" aria-hidden="true"><path d={path} /></svg>;
}

function Piece({ item: s, look, heading, brief }: { item: Item; look: Look; heading?: string; brief?: boolean }) {
  const by = [domainOf(s.url), s.by].filter(Boolean);
  if (look.style === "list") return (
    <article className="piece" data-more={s.more || undefined}>
      <i className="box" data-on={s.read || undefined} aria-hidden="true" />
      <div>{s.more ? <p className="by">More on “{s.title}”</p> : <><Meta topic={s.topic} type={s.type} /><h3><a href={s.url}>{s.title}</a></h3><p className="by">{by.map((x) => <span key={x}>{x}</span>)}{s.day && <span>{shortDate(s.day)}</span>}</p>{s.why && <p className="why">{s.why}</p>}</>}</div>
      <div className="note" data-empty={!s.note || undefined}>{s.note}</div>
      <div>{look.codes && !s.more && <Code item={s} />}</div>
    </article>
  );
  return (
    <article className="piece">
      {heading && <h2 className="part">{heading}</h2>}
      {look.style === "magazine" && look.pictures && s.art && <div className="art"><StoryArt art={s.art} /></div>}
      <Meta topic={s.topic} type={s.type} />
      <h3><a href={s.url}>{s.title}</a></h3>
      <p className="by">{by.map((x) => <span key={x}>{x}</span>)}</p>
      {look.codes && <Code item={s} />}
      <p className="why">{s.why}</p>
      {look.style === "compact" ? <p className="gist">{s.gist ?? s.why}</p> : s.summary && !brief && <div className="sum"><Paragraphs text={s.summary} /></div>}
    </article>
  );
}

function Cover({ lead, edition, titleBlock, items, pageOf, look }: { lead: Story; edition: Edition; titleBlock: ReactNode; items: Item[]; pageOf: (key: string) => number | undefined; look: Look }) {
  // Six stories from across the pages, so the list is worth having.
  const pages = new Map<number, Item[]>();
  for (const i of items) { const n = pageOf(i.key); if (n) pages.set(n, [...(pages.get(n) ?? []), i]); }
  const each = Math.max(1, Math.ceil(6 / Math.max(1, pages.size)));
  const inside = [...pages].sort(([a], [b]) => a - b).flatMap(([n, list]) => list.slice(0, each).map((i) => ({ ...i, n }))).slice(0, 6);
  return (
    <>
      <header className="title">{titleBlock}</header>
      {look.pictures && <div className="art" data-facet={topicFacet(lead.topic)}><StoryArt art={artFor(lead)} /></div>}
      <article className="lead">
        <Meta topic={lead.topic} type={lead.type} />
        <h2><a href={lead.url}>{lead.title}</a></h2>
        <p className="by"><span>{domainOf(lead.url)}</span>{lead.authors.length > 0 && <span>{byline(lead.authors)}</span>}</p>
        <div className="open">{look.codes && <Code item={{ ...lead, day: edition.date }} />}<p className="why">{lead.whyRead}</p></div>
        {lead.summary && <div className="sum"><Paragraphs text={lead.summary} /></div>}
      </article>
      <div className="inside">
        <div><h3>{edition.title}</h3>{edition.intro && <p>{edition.intro}</p>}</div>
        {inside.length > 0 && <ol>{inside.map((i) => <li key={i.key}><span>{i.title}</span><b>{i.n}</b></li>)}</ol>}
      </div>
    </>
  );
}
