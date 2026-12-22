"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Copy, Download, Lock, Mail, Plus, Sparkles, Trash, Upload, Write } from "@/icons";
import { blankDraft, blankStory, draftToEdition, editionToDraft, guessFromUrl, stamp } from "@/lib/draft";
import { editionEmailHtml, editionEmailText, UNSUBSCRIBE_TAG } from "@/lib/email";
import { download, plural, shortDate, slugify, today } from "@/lib/format";
import type { Draft, DraftStory } from "@/lib/library";
import { ARTS } from "@/lib/art";
import { overall, rank } from "@/lib/rank";
import { checkEdition, describeIssue, type EditionFile } from "@/lib/schema";
import { SITE_URL, SOURCES, TOPICS, TYPES } from "@/lib/taxonomy";
import { libraryStore, useFacet } from "./FacetProvider";
import { StoryGrid } from "./StoryGrid";
import { EmptyState } from "./ui";
import { useAi } from "./useAi";

export function ComposeView() {
  const { library, libraryState, toast } = useFacet();
  const [openId, setOpenId] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const drafts = Object.values(library.drafts).sort((a, b) => b.updatedAt - a.updatedAt);
  const draft = openId ? library.drafts[openId] : undefined;

  function open(d: Draft) { void libraryStore.put("drafts", d); setOpenId(d.id); scrollTo({ top: 0 }); }
  function remove(d: Draft) {
    void libraryStore.remove("drafts", d.id);
    setOpenId(null);
    toast({ message: `Draft “${d.title || "Untitled"}” was deleted.`, action: { label: "Undo", run: () => void libraryStore.put("drafts", d) } });
  }
  async function openFile(f: File) {
    let raw: unknown;
    try { raw = JSON.parse(await f.text()); } catch { toast({ tone: "error", message: "This file isn't valid JSON. Choose an edition file, such as 2026-12-22.json." }); return; }
    const { edition, issues } = checkEdition(raw);
    if (edition) open(editionToDraft(edition));
    else toast({ tone: "error", message: `This isn't a Facet edition. ${describeIssue(issues[0])}` });
  }

  if (draft) return <Editor key={draft.id} initial={draft} onClose={() => setOpenId(null)} onDelete={remove} />;
  const ready = libraryState === "ready";
  return (
    <div className="f-page">
      <header className="f-page-head"><h1>Compose</h1><p className="f-lede">Build an edition, then export it as a file for the site or as an email. Drafts save on this device as you type.</p></header>
      {libraryState === "failed" && <p className="f-warn" role="alert">Your browser is blocking storage, so drafts can&apos;t be saved here. Try a normal window.</p>}
      <div className="f-row" style={{ marginBottom: 24 }}>
        <button type="button" className="f-btn f-btn-primary" disabled={!ready} onClick={() => open(blankDraft(today()))}><Plus size={16} /> New edition</button>
        <button type="button" className="f-btn f-btn-secondary" disabled={!ready} onClick={() => file.current?.click()}><Upload size={16} /> Open edition file…</button>
        <input ref={file} type="file" accept=".json,application/json" hidden aria-label="Edition file" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void openFile(f); }} />
      </div>
      {drafts.length ? (
        <ul className="f-list">
          {drafts.map((d) => (
            <li key={d.id}>
              <div><h2>{d.title || "Untitled edition"}</h2><span className="f-muted">{d.date ? shortDate(d.date) : "No date"} · {plural(d.stories.length, "story", "stories")} · edited {new Date(d.updatedAt).toLocaleString()}</span></div>
              <div className="f-row">
                <button type="button" className="f-btn f-btn-secondary f-btn-sm" onClick={() => setOpenId(d.id)}>Continue<span className="sr-only"> with {d.title || "untitled edition"}</span></button>
                <button type="button" className="pr-icon-btn" data-danger aria-label={`Delete draft: ${d.title || "untitled edition"}`} data-tooltip="Delete draft" data-tooltip-align="end" onClick={() => remove(d)}><Trash size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
      ) : ready && <EmptyState icon={Write} art="pipeline" title="No drafts yet">Start a new edition, or open one you published to change it.</EmptyState>}
    </div>
  );
}

function Editor({ initial, onClose, onDelete }: { initial: Draft; onClose: () => void; onDelete: (d: Draft) => void }) {
  const { editions, toast, prefs } = useFacet();
  const [draft, setDraft] = useState(initial);
  const [view, setView] = useState<"edit" | "preview" | "email">("edit");
  const [saved, setSaved] = useState<"saved" | "saving" | "failed">("saved");
  const latest = useRef(initial);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = useRef(() => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    void libraryStore.put("drafts", latest.current).then((ok) => { if (!dirty.current) setSaved(ok ? "saved" : "failed"); });
  });
  useEffect(() => {
    const save = flush.current;
    addEventListener("pagehide", save);
    return () => { removeEventListener("pagehide", save); save(); };
  }, []);

  function edit(fn: (d: Draft) => Draft) {
    const next = stamp(fn(latest.current));
    latest.current = next;
    dirty.current = true;
    setDraft(next);
    setSaved("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flush.current(), 400);
  }
  const editStory = (key: string, patch: Partial<DraftStory>) => edit((d) => ({ ...d, stories: d.stories.map((s) => (s.key === key ? { ...s, ...patch } : s)) }));
  const move = (i: number, by: number) => edit((d) => { const stories = [...d.stories]; const [s] = stories.splice(i, 1); stories.splice(i + by, 0, s); return { ...d, stories }; });
  function removeStory(i: number) {
    const s = draft.stories[i];
    edit((d) => ({ ...d, stories: d.stories.filter((x) => x.key !== s.key) }));
    toast({ message: `“${s.title || "Untitled story"}” was removed.`, action: { label: "Undo", run: () => edit((d) => { const stories = [...d.stories]; stories.splice(i, 0, s); return { ...d, stories }; }) } });
  }
  const sortByScore = () => {
    const value = (s: DraftStory) => { const n = (x: string) => (x.trim() ? Number(x) : undefined); return overall({ interest: n(s.interest) ?? 0, depth: n(s.depth), novelty: n(s.novelty), utility: n(s.utility) }); };
    edit((d) => ({ ...d, stories: [...d.stories].sort((a, b) => value(b) - value(a)) }));
  };

  const { edition, issues: found } = checkEdition(draftToEdition(draft));
  // The id comes from the title, so a missing title is one problem, not two.
  const issues = found.filter((x) => !(x.path[2] === "id" && !draft.stories[Number(x.path[1])]?.title.trim()));
  const published = editions.find((e) => e.date === draft.date);
  const number = published?.number ?? (editions[0] && draft.date > editions[0].date ? editions[0].number + 1 : undefined);

  function exportJson(e: EditionFile) {
    download(`${e.date}.json`, `${JSON.stringify(e, null, 2)}\n`, "application/json");
    toast({ message: `${e.date}.json downloaded. Put it in content/editions/ and rebuild the site.` });
  }
  async function copyEmail(e: EditionFile) {
    try { await navigator.clipboard.writeText(editionEmailHtml(e, { number })); toast({ message: "Email HTML copied." }); }
    catch { toast({ tone: "error", message: "Your browser blocked copying. Download the email instead." }); }
  }

  return (
    <div className="f-page">
      <header className="f-page-head">
        <div className="f-toolbar">
          <button type="button" className="f-btn f-btn-ghost" onClick={() => { flush.current(); onClose(); }}>‹ All drafts</button>
          <div className="f-chips" role="group" aria-label="View">
            {([["edit", "Edit"], ["preview", "Preview"], ["email", "Email"]] as const).map(([v, l]) => <button key={v} type="button" className="f-chip" aria-pressed={view === v} onClick={() => setView(v)}>{l}</button>)}
          </div>
        </div>
        <h1 className="f-h1-sm">{draft.title || "Untitled edition"}</h1>
      </header>
      <div className="f-compose">
        <div className="f-stack">
          {view === "edit" && (
            <>
              <section className="f-panel f-stack" aria-label="Edition">
                <div className="f-grid-2">
                  <Text label="Title" value={draft.title} onChange={(title) => edit((d) => ({ ...d, title }))} />
                  <Text label="Date" type="date" value={draft.date} onChange={(date) => edit((d) => ({ ...d, date }))} help={published ? "An edition is already published on this date. Exporting replaces it." : undefined} />
                </div>
                <Text label="Opening note (optional)" area value={draft.intro} onChange={(intro) => edit((d) => ({ ...d, intro }))} />
              </section>
              {draft.stories.map((s, i) => (
                <StoryFields key={s.key} story={s} index={i} last={i === draft.stories.length - 1} onChange={(p) => editStory(s.key, p)} onMove={(by) => move(i, by)} onRemove={() => removeStory(i)} />
              ))}
              <div className="f-row">
                <button type="button" className="f-btn f-btn-secondary" onClick={() => edit((d) => ({ ...d, stories: [...d.stories, blankStory()] }))}><Plus size={16} /> Add story</button>
                {draft.stories.length > 1 && <button type="button" className="f-btn f-btn-ghost" onClick={sortByScore}>Sort by score</button>}
              </div>
            </>
          )}
          {view === "preview" && (edition ? <>{edition.intro && <p className="f-lede" style={{ margin: 0 }}>{edition.intro}</p>}<StoryGrid stories={rank(edition.stories)} day={edition.date} front preview /></> : <NotYet />)}
          {/* The email is shown in a sandbox: no scripts, and links open in a new tab. */}
          {view === "email" && (edition ? <iframe className="f-frame" title="Email preview" sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={editionEmailHtml(edition, { number }).replace(`${SITE_URL}/email-logo.png`, "/email-logo.png").replace("<head>", '<head><base target="_blank">')} /> : <NotYet />)}
        </div>
        <aside className="f-compose-side" aria-label="Export">
          <section className="f-panel f-stack">
            <h2>{edition ? "Ready to export" : `${plural(issues.length, "thing")} left to fix`}</h2>
            {edition ? <p className="f-muted" style={{ margin: 0 }}>{plural(edition.stories.length, "story", "stories")}, all complete.</p> : <ul className="f-issues">{issues.map((x, i) => <li key={i}>{describeIssue(x)}</li>)}</ul>}
            <button type="button" className="f-btn f-btn-primary" disabled={!edition} onClick={() => edition && exportJson(edition)}><Download size={16} /> Export JSON for the site</button>
            <button type="button" className="f-btn f-btn-secondary" disabled={!edition} onClick={() => edition && copyEmail(edition)}><Copy size={16} /> Copy email HTML</button>
            <button type="button" className="f-btn f-btn-secondary" disabled={!edition} onClick={() => { if (edition) { download(`facet-${edition.date}.html`, editionEmailHtml(edition, { number }), "text/html;charset=utf-8"); toast({ message: "Email HTML downloaded." }); } }}><Mail size={16} /> Download email HTML</button>
            <button type="button" className="f-btn f-btn-secondary" disabled={!edition} onClick={() => { if (edition) { download(`facet-${edition.date}.txt`, editionEmailText(edition, { number })); toast({ message: "Plain-text email downloaded." }); } }}><Mail size={16} /> Download plain text</button>
            <p className="f-muted" style={{ margin: 0 }}>Before you send, replace <code>{UNSUBSCRIBE_TAG}</code> with your email service&apos;s unsubscribe tag.</p>
          </section>
          <p className="f-private" role="status" style={{ margin: 0 }}><Lock size={14} /> <span>{saved === "saving" ? "Saving…" : saved === "failed" ? "Not saved. Export your work before closing." : "Draft saved on this device"}</span></p>
          {prefs.ai && <p className="f-muted" style={{ margin: 0 }}>In browsers with built-in AI, each story also has a button that drafts its text on your device.</p>}
          <button type="button" className="f-btn f-btn-danger" onClick={() => { clearTimeout(timer.current); dirty.current = false; onDelete(latest.current); }}><Trash size={14} /> Delete draft</button>
        </aside>
      </div>
    </div>
  );
}

const NotYet = () => <EmptyState icon={Write} title="Nothing to preview yet">Fix the items listed under Export, then come back.</EmptyState>;

function StoryFields({ story: s, index, last, onChange, onMove, onRemove }: { story: DraftStory; index: number; last: boolean; onChange: (p: Partial<DraftStory>) => void; onMove: (by: number) => void; onRemove: () => void }) {
  const name = s.title || "Untitled story";
  function changeUrl(url: string) {
    const g = guessFromUrl(url);
    // Fill in what the link says, but never replace a title that's already there.
    onChange({ url, ...(url !== s.url ? { ...(g.source ? { source: g.source } : {}), ...(g.type ? { type: g.type } : {}), ...(g.title && !s.title.trim() ? { title: g.title } : {}) } : {}) });
  }
  return (
    <section className="f-panel" aria-label={`Story ${index + 1}`}>
      <div className="f-story-edit-head">
        <h2 className="f-h2">{index + 1}. {name}</h2>
        <button type="button" className="pr-icon-btn" aria-label={`Move up: ${name}`} data-tooltip="Move up" data-tooltip-align="end" disabled={index === 0} onClick={() => onMove(-1)}><ChevronUp size={16} /></button>
        <button type="button" className="pr-icon-btn" aria-label={`Move down: ${name}`} data-tooltip="Move down" data-tooltip-align="end" disabled={last} onClick={() => onMove(1)}><ChevronDown size={16} /></button>
        <button type="button" className="pr-icon-btn" data-danger aria-label={`Remove story: ${name}`} data-tooltip="Remove story" data-tooltip-align="end" onClick={onRemove}><Trash size={16} /></button>
      </div>
      <div className="f-stack">
        <Text label="Link" type="url" value={s.url} onChange={changeUrl} placeholder="https://" />
        <Text label="Title" value={s.title} onChange={(title) => onChange({ title })} />
        <Text label="Authors, separated by commas" value={s.authors} onChange={(authors) => onChange({ authors })} />
        <div className="f-grid-3">
          <Pick label="Source" value={s.source} list={SOURCES} onChange={(source) => onChange({ source })} />
          <Pick label="Type" value={s.type} list={TYPES} onChange={(type) => onChange({ type })} />
          <Pick label="Topic" value={s.topic} list={TOPICS} onChange={(topic) => onChange({ topic })} />
        </div>
        <Pick label="Picture" value={s.art ?? ""} list={[{ id: "", label: "Automatic, from the type" }, ...ARTS]} onChange={(art) => onChange({ art })} />
        <Text label="Why read this" area value={s.whyRead} onChange={(whyRead) => onChange({ whyRead })} />
        <Text label="Summary (optional)" area value={s.summary} onChange={(summary) => onChange({ summary })} />
        <AiDraft onDraft={onChange} current={s} />
        <div className="f-grid-4">
          <Text label="Interest" type="number" value={s.interest} onChange={(interest) => onChange({ interest })} help="1 to 10" />
          <Text label="Depth" type="number" value={s.depth} onChange={(depth) => onChange({ depth })} help="Optional" />
          <Text label="Novelty" type="number" value={s.novelty} onChange={(novelty) => onChange({ novelty })} help="Optional" />
          <Text label="Usefulness" type="number" value={s.utility} onChange={(utility) => onChange({ utility })} help="Optional" />
        </div>
        <div className="f-grid-2">
          <Text label="Discussion link (optional)" type="url" value={s.discussionUrl} onChange={(discussionUrl) => onChange({ discussionUrl })} />
          <Text label="Story id" value={s.id} onChange={(id) => onChange({ id })} placeholder={slugify(s.title)} help="Leave empty to use the title. Don't change it once published: saved stories and notes use it." />
        </div>
      </div>
    </section>
  );
}

function AiDraft({ onDraft, current }: { onDraft: (p: Partial<DraftStory>) => void; current: DraftStory }) {
  const { toast } = useFacet();
  const ai = useAi();
  const [text, setText] = useState("");
  if (!ai.ready) return null;
  const working = ai.status.kind === "working";
  async function go() {
    const summary = await ai.run(text, { type: "tldr", length: "long" });
    if (!summary) return;
    const whyRead = await ai.run(text, { type: "teaser", length: "short" });
    if (!whyRead) return;
    const before = { whyRead: current.whyRead, summary: current.summary };
    onDraft({ whyRead, summary });
    toast({ message: "Drafted. Check it against the article and put it in your own words.", action: { label: "Undo", run: () => onDraft(before) } });
  }
  return (
    <details className="f-ai-draft" data-facet="violet">
      <summary><span className="f-row" style={{ display: "inline-flex" }}><Sparkles size={14} /> Draft with on-device AI</span></summary>
      <div className="f-stack" style={{ marginTop: 12 }}>
        <Text label="Paste the article's text" area value={text} onChange={setText} help="Used only for the draft. It isn't saved or uploaded." />
        <div className="f-row">
          <button type="button" className="f-btn f-btn-secondary f-btn-sm" disabled={!working && text.trim().length < 200} onClick={working ? ai.stop : go}><Sparkles size={14} /> {working ? "Stop" : "Draft why and summary"}</button>
          <span className="f-muted" role="status">{ai.status.kind === "working" ? (ai.status.percent !== null ? `Downloading the model, ${ai.status.percent}%` : "Drafting on your device…") : ai.status.kind === "error" ? ai.status.message : ""}</span>
        </div>
      </div>
    </details>
  );
}

function Text({ label, value, onChange, type = "text", area, help, placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; area?: boolean; help?: string; placeholder?: string }) {
  const id = useId();
  const shared = { id, value, placeholder, "aria-describedby": help ? `${id}-h` : undefined };
  return (
    <div className="f-field">
      <label htmlFor={id}>{label}</label>
      {area ? <textarea {...shared} className="f-textarea" rows={3} onChange={(e) => onChange(e.target.value)} />
        : <input {...shared} className="f-input" type={type} {...(type === "number" ? { min: 1, max: 10, step: 0.5 } : {})} onChange={(e) => onChange(e.target.value)} />}
      {help && <span className="help" id={`${id}-h`}>{help}</span>}
    </div>
  );
}
function Pick({ label, value, list, onChange }: { label: string; value: string; list: readonly { id: string; label: string }[]; onChange: (v: string) => void }) {
  const id = useId();
  return <div className="f-field"><label htmlFor={id}>{label}</label><select id={id} className="f-select" value={value} onChange={(e) => onChange(e.target.value)}>{list.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></div>;
}
