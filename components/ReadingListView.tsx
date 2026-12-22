"use client";

import Link from "next/link";
import { useState } from "react";
import { Archive, Bookmark, CheckCircle, Download, Notes, Printer, Trash, Undo } from "@/icons";
import { domainOf, download, shortDate, today } from "@/lib/format";
import type { Note, Saved, StoryRef } from "@/lib/library";
import { useFacet } from "./FacetProvider";
import { Loading, SearchField } from "./controls";
import { EmptyState } from "./ui";

const TABS = [["unread", "Unread"], ["read", "Read"], ["archived", "Archived"], ["notes", "Notes"], ["all", "All"]] as const;
type Tab = (typeof TABS)[number][0];
interface Row { ref: StoryRef; saved?: Saved; note?: Note; at: number }

const EMPTY: Record<Tab, [string, string]> = {
  unread: ["Nothing waiting to be read", "Save a story from any edition and it shows up here."],
  read: ["Nothing read yet", "Saved stories move here when you open them."],
  archived: ["Nothing archived", "Archive a story to keep it without seeing it every day."],
  notes: ["No notes yet", "Add a private note to any story. It stays on this device."],
  all: ["Your reading list is empty", "Save a story or add a note from any edition."],
};

export function ReadingListView() {
  const { library, libraryState, setStatus, toggleSaved, removeNote, markRead, ui, toast } = useFacet();
  const [tab, setTab] = useState<Tab>("unread");
  const [query, setQuery] = useState("");

  const rows: Row[] = [...new Set([...Object.keys(library.saved), ...Object.keys(library.notes)])].map((k) => {
    const saved = library.saved[k];
    const n = library.notes[k];
    return { ref: saved ?? n, saved, note: n?.body.trim() ? n : undefined, at: Math.max(saved?.savedAt ?? 0, n?.updatedAt ?? 0) };
  }).filter((r) => r.saved || r.note).sort((a, b) => b.at - a.at);
  const inTab = (r: Row, t: Tab) => t === "all" || (t === "notes" ? Boolean(r.note) : r.saved?.status === t);
  const q = query.trim().toLowerCase();
  const shown = rows.filter((r) => inTab(r, tab) && (!q || `${r.ref.title} ${r.ref.url} ${r.note?.body ?? ""}`.toLowerCase().includes(q)));

  async function exportMd() {
    const { listMarkdown } = await import("@/lib/backup");
    download(`promptuary-newsletter-reading-list-${today()}.md`, listMarkdown(library, shown.flatMap((r) => r.saved ?? []), shown.flatMap((r) => r.note ?? [])), "text/markdown;charset=utf-8");
    toast({ message: `Exported ${shown.length} as Markdown.` });
  }

  return (
    <div className="f-page">
      <header className="f-page-head"><h1>Reading list</h1><p className="f-lede">Stories you saved and notes you wrote. They stay on this device; back them up from <button type="button" className="f-link f-linkbtn" onClick={() => ui.setSettings("storage")}>Settings → Storage</button>.</p></header>
      {libraryState === "failed" ? (
        <p className="f-warn" role="alert">Your browser is blocking storage, so nothing can be saved here. Private windows often do this. Try a normal window.</p>
      ) : (
        <>
          <div className="f-toolbar">
            <div className="f-chips" role="group" aria-label="Show">
              {TABS.map(([t, label]) => <button key={t} type="button" className="f-chip" aria-pressed={tab === t} onClick={() => setTab(t)}>{label} <span className="n">{rows.filter((r) => inTab(r, t)).length}</span></button>)}
            </div>
            {rows.length > 0 && <Link className="f-btn f-btn-secondary f-btn-sm" href="/reading-list/print/"><Printer size={14} /> Print</Link>}
            <button type="button" className="f-btn f-btn-secondary f-btn-sm" disabled={!shown.length} onClick={exportMd}><Download size={14} /> Export as Markdown</button>
          </div>
          {rows.length > 0 && <SearchField label="Search your list" value={query} onChange={setQuery} />}
          {libraryState === "loading" ? <Loading>Opening your reading list…</Loading> : shown.length ? (
            <ul className="f-list">
              {shown.map(({ ref, saved, note }) => (
                <li key={ref.id}>
                  <div>
                    <h2><a href={ref.url} target="_blank" rel="noopener noreferrer" onClick={() => markRead(ref.id)}>{ref.title}</a></h2>
                    <span className="f-muted"><span className="f-mono">{domainOf(ref.url)}</span>{ref.day && <>, <Link className="f-link" href={`/${ref.day}/#${ref.id}`}>{shortDate(ref.day)}</Link></>}</span>
                  </div>
                  <div className="actions">
                    {saved && saved.status !== "read" && <Btn label="Mark as read" title={ref.title} onClick={() => setStatus(ref.id, "read")}><CheckCircle size={16} /></Btn>}
                    {saved && saved.status !== "unread" && <Btn label="Move to unread" title={ref.title} onClick={() => setStatus(ref.id, "unread")}><Undo size={16} /></Btn>}
                    {saved && saved.status !== "archived" && <Btn label="Archive" title={ref.title} onClick={() => setStatus(ref.id, "archived")}><Archive size={16} /></Btn>}
                    <Btn label={note ? "Edit note" : "Add note"} title={ref.title} onClick={() => ui.setNote(ref)}><Notes size={16} /></Btn>
                    {saved ? <Btn danger label="Remove from reading list" title={ref.title} onClick={() => toggleSaved(ref)}><Trash size={16} /></Btn> : <Btn danger label="Delete note" title={ref.title} onClick={() => removeNote(ref.id)}><Trash size={16} /></Btn>}
                  </div>
                  {note && <p className="note">{note.body}</p>}
                </li>
              ))}
            </ul>
          ) : q ? <EmptyState icon={Bookmark} title={`Nothing here matches “${query.trim()}”`}>Try fewer words, or look in All.</EmptyState>
            : <EmptyState icon={Bookmark} art="shelf" title={EMPTY[tab][0]} action={<Link className="f-btn f-btn-primary" href="/">Open the latest edition</Link>}>{EMPTY[tab][1]}</EmptyState>}
        </>
      )}
    </div>
  );
}

function Btn({ label, title, danger, onClick, children }: { label: string; title: string; danger?: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className="pr-icon-btn" data-danger={danger || undefined} aria-label={`${label}: ${title}`} data-tooltip={label} data-tooltip-align="end" data-tooltip-side="top" onClick={onClick}>{children}</button>;
}
