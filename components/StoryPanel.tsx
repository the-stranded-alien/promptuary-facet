"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "@/icons";
import { artFor } from "@/lib/art";
import { related } from "@/lib/related";
import type { Story } from "@/lib/schema";
import { storyPath } from "@/lib/share";
import { arrive } from "./motion";
import { useFacet } from "./FacetProvider";
import { StoryArt } from "./StoryArt";
import { ReadButton, SaveButton, StoryBody } from "./StoryBody";
import { Dialog, isTyping } from "./ui";
import { useSearchDocs } from "./useSearchDocs";

export interface PanelItem { day: string; story: Story }
const Ctx = createContext<((id: string) => void) | null>(null);
const pathOf = (day: string, id: string) => `/${day}/${id}/`;
const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** A link to a story's page. Inside a list it opens the story beside the list instead. */
export function StoryLink({ day, id, className, children }: { day: string; id: string; className?: string; children: ReactNode }) {
  const show = useContext(Ctx);
  const { editions } = useFacet();
  return <Link href={storyPath(day, id, editions[0]?.date)} prefetch={false} className={className} onClick={show ? (e) => { if (plainClick(e)) { e.preventDefault(); show(id); } } : undefined}>{children}</Link>;
}

/**
 * Opens stories in a panel, so the reader keeps their place in the list. The address becomes the story's own,
 * so it can be shared or reloaded, and Back closes the panel.
 */
export function StoryPanel({ items, children }: { items: PanelItem[]; children: ReactNode }) {
  const { ui } = useFacet();
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  /** The list's own address, to go back to. */
  const base = useRef("/");
  const docs = useSearchDocs(open !== null);
  const at = items.findIndex((i) => i.story.id === open);
  const item = items[at];

  const show = useCallback((id: string) => {
    const i = items.find((x) => x.story.id === id);
    if (!i) return;
    base.current = location.pathname + location.search;
    history.pushState(null, "", pathOf(i.day, id));
    setOpen(id);
  }, [items]);
  const step = (n: number) => {
    const to = items[at + n];
    if (!to) return;
    history.replaceState(null, "", pathOf(to.day, to.story.id));
    setOpen(to.story.id);
    requestAnimationFrame(() => arrive(document.querySelector(".f-story-panel .f-read"), n > 0 ? 1 : -1));
  };

  useEffect(() => {
    const onPop = () => setOpen(items.find((x) => pathOf(x.day, x.story.id) === location.pathname)?.story.id ?? null);
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, [items]);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "s" || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target) || document.querySelector('[aria-modal="true"], [role="menu"]')) return;
      const id = (document.activeElement?.closest<HTMLElement>("[data-story]") ?? document.querySelector<HTMLElement>("[data-story][data-active]"))?.dataset.story;
      if (id) show(id);
    }
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [show]);

  // The list gets its address back first, so Back from the next page returns to the list.
  const leave = (e: MouseEvent, href: string) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    history.replaceState(null, "", base.current);
    setOpen(null);
    router.push(href);
  };

  const more = useMemo(() => (open && Array.isArray(docs) ? related(open, docs) : []), [open, docs]);
  const [previous, next] = [at > 0 ? () => step(-1) : undefined, at < items.length - 1 ? () => step(1) : undefined];
  // aria-disabled, not disabled: a disabled button would drop the focus at the last story.
  const arrow = (label: string, to: (() => void) | undefined, icon: ReactNode) => <button key={label} type="button" className="pr-icon-btn" aria-label={label} data-tooltip={label} data-tooltip-align="end" aria-disabled={!to || undefined} onClick={to}>{icon}</button>;
  const steps = [arrow("Previous story", previous, <ChevronLeft size={18} />), arrow("Next story", next, <ChevronRight size={18} />)];
  return (
    <Ctx.Provider value={show}>
      {children}
      <Dialog open={Boolean(item) && ui.note === null} onClose={() => history.back()} title={`Story ${at + 1} of ${items.length}`} side className="f-story-panel" actions={<span className="f-hide-sm f-steps">{steps}</span>}>
        <p className="sr-only" aria-live="polite">{item?.story.title}</p>
        {item && (
          <div key={item.story.id} className="f-dialog-body">
            <div className="f-read-art"><StoryArt art={artFor(item.story)} /></div>
            <StoryBody story={item.story} day={item.day} related={more} panel onLeave={leave} onPrevious={previous} onNext={next} />
          </div>
        )}
        {/* On a phone, what you do most sits under your thumb. */}
        {item && <div className="f-panel-foot f-only-sm"><ReadButton story={item.story} /><SaveButton story={item.story} day={item.day} /><span className="f-steps">{steps}</span></div>}
      </Dialog>
    </Ctx.Provider>
  );
}
