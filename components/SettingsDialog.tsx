"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Contrast, Cube, Download, ExternalLink, History, Info, Lock, Sparkles, Trash, FolderOpen, type Icon } from "@/icons";
import { download, plural, today } from "@/lib/format";
import { cleanWords, MAX_OWN } from "@/lib/facets";
import { emptyLibrary, mergeLibrary } from "@/lib/library";
import { FONTS } from "@/lib/prefs";
import { APP_VERSION, RELEASES } from "@/lib/releases";
import { LAST_BACKUP, readSmall, writeSmall } from "@/lib/pwa";
import { HUB_URL } from "@/lib/taxonomy";
import { Switch } from "./controls";
import { Install } from "./Install";
import { ReadingOptions } from "./ReadingOptions";
import { ThemePicker } from "./ThemePicker";
import { FacetSettings } from "./FacetSettings";
import { Dialog } from "./ui";
import { libraryStore, useFacet, type SettingsTab } from "./FacetProvider";

const TABS: { id: SettingsTab; label: string; icon: Icon }[] = [
  { id: "appearance", label: "Appearance", icon: Contrast },
  { id: "facet", label: "Your view", icon: Cube },
  { id: "features", label: "Features", icon: Sparkles },
  { id: "storage", label: "Storage", icon: Lock },
  { id: "app", label: "App", icon: Download },
  { id: "versions", label: "Versions", icon: History },
  { id: "about", label: "About", icon: Info },
];

function Appearance() {
  const { prefs, setPrefs, highContrast } = useFacet();
  const hcId = useId();
  const hcDesc = useId();
  const fontId = useId();
  return (
    <>
      <h3>Appearance</h3>
      <ThemePicker />
      <div className="f-setting">
        <div>
          <div className="t" id={hcId}>High contrast</div>
          <div className="d" id={hcDesc}>Stronger text, lines and icons, in every theme. {prefs.contrast === "device" ? "Follows your device until you change it." : <button type="button" className="f-link f-linkbtn" onClick={() => setPrefs({ contrast: "device" })}>Follow my device instead</button>}</div>
        </div>
        <Switch checked={highContrast} onChange={(on) => setPrefs({ contrast: on ? "on" : "off" })} labelledBy={hcId} describedBy={hcDesc} />
      </div>
      <fieldset className="f-fonts" aria-labelledby={fontId}>
        <legend className="t" id={fontId}>Reading font</legend>
        {FONTS.map((f) => (
          <label key={f.id} data-font={f.id}>
            <input type="radio" name="reading-font" value={f.id} checked={prefs.font === f.id} onChange={() => setPrefs({ font: f.id })} />
            <span className="sample" aria-hidden="true">Ag</span>
            <span><b>{f.label}</b><span className="d">{f.note}</span></span>
          </label>
        ))}
      </fieldset>
      <div className="f-reading"><ReadingOptions /></div>
    </>
  );
}

function Features() {
  const { prefs, setPrefs } = useFacet();
  const id = useId();
  const desc = useId();
  return (
    <>
      <h3>Features</h3>
      <div className="f-setting">
        <div>
          <div className="t" id={id}>Hide AI features</div>
          <div className="d" id={desc}>Removes the buttons that summarise an edition or draft text in Compose. They run on your device, in browsers with built-in AI such as desktop Chrome, and upload nothing.</div>
        </div>
        <Switch checked={!prefs.ai} onChange={(hide) => setPrefs({ ai: !hide })} labelledBy={id} describedBy={desc} />
      </div>
    </>
  );
}

function AppPanel() {
  return <><h3>App</h3><Install /><div className="f-setting"><div><div className="t">Version {APP_VERSION}</div><div className="d">A new version is offered when it’s ready. New editions appear by themselves.</div></div></div></>;
}

