import { ALL, cleanWords, FACETS, ownFacets, type Facet } from "./facets";
import type { PaperId } from "./print";
import { THEMES, themeOf, type Theme, type ThemeId } from "./themes";

export const PREFS_KEY = "facet-prefs";
/** One theme, or the day and night ones by the device's setting or by the clock. */
export type ThemeChoice = "system" | "time" | ThemeId;
/** Hours, on the reader's own clock. */
export const DAY_STARTS = 7;
export const DAY_ENDS = 19;
export const isNight = (hour: number) => hour < DAY_STARTS || hour >= DAY_ENDS;
export const pickTheme = (p: Pick<Prefs, "theme" | "day" | "night">, deviceDark: boolean, night: boolean): Theme =>
  themeOf(p.theme === "system" ? (deviceDark ? p.night : p.day) : p.theme === "time" ? (night ? p.night : p.day) : p.theme);
/** The font stories are set in. The first is the default. Each has a rule in app/globals.css and a file in app/fonts.ts. */
export const FONTS = [
  { id: "newsreader", label: "Newsreader", note: "The default. A serif drawn for reading news on screens." },
  { id: "source-serif", label: "Source Serif", note: "A plainer, sturdier serif." },
  { id: "literata", label: "Literata", note: "A serif made for e-books." },
  { id: "inter", label: "Inter", note: "No serifs, the same as the menus." },
  { id: "atkinson", label: "Atkinson Hyperlegible", note: "Letters that are hard to mix up, for low vision." },
] as const;
export type FontChoice = (typeof FONTS)[number]["id"];
/** How stories read. Each choice but the middle one has a rule in app/globals.css. */
export const SIZES = [{ id: "small", label: "Small" }, { id: "standard", label: "Standard" }, { id: "large", label: "Large" }, { id: "largest", label: "Largest" }] as const;
export const MEASURES = [{ id: "narrow", label: "Narrow" }, { id: "standard", label: "Standard" }, { id: "wide", label: "Wide" }] as const;
export const LEADINGS = [{ id: "tight", label: "Tight" }, { id: "standard", label: "Standard" }, { id: "loose", label: "Loose" }] as const;
export const READING = { size: SIZES, measure: MEASURES, leading: LEADINGS } as const;
type Reading = { [K in keyof typeof READING]: (typeof READING)[K][number]["id"] };
/** How the reader prints. What is missing follows the country, the theme or the default. */
export interface PrintPrefs { style?: "magazine" | "compact"; paper?: PaperId; bw?: boolean; pictures?: boolean; codes?: boolean }
export interface Prefs extends Reading {
  print: PrintPrefs;
  theme: ThemeChoice; day: ThemeId; night: ThemeId; ai: boolean;
  /** Follows the device until the reader chooses. */
  contrast: "device" | "on" | "off";
  font: FontChoice;
  /** The facet every edition opens in. */
  facet: string;
  /** Facets the reader made. */
  own: Facet[];
  /** Stories with these words are hidden in every facet. */
  mute: string[];
}
export const DEFAULT_PREFS: Prefs = Object.freeze({ theme: "system", day: "light", night: "dark", contrast: "device", ai: true, font: "newsreader", size: "standard", measure: "standard", leading: "standard", facet: ALL.id, own: [], mute: [], print: {} }) as Prefs;

export function cleanPrefs(raw: unknown): Prefs {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const own = ownFacets(r.own);
  const reading = Object.fromEntries(Object.entries(READING).map(([k, list]) => [k, list.find((o) => o.id === r[k])?.id ?? "standard"])) as Reading;
  return {
    theme: r.theme === "time" ? "time" : THEMES.find((t) => t.id === r.theme)?.id ?? "system",
    day: THEMES.find((t) => !t.dark && t.id === r.day)?.id ?? "light", night: THEMES.find((t) => t.dark && t.id === r.night)?.id ?? "dark",
    // Up to 1.7 this was highContrast, and false also meant "never chosen".
    contrast: r.contrast === "on" || r.contrast === "off" ? r.contrast : r.highContrast === true ? "on" : "device", ai: r.ai !== false, font: FONTS.find((f) => f.id === r.font)?.id ?? DEFAULT_PREFS.font, ...reading,
    facet: [...FACETS, ...own].find((f) => f.id === r.facet)?.id ?? ALL.id, own, mute: cleanWords(Array.isArray(r.mute) ? r.mute.filter((w) => typeof w === "string") : []), print: cleanPrint(r.print),
  };
}
function cleanPrint(raw: unknown): PrintPrefs {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const yes = Object.fromEntries((["bw", "pictures", "codes"] as const).flatMap((k) => (typeof r[k] === "boolean" ? [[k, r[k]]] : [])));
  return { ...yes, ...(r.style === "magazine" || r.style === "compact" ? { style: r.style } : {}), ...(r.paper === "a4" || r.paper === "letter" ? { paper: r.paper } : {}) };
}

const listeners = new Set<() => void>();
let value = DEFAULT_PREFS;
let started = false;

function read() {
  try { value = cleanPrefs(JSON.parse(localStorage.getItem(PREFS_KEY) ?? "null")); } catch { /* storage blocked: keep what we have */ }
}

export const prefsStore = {
  get(): Prefs {
    if (!started && typeof window !== "undefined") {
      started = true;
      read();
      window.addEventListener("storage", (e) => { if (e.key === PREFS_KEY) { read(); listeners.forEach((l) => l()); } });
    }
    return value;
  },
  server: () => DEFAULT_PREFS,
  set(patch: Partial<Prefs>) {
    value = { ...prefsStore.get(), ...patch };
    listeners.forEach((l) => l());
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(value)); } catch { /* applies until the tab closes */ }
  },
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
};

/**
 * The facet being read right now. It starts as the one in the link, then the one last used in this tab, then the
 * default. null until the browser has looked, so the first render matches the page as it was built.
 */
export const VIEW_KEY = "facet-view";
let view: string | null = null;
let looked = false;
const viewers = new Set<() => void>();
const exists = (id: string | null) => id !== null && [...FACETS, ...prefsStore.get().own].some((f) => f.id === id);
const linked = () => { const id = new URLSearchParams(location.search).get("facet"); return exists(id) ? id : null; };
export const viewStore = {
  get(): string | null {
    if (!looked && typeof window !== "undefined") {
      looked = true;
      try { view = linked() ?? sessionStorage.getItem(VIEW_KEY); } catch { view = linked(); }
    }
    return view;
  },
  server: () => null,
  set(id: string | null) {
    looked = true;
    view = id;
    viewers.forEach((l) => l());
    try { if (id === null) sessionStorage.removeItem(VIEW_KEY); else sessionStorage.setItem(VIEW_KEY, id); } catch { /* lasts until the page is left */ }
  },
  /** What should be showing, once a facet that no longer exists is ruled out. */
  wanted: () => { const id = viewStore.get(); return exists(id) ? id : prefsStore.get().facet; },
  /** A link to a facet that was followed without reloading. */
  follow() { const id = linked(); if (id && id !== viewStore.get()) viewStore.set(id); },
  subscribe(l: () => void) { viewers.add(l); return () => { viewers.delete(l); }; },
};
