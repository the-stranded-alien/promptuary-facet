export const PREFS_KEY = "facet-prefs";
export type ThemeChoice = "system" | "light" | "dark";
/** The font stories are set in. The first is the default. Each has a rule in app/globals.css and a file in app/fonts.ts. */
export const FONTS = [
  { id: "newsreader", label: "Newsreader", note: "The default. A serif drawn for reading news on screens." },
  { id: "source-serif", label: "Source Serif", note: "A plainer, sturdier serif." },
  { id: "literata", label: "Literata", note: "A serif made for e-books." },
  { id: "inter", label: "Inter", note: "No serifs, the same as the menus." },
  { id: "atkinson", label: "Atkinson Hyperlegible", note: "Letters that are hard to mix up, for low vision." },
] as const;
export type FontChoice = (typeof FONTS)[number]["id"];
export interface Prefs { theme: ThemeChoice; highContrast: boolean; ai: boolean; font: FontChoice }
export const DEFAULT_PREFS: Prefs = Object.freeze({ theme: "system", highContrast: false, ai: true, font: "newsreader" }) as Prefs;

export function cleanPrefs(raw: unknown): Prefs {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  return { theme: r.theme === "light" || r.theme === "dark" ? r.theme : "system", highContrast: r.highContrast === true, ai: r.ai !== false, font: FONTS.find((f) => f.id === r.font)?.id ?? DEFAULT_PREFS.font };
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
