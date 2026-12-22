"use client";

import { useId, useState } from "react";
import { Bookmark, Check, CheckCircle, ChevronDown, ChevronUp, ExternalLink, Link as LinkIcon, Notes } from "@/icons";
import { artFor } from "@/lib/art";
import { byline, domainOf } from "@/lib/format";
import type { Story } from "@/lib/schema";
import { SITE_URL, topicFacet, topicLabel, typeLabel } from "@/lib/taxonomy";
import { useFacet } from "./FacetProvider";
import { StoryArt } from "./StoryArt";

/** lead: the top story, big. wire: text beside it. feature: picture above. brief: text only. */
export type StoryLook = "lead" | "wire" | "feature" | "brief";

export function StoryCard({ story, day, look, note, preview, active }: { story: Story; day: string; look: StoryLook; /** Extra detail, such as the score a list is sorted by. */ note?: string; preview?: boolean; active?: boolean }) {
  const { library, libraryState, toggleSaved, markRead, toast, ui } = useFacet();
  const [open, setOpen] = useState(false);
  const summaryId = useId();
  const ref = { id: story.id, day, title: story.title, url: story.url };
  const saved = Boolean(library.saved[story.id]);
  const read = Boolean(library.read[story.id]);
  const noted = Boolean(library.notes[story.id]?.body.trim());
  const busy = libraryState !== "ready";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${SITE_URL}/${day}/#${story.id}`);
      toast({ message: "Link copied." });
    } catch {
      toast({ tone: "error", message: "Your browser blocked copying. Open the story and copy its address instead." });
    }
  }
  const opened = () => { if (!preview && !busy) markRead(story.id); };

  return (
    <article id={preview ? undefined : story.id} className="f-story" data-look={look} data-read={(read && !preview) || undefined} data-active={active || undefined} data-story={preview ? undefined : story.id} tabIndex={preview ? undefined : -1}>
      {(look === "lead" || look === "feature") && <div className="f-story-art"><StoryArt art={artFor(story)} /></div>}
      <div className="f-story-body">
      <div className="f-story-meta">
        <span className="f-story-topic"><i className="f-dot" data-facet={topicFacet(story.topic)} aria-hidden="true" />{topicLabel(story.topic)}</span>
        <span>{typeLabel(story.type)}</span>
        {note && <span className="note">{note}</span>}
      </div>
      <h2 className="f-story-title">
        <a href={story.url} target="_blank" rel="noopener noreferrer" data-print-url onClick={opened} onAuxClick={(e) => { if (e.button === 1) opened(); }}>{story.title}</a>
      </h2>
      <p className="f-story-by"><span className="f-mono">{domainOf(story.url)}</span>{story.authors.length > 0 && <span>{byline(story.authors)}</span>}</p>
      <p className="f-story-why">{story.whyRead}</p>
      {story.summary && (
        <>
          <button type="button" className="f-more" aria-expanded={open} aria-controls={summaryId} onClick={() => setOpen(!open)}>
            {open ? "Hide summary" : "Show summary"}<span className="sr-only"> of {story.title}</span> {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <div id={summaryId} className="f-summary" data-closed={!open || undefined}>{story.summary.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>
        </>
      )}
      {!preview && (
        <div className="f-story-actions">
          <Action label={saved ? "Remove from reading list" : "Save to reading list"} title={story.title} pressed={saved} disabled={busy} onClick={() => toggleSaved(ref)}><Bookmark size={16} /></Action>
          <Action label={noted ? "Edit note" : "Add note"} title={story.title} pressed={noted} disabled={busy} onClick={() => ui.setNote(ref)}><Notes size={16} /></Action>
          <Action label={read ? "Mark as unread" : "Mark as read"} title={story.title} pressed={read} disabled={busy} onClick={() => markRead(story.id, !read)}>{read ? <CheckCircle size={16} /> : <Check size={16} />}</Action>
          <Action label="Copy link" title={story.title} onClick={copyLink}><LinkIcon size={16} /></Action>
          {story.discussionUrl && <a className="f-more end" href={story.discussionUrl} target="_blank" rel="noopener noreferrer">Discussion <ExternalLink size={12} /></a>}
        </div>
      )}
      </div>
    </article>
  );
}

/** The label changes with the state, so screen readers get the words and the colour shows it to everyone else. */
function Action({ label, title, pressed, disabled, onClick, children }: { label: string; title: string; pressed?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className="pr-icon-btn" data-on={pressed || undefined} aria-label={`${label}: ${title}`} data-tooltip={label} data-tooltip-side="top" data-tooltip-align="start" disabled={disabled} onClick={onClick}>{children}</button>
  );
}
