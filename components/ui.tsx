"use client";

import type { ArtId } from "@/lib/art";
import { StoryArt } from "./StoryArt";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import { X, type Icon } from "@/icons";
import { useDrag } from "./useDrag";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* The dialog on top. Messages are shown inside it, because nothing behind an open dialog can be reached. */
let openDialogs: HTMLElement[] = [];
const watchers = new Set<() => void>();
const setOpenDialogs = (next: HTMLElement[]) => { openDialogs = next; watchers.forEach((w) => w()); };
export function useTopDialog(): HTMLElement | null {
  return useSyncExternalStore((w) => { watchers.add(w); return () => { watchers.delete(w); }; }, () => openDialogs.at(-1) ?? null, () => null);
}

/* ── Dialog ────────────────────────────────────────────────────────── */

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** A line under the title. */
  note?: string;
  /** Hide the visible header (the palette has its own input row). */
  bare?: boolean;
  /** Buttons beside Close. */
  actions?: ReactNode;
  className?: string;
  center?: boolean;
  /** A panel along the right edge, so the page stays in view. On a phone every dialog is a sheet at the bottom. */
  side?: boolean;
  initialFocus?: RefObject<HTMLElement | null>;
  role?: "dialog" | "alertdialog";
  describedBy?: string;
  children: ReactNode;
}

