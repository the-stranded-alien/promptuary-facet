"use client";

import { useId, useState } from "react";
import { Plus, Trash, Write, X } from "@/icons";
import { cleanWords, describeFacet, FACETS, fromDoc, inFacet, KINDS, MAX_OWN, type Facet } from "@/lib/facets";
import { plural, slugify } from "@/lib/format";
import { SORTS } from "@/lib/rank";
import { SOURCES, TOPICS } from "@/lib/taxonomy";
import { useFacet } from "./FacetProvider";
import { Select, Switch } from "./controls";
import { useSearchDocs } from "./useSearchDocs";

const isMine = (f: Facet) => f.id.startsWith("my-");

/** Settings → Your facet: which one Facet opens in, muted words, and facets the reader makes. */
export function FacetSettings() {
  const { prefs, setPrefs, facets, setFacet, toast } = useFacet();
  const [editing, setEditing] = useState<Facet | null>(null);
  const listId = useId();

  if (editing) {
    return (
      <Editor facet={editing} onCancel={() => setEditing(null)} onSave={(f) => {
        const known = prefs.own.some((x) => x.id === f.id);
        setPrefs({ own: known ? prefs.own.map((x) => (x.id === f.id ? f : x)) : [...prefs.own, f] });
        setFacet(f.id);
        setEditing(null);
        toast({ message: known ? `${f.name} saved.` : `${f.name} added. You're reading it now.` });
      }} />
    );
  }
  function remove(f: Facet) {
    const { own, facet } = prefs;
    setPrefs({ own: own.filter((x) => x.id !== f.id), ...(facet === f.id ? { facet: "all" } : {}) });
    toast({ message: `${f.name} deleted.`, action: { label: "Undo", run: () => setPrefs({ own, facet }) } });
  }
  return (
    <>
      <h3>Your facet</h3>
      <p className="hint">Facets are ways to read the same newsletter. Choose the one Facet opens in on this device. You can switch at the top of any edition.</p>
      <fieldset className="f-fonts f-facet-list" aria-labelledby={listId}>
        <legend className="sr-only" id={listId}>Open Facet in</legend>
        {facets.map((f) => (
          <div key={f.id}>
            <label>
              <input type="radio" name="facet" value={f.id} checked={prefs.facet === f.id} onChange={() => { setPrefs({ facet: f.id }); setFacet(f.id); }} />
              <span><b>{f.name}</b><span className="d">{isMine(f) ? describeFacet(f) : f.about}</span></span>
            </label>
            {isMine(f) && (
              <span className="own">
                <button type="button" className="pr-icon-btn" aria-label={`Edit ${f.name}`} data-tooltip="Edit" data-tooltip-align="end" onClick={() => setEditing(f)}><Write size={16} /></button>
                <button type="button" className="pr-icon-btn" data-danger aria-label={`Delete ${f.name}`} data-tooltip="Delete" data-tooltip-align="end" onClick={() => remove(f)}><Trash size={16} /></button>
              </span>
            )}
          </div>
        ))}
      </fieldset>
      <p style={{ margin: "var(--space-3) 0 var(--space-6)" }}>
        <button type="button" className="f-btn f-btn-secondary" disabled={prefs.own.length >= MAX_OWN} onClick={() => setEditing({ id: "", name: "", about: "", sort: "importance" })}><Plus size={16} /> Make your own</button>
        {prefs.own.length >= MAX_OWN && <span className="f-muted"> You can have {MAX_OWN}. Delete one to make another.</span>}
      </p>
      <Words label="Muted words" help="Stories with these words are hidden in every facet. An edition tells you how many it hid." value={prefs.mute} onChange={(mute) => setPrefs({ mute })} />
    </>
  );
}

