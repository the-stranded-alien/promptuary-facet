"use client";

import Link from "next/link";
import { Fragment, useId, useRef, useState } from "react";
import { Bookmark, ChevronDown, ChevronRight, TypeIcon } from "@/icons";
import { artFor } from "@/lib/art";
import { byline, domainOf } from "@/lib/format";
import type { Story } from "@/lib/schema";
import type { Shade } from "@/lib/themes";
import { topicFacet, topicLabel, typeLabel } from "@/lib/taxonomy";
import { useFacet } from "./FacetProvider";
import { stamp } from "./motion";
import { StoryArt } from "./StoryArt";
import { useDrag } from "./useDrag";
import { StoryMenu } from "./StoryMenu";
import { StoryLink } from "./StoryPanel";

/** lead: the top story, a whole face of colour. need: a smaller face. brief: text beside a small face. line: one line. */
export type StoryLook = "lead" | "need" | "brief" | "line";

export function StoryCard({ story, day, look, note, preview, active, under, shade = "solid" }: { /** The shade of the topic's colour. */ shade?: Shade;  /** Sits below a heading of its own, such as “Need to know”. */ under?: boolean;  story: Story; day: string; look: StoryLook; /** Extra detail, such as the score a list is sorted by. */ note?: string; preview?: boolean; active?: boolean }) {
  const { library, libraryState, toggleSaved, markRead } = useFacet();
  const [open, setOpen] = useState(false);
  const summaryId = useId();
  const ref = { id: story.id, day, title: story.title, url: story.url };
  const saved = Boolean(library.saved[story.id]);
  const read = Boolean(library.read[story.id]);
  const busy = libraryState !== "ready";

  const line = look === "line";
  // The two biggest looks are a face themselves; the others have a small one.
  const plane = look === "lead" || look === "need";
  const face = { "data-facet": topicFacet(story.topic), "data-shade": shade };
  const details = story.summary ? "Summary" : "Details";
  const Title = under ? "h3" : "h2";
  const topic = <><i className="f-dot" data-facet={topicFacet(story.topic)} aria-hidden="true" />{topicLabel(story.topic)}</>;
  const opened = () => { if (!preview && !busy) markRead(story.id); };

  const card = useRef<HTMLElement>(null);
  useDrag(card, { axis: "x", off: preview || busy, can: (d) => d < 0, onDrag: () => toggleSaved(ref) });

  // The summary stays in the page when it is closed, because print shows it.
  return (
    <article ref={card} id={preview ? undefined : story.id} className={plane ? "f-story f-face" : "f-story"} {...(plane ? face : {})} data-look={look} data-read={(read && !preview) || undefined} data-active={active || undefined} data-story={preview ? undefined : story.id} tabIndex={preview ? undefined : -1}>
      {!preview && <span className="f-swipe" aria-hidden="true"><Bookmark size={20} variant={saved ? undefined : "filled"} />{saved ? "Remove" : "Save"}</span>}
      {line ? <span className="f-story-mark f-face" {...face} aria-hidden="true"><TypeIcon type={story.type} size={18} /></span> : <div className={plane ? "f-story-art" : "f-story-art f-face"} {...(plane ? {} : face)}><StoryArt art={artFor(story)} /></div>}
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
      <p className="f-story-why" data-closed={line || undefined}>{story.whyRead}</p>
      {story.also && story.also.length > 0 && <p className="f-story-also">Also covered by {story.also.map((a, i) => <Fragment key={a.url}>{i > 0 && (i === story.also!.length - 1 ? " and " : ", ")}<a href={a.url} target="_blank" rel="noopener noreferrer">{a.name}</a></Fragment>)}</p>}
      {!preview && (
        <div className="f-story-actions">
          <button type="button" className="f-act" data-on={saved || undefined} disabled={busy} onClick={(e) => { if (!saved) stamp(e.currentTarget); toggleSaved(ref); }}>
            <Bookmark size={16} variant={saved ? "filled" : undefined} /> <span className="t">{saved ? "Saved" : "Save"}</span><span className="sr-only">{saved ? `. Press to remove from reading list: ${story.title}` : ` to reading list: ${story.title}`}</span>
          </button>
          <StoryLink day={day} id={story.id} className="f-act">{line ? <><span className="sr-only">{details} of {story.title}</span><ChevronRight size={16} /></> : <>{details}<span className="sr-only"> of {story.title}</span></>}</StoryLink>
          <StoryMenu story={story} day={day} />
        </div>
      )}
      {preview && story.summary && (
        <button type="button" className="f-act" aria-expanded={open} aria-controls={summaryId} onClick={() => setOpen(!open)}>
          Summary<span className="sr-only"> of {story.title}</span> <ChevronDown size={14} />
        </button>
      )}
      {story.summary && <div id={summaryId} className="f-summary" data-closed={!open || undefined}>{story.summary.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>}
      </div>
    </article>
  );
}
