"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Lock, Trash } from "@/icons";
import { snapshot, type StoryRef } from "@/lib/library";
import { libraryStore, useFacet } from "./FacetProvider";
import { Dialog } from "./ui";

export function NoteDialog() {
  const { ui } = useFacet();
  const area = useRef<HTMLTextAreaElement>(null);
  return (
    <Dialog open={ui.note !== null} onClose={() => ui.setNote(null)} title="Your note" className="f-note-dialog" initialFocus={area}>
      {ui.note && <NoteEditor key={ui.note.id} story={ui.note} area={area} />}
    </Dialog>
  );
}

function NoteEditor({ story, area }: { story: StoryRef; area: React.RefObject<HTMLTextAreaElement | null> }) {
  const { ui, library, removeNote } = useFacet();
  const note = library.notes[story.id];
  const [text, setText] = useState(note?.body ?? "");
  const [failed, setFailed] = useState(false);
  const textId = useId();
  const latest = useRef(text);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The text from before this visit goes into the history once, on the first change.
  const snapped = useRef(false);

  const flush = useRef(() => {});
  useEffect(() => {
    flush.current = () => {
      clearTimeout(timer.current);
      const body = latest.current;
      const now = libraryStore.get().library.notes[story.id];
      if (body === (now?.body ?? "")) return;
      let base = now ?? { id: story.id, day: story.day, title: story.title, url: story.url, body: "", updatedAt: 0, history: [] };
      if (!snapped.current) { base = snapshot(base, Date.now()); snapped.current = true; }
      // An emptied note is kept while it still has history to go back to.
      const job = body.trim() || base.history.length ? libraryStore.put("notes", { ...base, body, updatedAt: Date.now() }) : libraryStore.remove("notes", story.id);
      void job.then((ok) => setFailed(!ok));
    };
  });
  useEffect(() => {
    const save = () => flush.current();
    addEventListener("pagehide", save);
    return () => { removeEventListener("pagehide", save); save(); };
  }, []);

  function change(next: string) {
    setText(next);
    latest.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flush.current(), 400);
  }
  function restore(body: string) {
    flush.current();
    snapped.current = false; // keep what's being replaced
    change(body);
    flush.current();
    area.current?.focus();
  }

  const status = failed ? "Not saved. Copy your note before closing." : text === (note?.body ?? "") ? (note ? "Saved on this device" : "Private to this device") : "Saving…";
  return (
    <>
      <div className="f-dialog-body f-stack">
        <div className="f-field">
          <label htmlFor={textId}>{story.title}</label>
          <textarea ref={area} id={textId} className="f-textarea" rows={8} value={text} onChange={(e) => change(e.target.value)} placeholder="What do you want to remember? Markdown works in exports." />
        </div>
        {note && note.history.length > 0 && (
          <details className="f-history">
            <summary>Earlier versions ({note.history.length})</summary>
            <ul>
              {note.history.map((h, i) => (
                <li key={`${h.at}-${i}`}>
                  <div><time dateTime={new Date(h.at).toISOString()}>{new Date(h.at).toLocaleString()}</time><p>{h.body}</p></div>
                  <button type="button" className="f-btn f-btn-secondary f-btn-sm" onClick={() => restore(h.body)}>Restore</button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className="f-dialog-foot">
        <span className="f-foot-status" role="status"><Lock size={14} /> {status}</span>
        {note && (
          <button type="button" className="f-btn f-btn-danger" onClick={() => {
            flush.current();
            latest.current = "";
            removeNote(story.id);
            ui.setNote(null);
          }}><Trash size={14} /> Delete</button>
        )}
        <button type="button" className="f-btn f-btn-primary" onClick={() => ui.setNote(null)}>Done</button>
      </div>
    </>
  );
}
