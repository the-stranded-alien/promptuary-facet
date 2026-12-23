"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Newspaper, X } from "@/icons";
import { PREFS_KEY } from "@/lib/prefs";
import { BACKUP_ASKED, LAST_BACKUP, LAST_VERSION, isUpdate, readSmall, registerWorker, writeSmall } from "@/lib/pwa";
import { APP_VERSION, RELEASES } from "@/lib/releases";
import { useFacet } from "./FacetProvider";

const MONTH = 30 * 24 * 60 * 60 * 1000;

/** What the newsletter says by itself: a new version of the app, and a backup once a month for people who write notes. */
export function Notices() {
  const { toast, ui, library } = useFacet();
  const { setSettings } = ui;
  useEffect(() => {
    registerWorker(() => toast({ key: "update", sticky: true, message: "A new version of the newsletter is ready.", action: { label: "Reload", run: () => location.reload() } }));
  }, [toast]);

  const worthKeeping = Object.keys(library.notes).length > 0 || Object.keys(library.saved).length >= 5;
  useEffect(() => {
    if (!worthKeeping) return;
    const last = Math.max(Date.parse(readSmall(LAST_BACKUP) ?? "") || 0, Date.parse(readSmall(BACKUP_ASKED) ?? "") || 0);
    if (Date.now() - last < MONTH) return;
    writeSmall(BACKUP_ASKED, new Date().toISOString());
    // The first time only starts the month
    if (last) toast({ key: "backup", sticky: true, message: "It’s been a month since you backed up your reading list and notes.", action: { label: "Open Storage", run: () => setSettings("storage") } });
  }, [worthKeeping, toast, setSettings]);
  return null;
}

// Read as this file loads, before anything is saved. Versions before 2.1 didn't save theirs, so people who have settings have used an older one.
const updated = typeof window !== "undefined" && isUpdate(APP_VERSION, readSmall(LAST_VERSION), readSmall(PREFS_KEY) !== null);

/** One quiet card, the first time the newsletter opens after an update. */
export function WhatsNew() {
  const { ui } = useFacet();
  const show = useSyncExternalStore(() => () => {}, () => updated, () => false);
  const [closed, setClosed] = useState(false);
  useEffect(() => { if (readSmall(LAST_VERSION) !== APP_VERSION) writeSmall(LAST_VERSION, APP_VERSION); }, []);
  if (!show || closed) return null;
  const release = RELEASES[0];
  return (
    <aside className="f-whats-new" aria-labelledby="whats-new">
      <div className="f-whats-new-head">
        <Newspaper size={18} />
        <h2 id="whats-new">What’s new in {release.version}</h2>
        <button type="button" className="pr-icon-btn" aria-label="Close" data-tooltip="Close" data-tooltip-align="end" onClick={() => setClosed(true)}><X size={14} /></button>
      </div>
      <ul>{release.notes.map((n) => <li key={n}>{n}</li>)}</ul>
      <button type="button" className="f-btn f-btn-secondary f-btn-sm" onClick={() => { setClosed(true); ui.setSettings("versions"); }}>See all versions</button>
    </aside>
  );
}