function Storage() {
  const { library, libraryState, prefs, setPrefs, toast, confirm } = useFacet();
  const file = useRef<HTMLInputElement>(null);
  const [usage, setUsage] = useState("");
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [last, setLast] = useState(() => readSmall(LAST_BACKUP));
  const [found, setFound] = useState<(ReturnType<typeof import("@/lib/backup").readBackup> & { name: string }) | null>(null);

  useEffect(() => {
    let live = true;
    navigator.storage?.estimate?.().then((e) => { if (live && e.usage !== undefined) setUsage(`This site uses ${e.usage < 1048576 ? `${Math.ceil(e.usage / 1024)} KB` : `${(e.usage / 1048576).toFixed(1)} MB`}, including its offline copy.`); }).catch(() => undefined);
    navigator.storage?.persisted?.().then((p) => { if (live) setPersisted(p); }).catch(() => undefined);
    return () => { live = false; };
  }, []);

  const n = { saved: Object.keys(library.saved).length, notes: Object.keys(library.notes).length, read: Object.keys(library.read).length, drafts: Object.keys(library.drafts).length };
  const any = n.saved + n.notes + n.read + n.drafts > 0;
  const mine = prefs.own.length + prefs.mute.length > 0;
  const ready = libraryState === "ready";

  async function exportBackup() {
    const { makeBackup } = await import("@/lib/backup");
    download(`promptuary-newsletter-backup-${today()}.zip`, makeBackup(library, { own: prefs.own, mute: prefs.mute }), "application/zip");
    writeSmall(LAST_BACKUP, new Date().toISOString());
    setLast(new Date().toISOString());
    toast({ message: "Backup downloaded. Keep it somewhere safe." });
  }
  async function restore(f: File) {
    try {
      const { readBackup } = await import("@/lib/backup");
      setFound({ ...readBackup(new Uint8Array(await f.arrayBuffer())), name: f.name });
    } catch (e) {
      setFound(null);
      toast({ tone: "error", message: (e as Error).message });
    }
  }
  async function bringBack(how: "add" | "replace") {
    if (!found) return;
    const { library: incoming, own, mute } = found, add = how === "add";
      const before = libraryStore.get().library;
      if (!(await libraryStore.replace(add ? mergeLibrary(before, incoming) : incoming))) return;
      const was = { own: prefs.own, mute: prefs.mute };
      setPrefs(add ? { own: [...was.own, ...own.filter((f) => !was.own.some((x) => x.id === f.id))].slice(0, MAX_OWN), mute: cleanWords([...was.mute, ...mute]) } : { own, mute });
      setFound(null);
      toast({
        message: `Restored ${plural(Object.keys(incoming.saved).length, "saved story", "saved stories")} and ${plural(Object.keys(incoming.notes).length, "note")}${own.length ? `, and ${plural(own.length, "view")} you made` : ""}.`,
        action: { label: "Undo", run: () => { setPrefs(was); void libraryStore.replace(before); } },
      });
  }
  async function clear() {
    if (!(await confirm({ title: "Delete everything?", body: "This removes your reading list, notes, read marks and drafts from this browser. You can undo it right after, or back up first.", confirmLabel: "Delete everything", danger: true }))) return;
    const before = libraryStore.get().library;
    if (await libraryStore.replace(emptyLibrary())) toast({ message: "Everything is deleted.", action: { label: "Undo", run: () => void libraryStore.replace(before) } });
  }

  return (
    <>
      <h3>Storage</h3>
      <p className="hint">Everything you save stays in this browser. Nothing is uploaded. {usage}</p>
      {libraryState === "failed" && <p className="f-warn" role="alert">Your browser is blocking storage, so nothing can be saved here. Private windows often do this. Try a normal window.</p>}
      <div className="f-setting"><div>
        <div className="t">Your data</div>
        <div className="d">{plural(n.saved, "saved story", "saved stories")}, {plural(n.notes, "note")}, {n.read} read and {plural(n.drafts, "draft")}</div>
      </div></div>
      {persisted !== null && (
        <div className="f-setting">
          <div><div className="t">Keep my data</div><div className="d">{persisted ? "Protected. The browser won’t clear it by itself." : "Browsers may clear site data when the disk is nearly full. Ask this one not to."}</div></div>
          {!persisted && <button type="button" className="f-btn f-btn-secondary f-btn-sm" onClick={async () => {
            const ok = await navigator.storage.persist().catch(() => false);
            setPersisted(ok);
            toast({ message: ok ? "Protected. The browser won’t clear your data by itself." : "The browser said no for now. Browsers often agree once you install the newsletter or use it more. Until then, keep a backup." });
          }}><Lock size={14} /> Keep my data</button>}
        </div>
      )}
      <div className="f-setting">
        <div><div className="t">Back up</div><div className="d">{last ? `Last backup: ${new Date(last).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })}.` : "Saves your reading list, notes and the views you made to one file on your device."}</div></div>
        <button type="button" className="f-btn f-btn-secondary f-btn-sm" onClick={exportBackup} disabled={!any && !mine}><Download size={14} /> Back up</button>
      </div>
      <div className="f-setting">
        <div><div className="t">Restore</div><div className="d">Opens a backup and shows what’s inside before anything changes.</div></div>
        <button type="button" className="f-btn f-btn-secondary f-btn-sm" onClick={() => file.current?.click()} disabled={!ready}><FolderOpen size={14} /> Restore…</button>
        <input ref={file} type="file" accept=".zip,application/zip" hidden aria-label="Backup file" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void restore(f); }} />
      </div>
      {found && (
        <div className="f-found" role="status">
          <p><b>{[plural(Object.keys(found.library.saved).length, "saved story", "saved stories"), plural(Object.keys(found.library.notes).length, "note"), `${Object.keys(found.library.read).length} read`, plural(Object.keys(found.library.drafts).length, "draft"), ...(found.own.length ? [plural(found.own.length, "view")] : [])].join(", ")}</b> from {new Date(found.at).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })}, in “{found.name}”.</p>
          {(any || mine) && <p className="d">Adding deletes nothing. If a note differs, the newer one is kept and the older one goes into its history. Replacing swaps what’s here for the backup.</p>}
          <div className="f-found-actions">
            <button type="button" className="f-btn f-btn-ghost f-btn-sm" onClick={() => setFound(null)}>Cancel</button>
            {(any || mine) && <button type="button" className="f-btn f-btn-secondary f-btn-sm" onClick={() => void bringBack("replace")}>Replace everything</button>}
            <button type="button" className="f-btn f-btn-primary f-btn-sm" onClick={() => void bringBack("add")}>{any || mine ? "Add to what’s here" : "Restore"}</button>
          </div>
        </div>
      )}
      <div className="f-setting">
        <div><div className="t">Delete everything</div><div className="d">Removes your reading list, notes, read marks and drafts.</div></div>
        <button type="button" className="f-btn f-btn-danger f-btn-sm" onClick={clear} disabled={!any}><Trash size={14} /> Delete everything…</button>
      </div>
    </>
  );
}