export function Dialog({ open, onClose, title, note, bare, actions, className, center, side, initialFocus, role = "dialog", describedBy, children }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const node = ref.current;
    if (node) setOpenDialogs([...openDialogs, node]);
    (initialFocus?.current ?? node)?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
      } else if (e.key === "Tab" && node) {
        const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === node)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    node?.addEventListener("keydown", onKey);
    return () => {
      node?.removeEventListener("keydown", onKey);
      setOpenDialogs(openDialogs.filter((d) => d !== node));
      if (previous && document.contains(previous)) previous.focus();
    };
  }, [open, initialFocus]);

  if (!open) return null;
  return createPortal(
    <div data-sheet={(!center && !bare) || undefined} className={`f-overlay${center ? " center" : ""}${side ? " side" : ""}${bare ? " top" : ""}`} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={ref}
        role={role}
        aria-modal="true"
        aria-labelledby={bare ? undefined : titleId}
        aria-label={bare ? title : undefined}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={`f-dialog${className ? ` ${className}` : ""}`}
      >
        {!bare && <SheetDrag sheet={ref} head=".f-dialog-head" off={center} onClose={onClose} />}
        {!bare && (
          <div className="f-dialog-head">
            <h2 id={titleId}>{title}{note && <small aria-hidden="true">{note}</small>}</h2>
            {actions}
            <button type="button" className="pr-icon-btn" aria-label="Close" data-tooltip="Close" data-tooltip-align="end" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** On a phone, a sheet can be pulled down by its title to close it. */
function SheetDrag({ sheet, head, off, onClose }: { sheet: RefObject<HTMLElement | null>; head: string; off?: boolean; onClose: () => void }) {
  const phone = useMedia(PHONE);
  useDrag(sheet, { axis: "y", from: head, off: off || !phone, can: (d) => d > 0, onDrag: onClose });
  return null;
}

/* ── Popover ───────────────────────────────────────────────────────── */

const HIDDEN: React.CSSProperties = { top: 0, left: 0, visibility: "hidden" };

/** Something small that opens from a button. On a phone it becomes a sheet at the bottom of the screen. */
export function Popover({ open, anchor, onClose, align = "end", matchWidth, title, dialog, children }: { open: boolean; anchor: RefObject<HTMLElement | null>; onClose: () => void; align?: "start" | "end"; matchWidth?: boolean; /** Shown on the phone sheet. */ title: string; /** The content is a small dialog, such as a calendar. */ dialog?: boolean; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useLayoutEffect(() => {
    if (!open || !anchor.current || !panel.current) return;
    const r = anchor.current.getBoundingClientRect();
    const p = panel.current.getBoundingClientRect();
    const width = matchWidth ? Math.max(r.width, p.width) : p.width;
    const left = Math.min(Math.max(8, align === "end" ? r.right - width : r.left), window.innerWidth - width - 8);
    const below = r.bottom + 6;
    const top = below + p.height > window.innerHeight - 8 ? Math.max(8, r.top - p.height - 6) : below;
    // Set directly, not through state: it has to be visible before the content's own effects move focus into it.
    Object.assign(panel.current.style, { top: `${top}px`, left: `${left}px`, minWidth: matchWidth ? `${r.width}px` : "", visibility: "visible" });
  }, [open, anchor, align, matchWidth]);

  useEffect(() => {
    if (!open) return;
    const inside = (t: Node) => panel.current?.contains(t) || anchor.current?.contains(t);
    // The dimmed backdrop closes on click instead, so a tap there doesn't also press what's underneath.
    const onDown = (e: PointerEvent) => { const t = e.target as HTMLElement; if (!inside(t) && !t.closest(".f-scrim")) close.current(); };
    const width = window.innerWidth;
    const onResize = () => { if (window.innerWidth !== width) close.current(); };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", onResize);
    return () => { document.removeEventListener("pointerdown", onDown); window.removeEventListener("resize", onResize); };
  }, [open, anchor]);

  if (!open) return null;
  return createPortal(
    <>
      <div className="f-scrim" onClick={onClose} />
      <div ref={panel} className="f-popover" style={HIDDEN} {...(dialog ? { role: "dialog", "aria-label": title } : {})}
        onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
        onBlur={dialog ? (e) => { const to = e.relatedTarget as Node | null; if (to && !e.currentTarget.contains(to) && !anchor.current?.contains(to)) onClose(); } : undefined}>
        <SheetDrag sheet={panel} head=".f-popover-title" onClose={onClose} />
        <div className="f-popover-title" aria-hidden="true">{title}</div>
        {children}
      </div>
    </>,
    // Inside the open dialog or the page's main part, so it stays within a landmark and the dialog's focus loop.
    document.querySelector('[aria-modal="true"]') ?? document.getElementById("main") ?? document.body,
  );
}

/* ── Menu ──────────────────────────────────────────────────────────── */

export type MenuEntry =
  | { label: string; icon?: Icon; hint?: string; disabled?: boolean; onSelect: () => void }
  | { divider: true };

interface MenuProps {
  label: string;
  /** Shorter words for the tooltip and the phone sheet's title. */
  title?: string;
  items: MenuEntry[];
  children: ReactNode;
  className?: string;
}

export function Menu({ label, title = label, items, children, className = "pr-icon-btn" }: MenuProps) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const close = (focus: boolean) => { setOpen(false); if (focus) btn.current?.focus(); };
  const list = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [])];
  useEffect(() => { if (open) menu.current?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)')?.focus(); }, [open]);

  function onKeyDown(e: React.KeyboardEvent) {
    const all = list();
    const i = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: (i + 1) % all.length, ArrowUp: (i - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); all[to]?.focus(); }
    else if (e.key === "Tab") close(false);
  }
  return (
    <>
      <button ref={btn} type="button" className={className} aria-label={label} data-tooltip={title} data-tooltip-align="end" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)} onKeyDown={(e) => { if (e.key === "ArrowDown" && !open) { e.preventDefault(); setOpen(true); } }}>
        {children}
      </button>
      <Popover open={open} anchor={btn} onClose={() => close(true)} title={title}>
        <div ref={menu} id={menuId} role="menu" aria-label={label} className="f-menu" onKeyDown={onKeyDown}>
          {items.map((entry, i) => {
            if ("divider" in entry) return <hr key={i} />;
            const ItemIcon = entry.icon;
            return (
              <button key={i} type="button" role="menuitem" tabIndex={-1} disabled={entry.disabled} onClick={() => { close(true); entry.onSelect(); }}>
                {ItemIcon && <ItemIcon size={18} />}
                <span>{entry.label}</span>
                {entry.hint && <span className="hint">{entry.hint}</span>}
              </button>
            );
          })}
        </div>
      </Popover>
    </>
  );
}

/* ── Small pieces ──────────────────────────────────────────────────── */

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="f-kbd">{children}</kbd>;
}

export function EmptyState({ icon: IconC, art, title, children, action, headingLevel = 2 }: { icon: Icon; art?: ArtId; title: string; children: ReactNode; action?: ReactNode; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className="f-empty f-face" data-facet="violet" data-shade="soft">
      {art ? <span className="f-empty-art"><StoryArt art={art} /></span> : <span className="f-tile-icon"><IconC size={22} /></span>}
      <H>{title}</H>
      <p>{children}</p>
      {action}
    </div>
  );
}

/** Follows a media query. False on the server and in the first render. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => { const mq = matchMedia(query); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); },
    () => matchMedia(query).matches,
    () => false,
  );
}
export const PHONE = "(max-width: 640px)";

/** ⌘ on Apple devices, Ctrl elsewhere. Rendered after mount to avoid a hydration mismatch. */
export function useModKey(): string {
  const [mod, setMod] = useState("Ctrl");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- platform is only known in the browser
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setMod("⌘");
  }, []);
  return mod;
}

/** True while focus is in a text field, so single-key shortcuts stay out of the way. */
export function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT";
}
