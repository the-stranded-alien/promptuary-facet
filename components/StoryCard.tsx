"use client";

import Link from "next/link";
import { Fragment, useId, useState } from "react";
import { Bookmark, CheckCircle, ChevronDown, Link as LinkIcon, Message, More, Notes, Share } from "@/icons";
import { artFor } from "@/lib/art";
import { byline, domainOf } from "@/lib/format";
import type { Story } from "@/lib/schema";
import { SITE_URL, topicFacet, topicLabel, typeLabel } from "@/lib/taxonomy";
import { useFacet } from "./FacetProvider";
import { StoryArt } from "./StoryArt";
import { Menu } from "./ui";

/** lead: the top story, big. need: a small picture and the reason. brief: text only. line: one line that opens. */
export type StoryLook = "lead" | "need" | "brief" | "line";

export function StoryCard({ story, day, look, note, preview, active, under }: { /** Sits below a heading of its own, such as “Need to know”. */ under?: boolean;  story: Story; day: string; look: StoryLook; /** Extra detail, such as the score a list is sorted by. */ note?: string; preview?: boolean; active?: boolean }) {
  const { library, libraryState, toggleSaved, markRead, toast, ui } = useFacet();
  const [open, setOpen] = useState(false);
  const summaryId = useId();
  const ref = { id: story.id, day, title: story.title, url: story.url };
  const saved = Boolean(library.saved[story.id]);
  const read = Boolean(library.read[story.id]);
  const noted = Boolean(library.notes[story.id]?.body.trim());
  const link = `${SITE_URL}/${day}/#${story.id}`;
  const busy = libraryState !== "ready";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      toast({ message: "Link copied." });
    } catch {
      toast({ tone: "error", message: "Your browser blocked copying. Open the story and copy its address instead." });
    }
  }
  const share = () => void navigator.share({ title: story.title, text: story.whyRead, url: link }).catch(() => undefined);
  const summaryButton = story.summary && (
    <button type="button" className="f-act" aria-expanded={open} aria-controls={summaryId} onClick={() => setOpen(!open)}>
      Summary<span className="sr-only"> of {story.title}</span> <ChevronDown size={14} />
    </button>
  );
  const line = look === "line";
  const Title = under ? "h3" : "h2";
  const topic = <><i className="f-dot" data-facet={topicFacet(story.topic)} aria-hidden="true" />{topicLabel(story.topic)}</>;
  const opened = () => { if (!preview && !busy) markRead(story.id); };

  return (
    <article id={preview ? undefined : story.id} className="f-story" data-look={look} data-read={(read && !preview) || undefined} data-active={active || undefined} data-story={preview ? undefined : story.id} tabIndex={preview ? undefined : -1}>
      {(look === "lead" || look === "need") && <div className="f-story-art"><StoryArt art={artFor(story)} /></div>}
      <div className="f-story-body">
      <div className="f-story-meta">
        {preview ? <span className="f-story-topic">{topic}</span> : <Link className="f-story-topic" href={`/topic/${story.topic}/`}>{topic}</Link>}
        <span>{typeLabel(story.type)}</span>
        {note && <span className="note">{note}</span>}
      </div>
      <Title className="f-story-title">
        <a href={story.url} target="_blank" rel="noopener noreferrer" data-print-url onClick={opened} onAuxClick={(e) => { if (e.button === 1) opened(); }}>{story.title}</a>
      </Title>
      <p className="f-story-by"><span className="f-mono">{domainOf(story.url)}</span>{story.authors.length > 0 && <span>{byline(story.authors)}</span>}</p>
      <p className="f-story-why" id={line ? summaryId : undefined} data-closed={(line && !open) || undefined}>{story.whyRead}</p>
      {story.also && story.also.length > 0 && <p className="f-story-also">Also covered by {story.also.map((a, i) => <Fragment key={a.url}>{i > 0 && (i === story.also!.length - 1 ? " and " : ", ")}<a href={a.url} target="_blank" rel="noopener noreferrer">{a.name}</a></Fragment>)}</p>}
      {!preview && (
        <div className="f-story-actions">
          <button type="button" className="f-act" data-on={saved || undefined} disabled={busy} onClick={() => toggleSaved(ref)}>
            <Bookmark size={16} variant={saved ? "filled" : undefined} /> <span className="t">{saved ? "Saved" : "Save"}</span><span className="sr-only">{saved ? `. Press to remove from reading list: ${story.title}` : ` to reading list: ${story.title}`}</span>
          </button>
          {line ? (
            <button type="button" className="f-act" aria-expanded={open} aria-controls={summaryId} onClick={() => setOpen(!open)}><span className="sr-only">Why read {story.title}</span><ChevronDown size={16} /></button>
          ) : summaryButton}
          <Menu label={`More for ${story.title}`} title="More" items={[
            { label: noted ? "Edit note" : "Add note", icon: Notes, disabled: busy, onSelect: () => ui.setNote(ref) },
            { label: read ? "Mark as unread" : "Mark as read", icon: CheckCircle, disabled: busy, onSelect: () => markRead(story.id, !read) },
            { divider: true },
            { label: "Copy link", icon: LinkIcon, onSelect: copyLink },
            ...(typeof navigator !== "undefined" && "share" in navigator ? [{ label: "Share…", icon: Share, onSelect: share }] : []),
            ...(story.discussionUrl ? [{ label: "Open the discussion", icon: Message, onSelect: () => window.open(story.discussionUrl, "_blank", "noopener,noreferrer") }] : []),
          ]}><More size={18} /></Menu>
        </div>
      )}
      {preview && summaryButton}
      {story.summary && <div id={line ? undefined : summaryId} className="f-summary" data-closed={!open || undefined}>{story.summary.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>}
      </div>
    </article>
  );
}