function About() {
  return (
    <>
      <h3>About</h3>
      <p className="hint">Promptuary Newsletter {APP_VERSION}</p>
      <p>Engineering and AI reading worth your time, with the reason to read each piece. Stories are chosen and summarised by AI from sources we picked.</p>
      <p className="f-private"><Lock size={14} /> <span>No accounts and no tracking. Your reading list, notes and drafts stay in this browser.</span></p>
      <p><a className="f-btn f-btn-secondary f-btn-sm" href={HUB_URL} target="_blank" rel="noopener noreferrer">More Promptuary apps <ExternalLink size={12} /></a></p>
    </>
  );
}

function Versions() {
  return (
    <>
      <h3>Versions</h3>
      <p className="hint">What changed in each release.</p>
      {RELEASES.map((r) => (
        <div className="f-release" key={r.version}>
          <h4>{r.version} <span>{new Date(r.date + "T00:00:00").toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })}</span></h4>
          <ul>{r.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      ))}
    </>
  );
}

export function SettingsDialog() {
  const { ui } = useFacet();
  const tab = ui.settings ?? "appearance";
  const baseId = useId();
  return (
    <Dialog open={ui.settings !== null} onClose={() => ui.setSettings(null)} title="Settings" note="Saved in this browser." className="f-settings">
      <div className="f-settings-grid">
        <div className="f-settings-nav" role="tablist" aria-orientation="vertical" aria-label="Settings sections"
          onKeyDown={(e) => {
            const keys = ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"];
            if (!keys.includes(e.key)) return;
            e.preventDefault();
            const i = TABS.findIndex((t) => t.id === tab);
            const next = TABS[(i + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length];
            ui.setSettings(next.id);
            document.getElementById(`${baseId}-tab-${next.id}`)?.focus();
          }}>
          {TABS.map((t) => (
            <button key={t.id} id={`${baseId}-tab-${t.id}`} type="button" role="tab" aria-selected={tab === t.id} aria-controls={`${baseId}-panel`}
              tabIndex={tab === t.id ? 0 : -1} onClick={() => ui.setSettings(t.id)}>
              <t.icon size={16} /> {t.label}
            </button>
          ))}
        </div>
        <div className="f-settings-pane" role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${tab}`} tabIndex={0}>
          {tab === "appearance" && <Appearance />}
          {tab === "facet" && <FacetSettings />}
          {tab === "features" && <Features />}
          {tab === "storage" && <Storage />}
          {tab === "app" && <AppPanel />}
          {tab === "versions" && <Versions />}
          {tab === "about" && <About />}
        </div>
      </div>
    </Dialog>
  );
}
