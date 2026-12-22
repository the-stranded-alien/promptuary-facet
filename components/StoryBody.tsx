"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Bookmark, ExternalLink } from "@/icons";
import { artFor } from "@/lib/art";
import { byline, domainOf, shortDate } from "@/lib/format";
import type { Story } from "@/lib/schema";
import type { SearchDoc } from "@/lib/search";
import { topicFacet, topicLabel, typeLabel } from "@/lib/taxonomy";
import { storyPath } from "@/lib/share";
import { useFacet } from "./FacetProvider";
import { stamp } from "./motion";
import { StoryArt } from "./StoryArt";
import { ReadingButton } from "./ReadingOptions";
import { StoryMenu } from "./StoryMenu";
import { isTyping } from "./ui";
import { useDrag } from "./useDrag";
import { Unbroken } from "./Unbroken";

const Paragraphs = ({ text }: { text: string }) => text.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>);

/** Everything Facet has to say about one story. The story's own page and the side panel both show it. */
export function StoryBody({ story, day, related, panel, aside, onLeave, onPrevious, onNext }: {
  story: Story; day: string; related: SearchDoc[]; panel?: boolean; /** Sits beside the text on a wide page. */ aside?: ReactNode;
  /** Called when a link leads to another page of Facet. */
  onLeave?: (e: MouseEvent<HTMLAnchorElement>, href: string) => void;
  onPrevious?: () => void;
  onNext?: () => void;
}) {
  const { editions, library, libraryState, toggleSaved, markRead, ui } = useFacet();
  const Title = panel ? "h3" : "h1";
  const Sub = panel ? "h4" : "h2";
  const ref = { id: story.id, day, title: story.title, url: story.url };
  const busy = libraryState !== "ready";
  const site = domainOf(story.url);
  const go = (href: string) => ({ href, onClick: onLeave ? (e: MouseEvent<HTMLAnchorElement>) => onLeave(e, href) : undefined });
  // In the Plain English facet the story already is its plain version.
  const plain = story.plain && story.plain.title !== story.title ? story.plain : undefined;
  const opened = () => { if (!busy) markRead(story.id); };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      // Only when nothing else is open on top of the story.
      if (document.querySelectorAll('[aria-modal="true"]').length > (panel ? 1 : 0) || document.querySelector(".f-popover")) return;
      const act = {
        j: onNext, ArrowRight: onNext, k: onPrevious, ArrowLeft: onPrevious,
        o: () => { window.open(story.url, "_blank", "noopener,noreferrer"); opened(); },
        ...(busy ? {} : { b: () => toggleSaved(ref), n: () => { e.preventDefault(); ui.setNote(ref); }, r: () => markRead(story.id, !library.read[story.id]) }),
      }[e.key];
      act?.();
    }
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  const body = useRef<HTMLDivElement>(null);
  useDrag(body, { axis: "x", can: (d) => Boolean(d < 0 ? onNext : onPrevious), onDrag: (d) => (d < 0 ? onNext : onPrevious)?.() });

  return (
    <div ref={body} className="f-read">
      <div className="f-read-hero f-face" data-facet={topicFacet(story.topic)}>
      <div className="f-read-art"><StoryArt art={artFor(story)} /></div>
      <div className="f-read-head">
      <p className="f-story-meta">
        <Link className="f-story-topic" {...go(`/topic/${story.topic}/`)}><i className="f-dot" data-facet={topicFacet(story.topic)} aria-hidden="true" />{topicLabel(story.topic)}</Link>
        <span>{typeLabel(story.type)}</span>
        {story.published && <span>Published {shortDate(story.published.slice(0, 10))}</span>}
      </p>
      <Title className="f-read-title"><Unbroken>{story.title}</Unbroken></Title>
      {story.gist && <p className="f-read-gist">{story.gist}</p>}
      <p className="f-story-by"><span className="f-mono">{site}</span>{story.authors.length > 0 && <span>{byline(story.authors)}</span>}</p>
      <div className="f-read-actions">
        <ReadButton story={story} />
        <SaveButton story={story} day={day} />
        <span className="end"><ReadingButton /><StoryMenu story={story} day={day} /></span>
      </div>
      </div>
      </div>

      <div className="f-read-cols">
      <div className="f-read-text">
      <section><Sub>Why read it</Sub><p>{story.whyRead}</p></section>
      {story.summary && <section><Sub>In short</Sub><Paragraphs text={story.summary} /></section>}
      {plain && <section className="plain"><Sub>In plain English</Sub><p><b>{plain.title}</b></p><p>{plain.whyRead}</p>{plain.summary && <Paragraphs text={plain.summary} />}</section>}

      {((story.also?.length ?? 0) > 0 || story.discussionUrl) && (
        <p className="f-story-also">
          {story.also && story.also.length > 0 && <>Also covered by {story.also.map((a, i) => <Fragment key={a.url}>{i > 0 && (i === story.also!.length - 1 ? " and " : ", ")}<a href={a.url} target="_blank" rel="noopener noreferrer">{a.name}</a></Fragment>)}. </>}
          {story.discussionUrl && <a href={story.discussionUrl} target="_blank" rel="noopener noreferrer">Discussion on {domainOf(story.discussionUrl) === "news.ycombinator.com" ? "Hacker News" : domainOf(story.discussionUrl)}</a>}
        </p>
      )}
      <p className="f-read-note">Chosen and summarised by AI from the original article. Check the original before you rely on a detail.</p>

      {related.length > 0 && (
        <section className="f-related">
          <Sub>Related stories</Sub>
          <ul>{related.map((r) => <li key={r.id}><Link {...go(storyPath(r.day, r.id, editions[0]?.date))}>{r.title}</Link><span>{topicLabel(r.topic)}, {shortDate(r.day)}</span></li>)}</ul>
        </section>
      )}
      </div>
      {aside}
      </div>
    </div>
  );
}

export function ReadButton({ story }: { story: Story }) {
  const { libraryState, markRead } = useFacet();
  const opened = () => { if (libraryState === "ready") markRead(story.id); };
  return <a className="f-btn f-btn-primary" href={story.url} target="_blank" rel="noopener noreferrer" data-print-url onClick={opened} onAuxClick={(e) => { if (e.button === 1) opened(); }}><span>Read it on {domainOf(story.url)}</span> <ExternalLink size={16} /></a>;
}

export function SaveButton({ story, day }: { story: Story; day: string }) {
  const { library, libraryState, toggleSaved } = useFacet();
  const saved = Boolean(library.saved[story.id]);
  return <button type="button" className="f-btn f-btn-secondary" disabled={libraryState !== "ready"} aria-pressed={saved} onClick={(e) => { if (!saved) stamp(e.currentTarget); toggleSaved({ id: story.id, day, title: story.title, url: story.url }); }}><Bookmark size={16} variant={saved ? "filled" : undefined} /> <span className="t">{saved ? "Saved" : "Save"}</span></button>;
}
