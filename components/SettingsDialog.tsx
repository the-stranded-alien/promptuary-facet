"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Contrast, Download, ExternalLink, History, Info, Lock, Monitor, Moon, Sparkles, Sun, Trash, Upload, type Icon } from "@/icons";
import { download, plural, today } from "@/lib/format";
import { emptyLibrary, mergeLibrary } from "@/lib/library";
import { FONTS, type ThemeChoice } from "@/lib/prefs";
import { APP_VERSION, RELEASES } from "@/lib/releases";
import { HUB_URL } from "@/lib/taxonomy";
import { Dialog } from "./ui";
import { libraryStore, useFacet, type SettingsTab } from "./FacetProvider";

const TABS: { id: SettingsTab; label: string; icon: Icon }[] = [
  { id: "appearance", label: "Appearance", icon: Contrast },
  { id: "features", label: "Features", icon: Sparkles },
  { id: "storage", label: "Storage", icon: Lock },
  { id: "about", label: "About", icon: Info },
  { id: "versions", label: "Versions", icon: History },
];

function Switch({ checked, onChange, labelledBy, describedBy }: { checked: boolean; onChange: (v: boolean) => void; labelledBy: string; describedBy?: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-labelledby={labelledBy} aria-describedby={describedBy} className="f-switch" onClick={() => onChange(!checked)} />;
}

function Appearance() {
  const { prefs, setPrefs } = useFacet();
  const hcId = useId();
  const hcDesc = useId();
  const themeId = useId();
  const fontId = useId();
  const choices: { id: ThemeChoice; label: string; icon: Icon }[] = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ];
  return (
    <>
      <h3>Appearance</h3>
      <p className="hint">Saved in this browser.</p>
      <div className="f-setting">
        <div>
          <div className="t" id={themeId}>Theme</div>
          <div className="d">System follows your device setting.</div>
        </div>
        <div className="f-segmented" role="radiogroup" aria-labelledby={themeId}
          onKeyDown={(e) => {
            if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
            e.preventDefault();
            const i = choices.findIndex((c) => c.id === prefs.theme);
            const step = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
            const next = choices[(i + step + choices.length) % choices.length];
            setPrefs({ theme: next.id });
            (e.currentTarget.querySelector(`[data-id="${next.id}"]`) as HTMLElement | null)?.focus();
          }}>
          {choices.map((c) => (
            <button key={c.id} data-id={c.id} type="button" role="radio" aria-checked={prefs.theme === c.id} tabIndex={prefs.theme === c.id ? 0 : -1} onClick={() => setPrefs({ theme: c.id })}>
              <c.icon size={14} /> {c.label}
            </button>
          ))}
        </div>
      </div>
      <div className="f-setting">
        <div>
          <div className="t" id={hcId}>High contrast</div>
          <div className="d" id={hcDesc}>Stronger text and borders. Works with light and dark.</div>
        </div>
        <Switch checked={prefs.highContrast} onChange={(v) => setPrefs({ highContrast: v })} labelledBy={hcId} describedBy={hcDesc} />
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
      <p className="hint">Saved in this browser.</p>
      <div className="f-setting">
        <div>
          <div className="t" id={id}>On-device AI</div>
          <div className="d" id={desc}>Summarises editions and drafts text in Compose, in browsers with built-in AI such as desktop Chrome. Nothing is uploaded. The first use may download a model.</div>
        </div>
        <Switch checked={prefs.ai} onChange={(v) => setPrefs({ ai: v })} labelledBy={id} describedBy={desc} />
      </div>
    </>
  );
}

