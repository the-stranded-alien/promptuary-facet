"use client";
// Offline copy, update notice, and the small things this browser remembers.

/** Registers the service worker. `onUpdate` runs when a newer version has taken over this tab. */
export function registerWorker(onUpdate: () => void) {
  if (!("serviceWorker" in navigator)) return;
  if (process.env.NODE_ENV !== "production") {
    // A worker left on this port by a production build would serve old files
    navigator.serviceWorker.getRegistrations().then((all) => all.forEach((r) => r.unregister())).catch(() => {});
    return;
  }
  const first = !navigator.serviceWorker.controller;
  let told = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (first || told) return;
    told = true;
    onUpdate();
  });
  navigator.serviceWorker.register("/sw.js").then((reg) => {
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}

/** True once after an update: this browser last ran an older version. New visitors are not told. */
export function isUpdate(version: string, last: string | null, usedBefore: boolean): boolean {
  return last ? last !== version : usedBefore;
}

/* Names in localStorage never change. The settings are in lib/prefs.ts, the reading list and notes in lib/library.ts. */
export const LAST_VERSION = "facet-last-version", LAST_BACKUP = "facet-last-backup", BACKUP_ASKED = "facet-backup-asked";
export function readSmall(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
export function writeSmall(key: string, value: string) { try { localStorage.setItem(key, value); } catch { /* only the date is lost */ } }