function Editor({ facet, onSave, onCancel }: { facet: Facet; onSave: (f: Facet) => void; onCancel: () => void }) {
  const { editions, facets } = useFacet();
  const [f, setF] = useState(facet);
  const set = (patch: Partial<Facet>) => setF({ ...f, ...patch });
  const docs = useSearchDocs(true);
  const plainId = useId();
  const nameId = useId();
  const name = f.name.trim();
  const taken = facets.some((x) => x.id !== f.id && x.name.toLowerCase() === name.toLowerCase());
  const tally = (list: { day: string }[], n: number) => { const days = new Set(editions.slice(0, n).map((e) => e.date)); return list.filter((d) => days.has(d.day)).length; };
  const hits = Array.isArray(docs) ? docs.filter((d) => inFacet(fromDoc(d), f)) : [];

  function save() {
    let id = f.id;
    if (!id) {
      const base = `my-${slugify(name).slice(0, 30) || "facet"}`;
      id = base;
      for (let n = 2; facets.some((x) => x.id === id); n++) id = `${base}-${n}`;
    }
    onSave({ ...f, id, name, about: "A facet you made." });
  }
  return (
    <form className="f-stack" onSubmit={(e) => { e.preventDefault(); if (name && !taken) save(); }}>
      <div>
        <h3>{facet.id ? `Edit ${facet.name}` : "Make your own facet"}</h3>
        <p className="hint" style={{ margin: 0 }}>Within a group, any one match is enough. Every group you use has to match.</p>
      </div>
      {!facet.id && (
        <div className="f-field">
          <span className="l">Start from</span>
          <div className="f-chips">{FACETS.filter((x) => x.id !== "all").map((x) => <button key={x.id} type="button" className="f-chip" onClick={() => setF({ ...x, id: "", name: f.name, about: "", topics: x.topics && [...x.topics], kinds: x.kinds && [...x.kinds] })}>{x.name}</button>)}</div>
        </div>
      )}
      <div className="f-field">
        <label htmlFor={nameId}>Name</label>
        <input id={nameId} className="f-input" value={f.name} maxLength={30} placeholder="Databases at work" autoComplete="off" aria-invalid={taken || undefined} aria-describedby={taken ? `${nameId}-h` : undefined} onChange={(e) => set({ name: e.target.value })} />
        {taken && <span className="help" id={`${nameId}-h`}>You already have a facet with this name.</span>}
      </div>
      <Many label="Topics" options={TOPICS} value={f.topics} onChange={(topics) => set({ topics })} />
      <Many label="Kinds of story" options={KINDS} value={f.kinds} onChange={(kinds) => set({ kinds })} />
      <Many label="Sources" options={SOURCES} value={f.sources} onChange={(sources) => set({ sources })} />
      <Words label="Always show stories with" help="Even when nothing above matches. A company, a language, a person." value={f.always ?? []} onChange={(always) => set({ always })} />
      <Words label="Never show stories with" help="This wins over everything else." value={f.never ?? []} onChange={(never) => set({ never })} />
      <div className="f-setting" style={{ padding: 0, border: 0 }}>
        <div><div className="t" id={plainId}>Plain English only</div><div className="d" id={`${plainId}-d`}>Only stories written for people who don&apos;t write code, in those words.</div></div>
        <Switch checked={Boolean(f.plain)} onChange={(plain) => set({ plain })} labelledBy={plainId} describedBy={`${plainId}-d`} />
      </div>
      <Select label="Show first" value={f.sort} options={SORTS.map((s) => ({ id: s.id, label: { importance: "The most important", newest: "The newest", interest: "The most interesting", depth: "The deepest", utility: "The most useful", novelty: "The most novel" }[s.id] }))} onChange={(sort) => set({ sort: sort as Facet["sort"] })} />
      <div className="f-facet-foot">
        <p role="status">{docs === null ? "Counting…" : docs === "failed" ? "Matches can't be counted while you're offline." : `Matches ${tally(hits, 1)} of ${plural(tally(docs, 1), "story", "stories")} in the latest edition, and ${tally(hits, 7)} of ${tally(docs, 7)} in the last ${plural(Math.min(7, editions.length), "edition")}.`}</p>
        <button type="button" className="f-btn f-btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="f-btn f-btn-primary" disabled={!name || taken}>{facet.id ? "Save facet" : "Add facet"}</button>
      </div>
    </form>
  );
}

function Many({ label, options, value = [], onChange }: { label: string; options: readonly { id: string; label: string }[]; value?: readonly string[]; onChange: (v: string[]) => void }) {
  const id = useId();
  return (
    <div className="f-field" role="group" aria-labelledby={id}>
      <span className="l" id={id}>{label} <span className="f-muted">{value.length ? `${value.length} chosen` : "Any"}</span></span>
      <div className="f-chips">
        {options.map((o) => { const on = value.includes(o.id); return <button key={o.id} type="button" className="f-chip" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o.id) : [...value, o.id])}>{o.label}</button>; })}
      </div>
    </div>
  );
}

/** A list of words. Enter or a comma adds one, and leaving the field adds what was typed. */
function Words({ label, help, value, onChange }: { label: string; help: string; value: readonly string[]; onChange: (v: string[]) => void }) {
  const id = useId();
  const [text, setText] = useState("");
  const add = (raw: string) => { const next = raw.split(",").filter((w) => !hasExactly(value, w)); setText(""); if (next.some((w) => w.trim())) onChange(cleanWords([...value, ...next])); };
  return (
    <div className="f-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="f-input" value={text} placeholder="Type a word and press Enter" autoComplete="off" aria-describedby={`${id}-h`}
        onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setText(e.target.value))}
        onBlur={() => add(text)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(text); } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1)); }} />
      {value.length > 0 && <div className="f-chips">{value.map((w) => <button key={w} type="button" className="f-chip f-word" aria-label={`Remove ${w}`} onClick={() => onChange(value.filter((x) => x !== w))}>{w} <X size={12} /></button>)}</div>}
      <span className="help" id={`${id}-h`}>{help}</span>
    </div>
  );
}
const hasExactly = (list: readonly string[], w: string) => list.some((x) => x.toLowerCase() === w.trim().toLowerCase());