function Storage() {
  const { library, libraryState, toast, confirm } = useFacet();
  const file = useRef<HTMLInputElement>(null);
  const [usage, setUsage] = useState("");
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const keepId = useId();
  const keepDesc = useId();

  useEffect(() => {
    let live = true;
    navigator.storage?.estimate?.().then((e) => { if (live && e.usage !== undefined) setUsage(`This site uses ${e.usage < 1048576 ? `${Math.ceil(e.usage / 1024)} KB` : `${(e.usage / 1048576).toFixed(1)} MB`}, including its offline copy.`); }).catch(() => undefined);
    navigator.storage?.persisted?.().then((p) => { if (live) setPersisted(p); }).catch(() => undefined);
    return () => { live = false; };
  }, []);

  const n = { saved: Object.keys(library.saved).length, notes: Object.keys(library.notes).length, read: Object.keys(library.read).length, drafts: Object.keys(library.drafts).length };
  const any = n.saved + n.notes + n.read + n.drafts > 0;
  const ready = libraryState === "ready";

  async function exportBackup() {
    const { makeBackup } = await import("@/lib/backup");
    download(`facet-backup-${today()}.zip`, makeBackup(library), "application/zip");
    toast({ message: "Backup downloaded. Keep it somewhere safe." });
  }
  async function restore(f: File) {
    try {
      const { readBackup } = await import("@/lib/backup");
      const incoming = readBackup(new Uint8Array(await f.arrayBuffer()));
      const before = libraryStore.get().library;
      if (!(await libraryStore.replace(mergeLibrary(before, incoming)))) return;
      toast({
        message: `Restored ${plural(Object.keys(incoming.saved).length, "saved story", "saved stories")} and ${plural(Object.keys(incoming.notes).length, "note")}.`,
        action: { label: "Undo", run: () => void libraryStore.replace(before) },
      });
    } catch (e) {
      toast({ tone: "error", message: (e as Error).message });
    }
  }
  async function clear() {
    if (!(await confirm({ title: "Clear everything?", body: "This removes your reading list, notes, read marks and drafts from this browser. You can undo it right after, or export a backup first.", confirmLabel: "Clear everything", danger: true }))) return;
    const before = libraryStore.get().library;
    if (await libraryStore.replace(emptyLibrary())) toast({ message: "Everything was cleared.", action: { label: "Undo", run: () => void libraryStore.replace(before) } });
  }

  return (
    <>
      <h3>Storage</h3>
      <p className="hint">Everything you save stays in this browser. Nothing is uploaded. {usage}</p>
      {libraryState === "failed" && <p className="f-warn" role="alert">Your browser is blocking storage, so Facet can&apos;t save here. Private windows often do this. Try a normal window.</p>}
      <div className="f-setting"><div>
        <div className="t">Your data</div>
        <div className="d">{plural(n.saved, "saved story", "saved stories")} · {plural(n.notes, "note")} · {n.read} read · {plural(n.drafts, "draft")}</div>
      </div></div>
      <div className="f-setting">
        <div><div className="t">Back up</div><div className="d">Download a .zip you can restore here or in another browser.</div></div>
        <button type="button" className="f-btn f-btn-secondary f-btn-sm" onClick={exportBackup} disabled={!any}><Download size={14} /> Export</button>
      </div>
      <div className="f-setting">
        <div><div className="t">Restore</div><div className="d">Adds to what&apos;s here. If a note differs, the newer one is kept and the older one goes into its history.</div></div>
        <button type="button" className="f-btn f-btn-secondary f-btn-sm" onClick={() => file.current?.click()} disabled={!ready}><Upload size={14} /> Restore…</button>
        <input ref={file} type="file" accept=".zip,application/zip" hidden aria-label="Backup file" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void restore(f); }} />
      </div>
      {persisted !== null && (
        <div className="f-setting">
          <div>
            <div className="t" id={keepId}>Keep data when space runs low</div>
            <div className="d" id={keepDesc}>Asks the browser not to clear this site&apos;s storage automatically.</div>
          </div>
          <Switch checked={persisted} labelledBy={keepId} describedBy={keepDesc} onChange={async (v) => {
            if (!v) { toast({ message: "Only your browser can turn this off. Clear this site's data in its settings instead." }); return; }
            const ok = await navigator.storage.persist().catch(() => false);
            setPersisted(ok);
            toast({ message: ok ? "Your browser will keep Facet's data." : "Your browser declined. Export a backup now and then to be safe." });
          }} />
        </div>
      )}
      <div className="f-setting">
        <div><div className="t">Clear everything</div><div className="d">Removes your reading list, notes, read marks and drafts.</div></div>
        <button type="button" className="f-btn f-btn-danger f-btn-sm" onClick={clear} disabled={!any}><Trash size={14} /> Clear…</button>
      </div>
    </>
  );
}

function About() {
  return (
    <>
      <h3>About</h3>
      <p className="hint">Promptuary Facet {APP_VERSION}</p>
      <p>Facet is Promptuary&apos;s newsletter: engineering and AI reading worth your time, with the reason to read each piece. Stories are chosen and summarised by AI from sources we picked.</p>
      <p>The name comes from the Promptuary logo, a cube with coloured faces. Each edition shows one more side of the field.</p>
      <p className="f-private"><Lock size={14} /> <span>No accounts and no tracking. Your reading list, notes and drafts stay in this browser.</span></p>
      <p><a className="f-btn f-btn-secondary f-btn-sm" href={HUB_URL} target="_blank" rel="noopener noreferrer">promptuary.in <ExternalLink size={12} /></a></p>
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
    <Dialog open={ui.settings !== null} onClose={() => ui.setSettings(null)} title="Settings" className="f-settings">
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
          {tab === "features" && <Features />}
          {tab === "storage" && <Storage />}
          {tab === "about" && <About />}
          {tab === "versions" && <Versions />}
        </div>
      </div>
    </Dialog>
  );
}
