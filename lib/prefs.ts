export const PREFS_KEY = "facet-prefs";
export type ThemeChoice = "system" | "light" | "dark";
export interface Prefs { theme: ThemeChoice; highContrast: boolean; ai: boolean }
export const DEFAULT_PREFS: Prefs = Object.freeze({ theme: "system", highContrast: false, ai: true }) as Prefs;

export function cleanPrefs(raw: unknown): Prefs {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  return { theme: r.theme === "light" || r.theme === "dark" ? r.theme : "system", highContrast: r.highContrast === true, ai: r.ai !== false };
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
