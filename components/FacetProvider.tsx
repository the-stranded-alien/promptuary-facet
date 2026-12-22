"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { IconStyleContext } from "@/icons";
import { createLibrary, type Library, type LoadState, type SavedStatus, type StoryRef } from "@/lib/library";
import { ALL, FACETS, type Facet } from "@/lib/facets";
import { prefsStore, viewStore, type Prefs } from "@/lib/prefs";
import type { EditionMeta } from "@/lib/schema";
import { PHONE, useMedia } from "./ui";

export const libraryStore = createLibrary();

export interface ToastInput { message: string; action?: { label: string; run: () => void }; tone?: "default" | "error" }
interface Toast extends ToastInput { id: number }
export interface ConfirmInput { title: string; body: string; confirmLabel: string; danger?: boolean }
export type SettingsTab = "appearance" | "facet" | "features" | "storage" | "about" | "versions";

interface FacetContextValue {
  editions: EditionMeta[];
  library: Library;
  libraryState: LoadState;
  prefs: Prefs;
  resolvedTheme: "light" | "dark";
  setPrefs: (patch: Partial<Prefs>) => void;
  /** The facet being read now, the ones to choose from, and how to change it for this tab. */
  facet: Facet;
  facets: Facet[];
  setFacet: (id: string) => void;
  toggleSaved: (ref: StoryRef) => void;
  setStatus: (id: string, status: SavedStatus) => void;
  markRead: (id: string, read?: boolean) => void;
  removeNote: (id: string) => void;
  toast: (t: ToastInput) => void;
  confirm: (c: ConfirmInput) => Promise<boolean>;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  pendingConfirm: (ConfirmInput & { resolve: (ok: boolean) => void }) | null;
  ui: {
    palette: boolean; setPalette: (open: boolean) => void;
    settings: SettingsTab | null; setSettings: (tab: SettingsTab | null) => void;
    shortcuts: boolean; setShortcuts: (open: boolean) => void;
    note: StoryRef | null; setNote: (ref: StoryRef | null) => void;
  };
}

const Ctx = createContext<FacetContextValue | null>(null);
export function useFacet(): FacetContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useFacet must be used inside <FacetProvider>");
  return ctx;
}

