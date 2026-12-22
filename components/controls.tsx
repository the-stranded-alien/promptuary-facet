"use client";
/** Facet's own form controls. /components/ shows every one of them, and the browser tests check that page. */
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Calendar as CalendarIcon, Check, ChevronDown, ChevronLeft, ChevronRight, Search, X, type Icon } from "@/icons";
import { addDays, addMonths, longDate, monthName, monthWeeks, WEEKDAYS } from "@/lib/format";
import { isDay } from "@/lib/schema";
import { Popover } from "./ui";

export interface Option { id: string; label: string; icon?: Icon }

/* ── Select ────────────────────────────────────────────────────────── */
export function Select({ label, value, options, onChange }: { label: string; value: string; options: readonly Option[]; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const id = useId();
  const chosen = Math.max(0, options.findIndex((o) => o.id === value));
  const show = () => { setActive(chosen); setOpen(true); };
  const pick = (i: number) => { onChange(options[i].id); setOpen(false); btn.current?.focus(); };
  useEffect(() => { if (open) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [open, active]);

  function onKeyDown(e: React.KeyboardEvent) {
    const last = options.length - 1;
    if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // Typing jumps to the first option that starts with those letters.
      e.preventDefault();
      typed.current = { text: (e.timeStamp - typed.current.at < 800 ? typed.current.text : "") + e.key.toLowerCase(), at: e.timeStamp };
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (i >= 0) { setActive(i); setOpen(true); }
      return;
    }
    if (!open) { if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); show(); } return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(Math.min(last, active + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(Math.max(0, active - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(last); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(active); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setOpen(false); }
    else if (e.key === "Tab") setOpen(false);
  }
  return (
    <div className="f-field">
      <span className="l" id={`${id}-l`}>{label}</span>
      <button ref={btn} type="button" role="combobox" className="f-input f-select" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? `${id}-list` : undefined}
        aria-labelledby={`${id}-l ${id}-v`} aria-activedescendant={open ? `${id}-${active}` : undefined} onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKeyDown}>
        <span id={`${id}-v`}>{options[chosen]?.label}</span><ChevronDown size={16} />
      </button>
      <Popover open={open} anchor={btn} onClose={() => setOpen(false)} align="start" matchWidth title={label}>
        <ul ref={list} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-l`} className="f-options">
          {options.map((o, i) => (
            <li key={o.id} id={`${id}-${i}`} data-index={i} role="option" aria-selected={i === chosen} data-active={i === active || undefined} onMouseMove={() => { if (i !== active) setActive(i); }} onClick={() => pick(i)}>
              <span>{o.label}</span>{i === chosen && <Check size={16} />}
            </li>
          ))}
        </ul>
      </Popover>
    </div>
  );
}

/* ── Calendar ──────────────────────────────────────────────────────── */
/** `about` says what's on a day. When it's given, days without anything can't be chosen. */
export function Calendar({ value, onPick, about, focus = true }: { value: string; onPick: (day: string) => void; about?: (day: string) => string | undefined; focus?: boolean }) {
  const [cursor, setCursor] = useState(value);
  const grid = useRef<HTMLTableElement>(null);
  const moved = useRef(focus);
  const month = cursor.slice(0, 7);
  const titleId = useId();
  useEffect(() => { if (moved.current) grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus(); moved.current = false; }, [cursor]);
  const go = (day: string) => { moved.current = true; setCursor(day); };
  function onKeyDown(e: React.KeyboardEvent) {
    const weekday = (new Date(`${cursor}T00:00:00Z`).getUTCDay() + 6) % 7;
    const to = { ArrowLeft: addDays(cursor, -1), ArrowRight: addDays(cursor, 1), ArrowUp: addDays(cursor, -7), ArrowDown: addDays(cursor, 7), Home: addDays(cursor, -weekday), End: addDays(cursor, 6 - weekday), PageUp: addMonths(cursor, -1), PageDown: addMonths(cursor, 1) }[e.key];
    if (to) { e.preventDefault(); go(to); }
  }
  return (
    <div className="f-calendar">
      <div className="head">
        <b id={titleId} aria-live="polite">{monthName(month)}</b>
        <button type="button" className="pr-icon-btn" aria-label="Previous month" onClick={() => setCursor(addMonths(cursor, -1))}><ChevronLeft size={18} /></button>
        <button type="button" className="pr-icon-btn" aria-label="Next month" onClick={() => setCursor(addMonths(cursor, 1))}><ChevronRight size={18} /></button>
      </div>
      <table ref={grid} role="grid" aria-labelledby={titleId} className="f-cal" onKeyDown={onKeyDown}>
        <thead><tr>{WEEKDAYS.map((d) => <th key={d} scope="col"><abbr aria-label={d}>{d[0]}</abbr></th>)}</tr></thead>
        <tbody>
          {monthWeeks(month).map((week, w) => (
            <tr key={w}>{week.map((d, i) => {
              if (!d) return <td key={i} />;
              const on = about?.(d);
              return (
                <td key={i} role="gridcell" aria-selected={d === value}>
                  <button type="button" tabIndex={d === cursor ? 0 : -1} data-on={(about ? Boolean(on) : undefined) || undefined} aria-disabled={about && !on ? true : undefined}
                    aria-label={on ? `${longDate(d)}: ${on}` : longDate(d)} onClick={() => { if (!about || on) onPick(d); }}>{Number(d.slice(8))}</button>
                </td>
              );
            })}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A button that shows its own text and opens a calendar. */
export function DateButton({ label, title = label ?? "", value, onPick, onOpen, about, className, children }: { onOpen?: () => void; /** Only when the button shows an icon without words. */ label?: string; /** The calendar's own name. */ title?: string; value: string; onPick: (day: string) => void; about?: (day: string) => string | undefined; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={btn} type="button" className={className} aria-haspopup="dialog" aria-expanded={open} aria-label={label} onClick={() => { if (!open) onOpen?.(); setOpen(!open); }}>{children}</button>
      <Popover open={open} anchor={btn} onClose={() => { setOpen(false); btn.current?.focus(); }} align="start" title={title} dialog>
        <Calendar value={value} about={about} onPick={(d) => { setOpen(false); btn.current?.focus(); onPick(d); }} />
      </Popover>
    </>
  );
}

/** A date you can type or choose. */
export function DateField({ label, value, onChange, help }: { label: string; value: string; onChange: (day: string) => void; help?: string }) {
  const id = useId();
  const wrong = value !== "" && !isDay(value);
  return (
    <div className="f-field">
      <label htmlFor={id}>{label}</label>
      <div className="f-input-wrap">
        <input id={id} className="f-input" value={value} inputMode="numeric" placeholder="2026-12-31" autoComplete="off" aria-invalid={wrong || undefined} aria-describedby={help || wrong ? `${id}-h` : undefined} onChange={(e) => onChange(e.target.value)} />
        <DateButton label={`Choose ${label.toLowerCase()}`} className="pr-icon-btn end" value={isDay(value) ? value : new Date().toLocaleDateString("en-CA")} onPick={onChange}><CalendarIcon size={18} /></DateButton>
      </div>
      {(wrong || help) && <span className="help" id={`${id}-h`}>{wrong ? "Use year, month and day, such as 2026-12-31." : help}</span>}
    </div>
  );
}

/* ── Smaller controls ──────────────────────────────────────────────── */
export function Segmented({ label, labelledBy, value, options, onChange }: { label?: string; labelledBy?: string; value: string; options: readonly Option[]; onChange: (id: string) => void }) {
  return (
    <div className="f-segmented" role="radiogroup" aria-label={label} aria-labelledby={labelledBy}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const next = (options.findIndex((o) => o.id === value) + step + options.length) % options.length;
        onChange(options[next].id);
        (e.currentTarget.children[next] as HTMLElement).focus();
      }}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} tabIndex={value === o.id ? 0 : -1} onClick={() => onChange(o.id)}>{o.icon && <o.icon size={16} />}{o.label}</button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, labelledBy, describedBy }: { checked: boolean; onChange: (v: boolean) => void; labelledBy: string; describedBy?: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-labelledby={labelledBy} aria-describedby={describedBy} className="f-switch" onClick={() => onChange(!checked)} />;
}

export function SearchField({ label, value, onChange, onFocus, placeholder }: { label: string; value: string; onChange: (v: string) => void; onFocus?: () => void; placeholder?: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="f-input-wrap f-search">
      <Search size={18} />
      <input ref={input} type="search" className="f-input" aria-label={label} placeholder={placeholder ?? label} value={value} onFocus={onFocus} onChange={(e) => onChange(e.target.value)} />
      {value && <button type="button" className="pr-icon-btn end" aria-label="Clear search" onClick={() => { onChange(""); input.current?.focus(); }}><X size={16} /></button>}
    </div>
  );
}

/** Grey lines the size of what's coming. The words are for screen readers. */
export function Loading({ children, rows = 3 }: { children: string; rows?: number }) {
  return (
    <div role="status" className="f-loading">
      <span className="sr-only">{children}</span>
      {Array.from({ length: rows }, (_, i) => <div key={i} aria-hidden="true"><i /><i /></div>)}
    </div>
  );
}
