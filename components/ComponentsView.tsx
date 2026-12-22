"use client";

import { useState } from "react";
import { Bookmark, CheckCircle, Copy, Mail, More, Notes, Plus, Sliders, Trash } from "@/icons";
import { TYPES } from "@/lib/taxonomy";
import { DateField, Loading, SearchField, Segmented, Select, Switch } from "./controls";
import { ThemePicker } from "./ThemePicker";
import { useFacet } from "./FacetProvider";
import { Dialog, EmptyState, Kbd, Menu } from "./ui";

const Block = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="f-panel f-stack"><h2>{title}</h2>{children}</section>;

export function ComponentsView() {
  const { toast, confirm } = useFacet();
  const [type, setType] = useState("tool");
  const [date, setDate] = useState("2026-12-22");
  const [view, setView] = useState("edit");
  const [on, setOn] = useState(true);
  const [text, setText] = useState("raft");
  const [chip, setChip] = useState("ai");
  const [dialog, setDialog] = useState<"" | "dialog" | "side">("");
  return (
    <div className="f-page f-stack">
      <header className="f-page-head"><h1>Components</h1><p className="f-lede">Every control the newsletter uses, in every state.</p></header>
      <Block title="Buttons">
        {[false, true].map((disabled) => (
          <div className="f-row" key={String(disabled)}>
            <button type="button" className="f-btn f-btn-primary" disabled={disabled}><Plus size={16} /> Primary</button>
            <button type="button" className="f-btn f-btn-secondary" disabled={disabled}><Copy size={16} /> Secondary</button>
            <button type="button" className="f-btn f-btn-ghost" disabled={disabled}><Sliders size={16} /> Ghost</button>
            <button type="button" className="f-btn f-btn-danger" disabled={disabled}><Trash size={16} /> Danger</button>
            <button type="button" className="f-btn f-btn-secondary f-btn-sm" disabled={disabled}>Small</button>
            <button type="button" className="f-btn f-btn-primary f-btn-lg" disabled={disabled}>Large</button>
            <button type="button" className="pr-icon-btn" aria-label="Icon button" data-tooltip="Icon button" disabled={disabled}><Mail size={18} /></button>
          </div>
        ))}
        <div className="f-story-actions">
          <button type="button" className="f-act"><Bookmark size={16} /> Save</button>
          <button type="button" className="f-act" data-on><Bookmark size={16} variant="filled" /> Saved</button>
          <button type="button" className="f-act" disabled>Not ready</button>
        </div>
      </Block>
      <Block title="Themes"><ThemePicker /></Block>
      <Block title="Choices">
        <Segmented label="View" value={view} onChange={setView} options={[{ id: "edit", label: "Edit" }, { id: "preview", label: "Preview" }, { id: "email", label: "Email" }]} />
        <div className="f-chips" role="group" aria-label="Topic">
          {[["ai", "AI", "violet"], ["tools", "Dev tools", "teal"], ["db", "Databases", "magenta"]].map(([id, label, facet]) => (
            <button key={id} type="button" className="f-chip" aria-pressed={chip === id} onClick={() => setChip(id)}><i className="f-dot" data-facet={facet} aria-hidden="true" />{label} <span className="n">4</span></button>
          ))}
        </div>
        <div className="f-row"><span id="switch-label">Switch</span><Switch checked={on} onChange={setOn} labelledBy="switch-label" /></div>
        <Menu label="More actions" className="f-btn f-btn-secondary" items={[{ label: "Add note", icon: Notes, hint: "N", onSelect: () => toast({ message: "Add note" }) }, { label: "Mark as read", icon: CheckCircle, onSelect: () => toast({ message: "Marked as read." }) }, { divider: true }, { label: "Not available", icon: Trash, disabled: true, onSelect: () => undefined }]}><More size={16} /> More actions</Menu>
      </Block>
      <Block title="Fields">
        <div className="f-grid-2">
          <Select label="Story type" value={type} options={TYPES} onChange={setType} />
          <DateField label="Edition date" value={date} onChange={setDate} help="Type it or choose it." />
          <DateField label="Wrong date" value="2026-02-31" onChange={() => undefined} />
          <div className="f-field"><label htmlFor="c-text">Text</label><input id="c-text" className="f-input" placeholder="https://" /></div>
        </div>
        <SearchField label="Search components" value={text} onChange={setText} />
        <div className="f-field"><label htmlFor="c-area">Long text</label><textarea id="c-area" className="f-textarea" /></div>
        <details><summary>More detail</summary><p>What was hidden.</p></details>
      </Block>
      <Block title="Messages">
        <div className="f-row">
          <button type="button" className="f-btn f-btn-secondary" onClick={() => setDialog("dialog")}>Open dialog</button>
          <button type="button" className="f-btn f-btn-secondary" onClick={() => setDialog("side")}>Open side panel</button>
          <button type="button" className="f-btn f-btn-secondary" onClick={() => void confirm({ title: "Delete it?", body: "You can undo this right after.", confirmLabel: "Delete", danger: true })}>Ask to confirm</button>
          <button type="button" className="f-btn f-btn-secondary" onClick={() => toast({ message: "Removed from your list.", action: { label: "Undo", run: () => undefined } })}>Show a message</button>
          <button type="button" className="f-btn f-btn-secondary" onClick={() => toast({ tone: "error", message: "That didn't work." })}>Show an error</button>
          <Kbd>⌘</Kbd><Kbd>K</Kbd>
        </div>
        <p className="f-warn" style={{ margin: 0 }}>A warning that stays on the page.</p>
      </Block>
      <Block title="Waiting and empty"><Loading>Opening your reading list…</Loading><EmptyState icon={Bookmark} art="shelf" title="Nothing here yet" action={<button type="button" className="f-btn f-btn-primary">Do something</button>}>What to do next, in one line.</EmptyState></Block>
      <Dialog open={dialog !== ""} side={dialog === "side"} onClose={() => setDialog("")} title="A dialog"><div className="f-dialog-body">Something to read or fill in.</div><div className="f-dialog-foot"><button type="button" className="f-btn f-btn-primary" onClick={() => setDialog("")}>Done</button></div></Dialog>
    </div>
  );
}