export function FacetProvider({ editions, children }: { editions: EditionMeta[]; children: ReactNode }) {
  const { state: libraryState, library } = useSyncExternalStore(libraryStore.subscribe, libraryStore.get, libraryStore.server);
  const prefs = useSyncExternalStore(prefsStore.subscribe, prefsStore.get, prefsStore.server);
  const systemDark = useMedia("(prefers-color-scheme: dark)");
  const resolvedTheme = prefs.theme === "system" ? (systemDark ? "dark" : "light") : prefs.theme;

  const view = useSyncExternalStore(viewStore.subscribe, viewStore.get, viewStore.server);
  const facets = useMemo(() => [...FACETS, ...prefs.own], [prefs.own]);
  const facet = facets.find((f) => f.id === view) ?? facets.find((f) => f.id === prefs.facet) ?? ALL;

  const [palette, setPalette] = useState(false);
  const [settings, setSettings] = useState<SettingsTab | null>(null);
  const [shortcuts, setShortcuts] = useState(false);
  const [note, setNote] = useState<StoryRef | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<FacetContextValue["pendingConfirm"]>(null);
  const toastId = useRef(0);

  // Theme classes live on <html>. An inline script in the layout sets them before paint.
  useEffect(() => {
    const root = document.documentElement;
    const paint = (printing: boolean) => {
      root.classList.add("no-transitions");
      root.classList.toggle("dark", !printing && resolvedTheme === "dark");
      root.classList.toggle("high-contrast", !printing && prefs.highContrast);
      root.style.colorScheme = printing ? "light" : resolvedTheme;
    };
    paint(false);
    const id = requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-transitions")));
    // Paper is always light.
    const before = () => paint(true);
    const after = () => { paint(false); root.classList.remove("no-transitions"); };
    addEventListener("beforeprint", before);
    addEventListener("afterprint", after);
    return () => { cancelAnimationFrame(id); removeEventListener("beforeprint", before); removeEventListener("afterprint", after); };
  }, [resolvedTheme, prefs.highContrast]);

  useEffect(() => { Object.assign(document.documentElement.dataset, { font: prefs.font, size: prefs.size, measure: prefs.measure, leading: prefs.leading }); }, [prefs.font, prefs.size, prefs.measure, prefs.leading]);

  // The page was built showing every story. The layout hides it until the reader's own facet is in place.
  useEffect(() => { if (prefs === prefsStore.get() && facet.id === viewStore.wanted()) delete document.documentElement.dataset.wait; }, [facet, prefs]);

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((t: ToastInput) => {
    const id = ++toastId.current;
    setToasts((list) => [...list.slice(-2), { ...t, id }]);
    setTimeout(() => dismissToast(id), t.action ? 8000 : 4000);
  }, [dismissToast]);
  const confirm = useCallback((c: ConfirmInput) => new Promise<boolean>((resolve) => {
    setPendingConfirm({ ...c, resolve: (ok) => { setPendingConfirm(null); resolve(ok); } });
  }), []);

  useEffect(() => {
    libraryStore.onError(() => toast({ tone: "error", message: "Your browser didn't save that. Storage may be full or blocked; export a backup from Settings → Storage." }));
  }, [toast]);

  const actions = useMemo(() => {
    const lib = () => libraryStore.get().library;
    return {
      toggleSaved(ref: StoryRef) {
        const was = lib().saved[ref.id];
        if (was) {
          void libraryStore.remove("saved", ref.id);
          toast({ message: `“${ref.title}” removed from your reading list.`, action: { label: "Undo", run: () => void libraryStore.put("saved", was) } });
        } else {
          const first = !Object.keys(lib().saved).length && matchMedia(PHONE).matches;
          void libraryStore.put("saved", { id: ref.id, day: ref.day, title: ref.title, url: ref.url, status: "unread", savedAt: Date.now() });
          toast({ message: first ? "Saved to your reading list. Swiping a story to the left does the same." : "Saved to your reading list." });
        }
      },
      setStatus(id: string, status: SavedStatus) {
        const was = lib().saved[id];
        if (!was || was.status === status) return;
        void libraryStore.put("saved", { ...was, status });
        const said = { unread: "moved back to unread", read: "marked as read", archived: "archived" }[status];
        toast({ message: `“${was.title}” ${said}.`, action: { label: "Undo", run: () => void libraryStore.put("saved", was) } });
      },
      markRead(id: string, read = true) {
        if (!read) { void libraryStore.remove("read", id); return; }
        if (!lib().read[id]) void libraryStore.put("read", { id, at: Date.now() });
        const s = lib().saved[id];
        if (s?.status === "unread") void libraryStore.put("saved", { ...s, status: "read" });
      },
      removeNote(id: string) {
        const was = lib().notes[id];
        if (!was) return;
        void libraryStore.remove("notes", id);
        toast({ message: `Your note on “${was.title}” was deleted.`, action: { label: "Undo", run: () => void libraryStore.put("notes", was) } });
      },
    };
  }, [toast]);

  const value: FacetContextValue = {
    editions, library, libraryState, prefs, resolvedTheme, setPrefs: prefsStore.set, facet, facets, setFacet: viewStore.set, ...actions,
    toast, confirm, toasts, dismissToast, pendingConfirm,
    ui: { palette, setPalette, settings, setSettings, shortcuts, setShortcuts, note, setNote },
  };
  return (
    <Ctx.Provider value={value}>
      <IconStyleContext.Provider value="outline">{children}</IconStyleContext.Provider>
    </Ctx.Provider>
  );
}
