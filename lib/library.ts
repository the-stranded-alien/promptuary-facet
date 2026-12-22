/**
 * The reader's own data: saved stories, notes, read marks and Compose drafts.
 * Kept in this browser's IndexedDB only. Nothing is uploaded.
 *
 * Each record is stored on its own, so two open tabs can't overwrite each
 * other's changes. Change a record's shape only with a DB_VERSION bump, a step
 * in upgrade() and a test.
 */
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { z } from "zod";

export const DB_NAME = "facet";
export const DB_VERSION = 1;
export const MAX_HISTORY = 30;

const id = z.string().min(1).max(200);
/** A copy of the story's title and link, so the reading list works even if an edition changes. */
const refShape = { id, day: z.string().max(10), title: z.string().max(1000), url: z.string().max(4000).refine((u) => /^https?:\/\//i.test(u)) };
export const savedSchema = z.object({ ...refShape, status: z.enum(["unread", "read", "archived"]), savedAt: z.number() });
export const noteSchema = z.object({ ...refShape, body: z.string(), updatedAt: z.number(), history: z.array(z.object({ body: z.string(), at: z.number() })).max(MAX_HISTORY).default([]) });
export const readSchema = z.object({ id, at: z.number() });
/** Drafts keep raw form values, which may not be valid yet. */
export const draftStorySchema = z.object({
  key: z.string(), title: z.string(), url: z.string(), authors: z.string(), source: z.string(), type: z.string(), topic: z.string(),
  whyRead: z.string(), summary: z.string(), interest: z.string(), depth: z.string(), novelty: z.string(), utility: z.string(), discussionUrl: z.string(),
  id: z.string(), art: z.string().optional(),
  /** What Compose doesn't edit, such as importance and the plain-language version, kept so exporting an edition doesn't lose it. */
  extra: z.record(z.string(), z.unknown()).optional(),
});
export const draftSchema = z.object({ id, date: z.string(), title: z.string(), intro: z.string(), stories: z.array(draftStorySchema), updatedAt: z.number() });

export interface StoryRef { id: string; day: string; title: string; url: string }
export type Saved = z.infer<typeof savedSchema>;
export type SavedStatus = Saved["status"];
export type Note = z.infer<typeof noteSchema>;
export type ReadMark = z.infer<typeof readSchema>;
export type DraftStory = z.infer<typeof draftStorySchema>;
export type Draft = z.infer<typeof draftSchema>;

interface Records { saved: Saved; notes: Note; read: ReadMark; drafts: Draft }
export type StoreName = keyof Records;
export const STORES: StoreName[] = ["saved", "notes", "read", "drafts"];
export type Library = { [K in StoreName]: Record<string, Records[K]> };

interface Schema extends DBSchema {
  saved: { key: string; value: Saved };
  notes: { key: string; value: Note };
  read: { key: string; value: ReadMark };
  drafts: { key: string; value: Draft };
}

export const emptyLibrary = (): Library => ({ saved: {}, notes: {}, read: {}, drafts: {} });

/* ── Pure rules (tested) ─────────────────────────────────────────────── */

/** Starts an editing session: the text being replaced goes into the note's history. */
export function snapshot(note: Note, now: number): Note {
  if (!note.body.trim() || note.history[0]?.body === note.body) return note;
  return { ...note, history: [{ body: note.body, at: note.updatedAt || now }, ...note.history].slice(0, MAX_HISTORY) };
}

/** Restoring a backup never deletes: the newer of two copies wins, and an older note joins the history. */
export function mergeLibrary(current: Library, incoming: Library): Library {
  const out: Library = { saved: { ...current.saved }, notes: { ...current.notes }, read: { ...current.read }, drafts: { ...current.drafts } };
  for (const s of Object.values(incoming.saved)) if (!out.saved[s.id] || s.savedAt > out.saved[s.id].savedAt) out.saved[s.id] = s;
  for (const r of Object.values(incoming.read)) if (!out.read[r.id]) out.read[r.id] = r;
  for (const d of Object.values(incoming.drafts)) if (!out.drafts[d.id] || d.updatedAt > out.drafts[d.id].updatedAt) out.drafts[d.id] = d;
  for (const n of Object.values(incoming.notes)) {
    const mine = out.notes[n.id];
    if (!mine) { out.notes[n.id] = n; continue; }
    const [win, lose] = n.updatedAt > mine.updatedAt ? [n, mine] : [mine, n];
    const seen = new Set([win.body]);
    const history = [...win.history, { body: lose.body, at: lose.updatedAt }, ...lose.history]
      .sort((a, b) => b.at - a.at)
      .filter((h) => h.body.trim() && !seen.has(h.body) && seen.add(h.body))
      .slice(0, MAX_HISTORY);
    out.notes[n.id] = { ...win, history };
  }
  return out;
}

/* ── The live store ──────────────────────────────────────────────────── */

export type LoadState = "loading" | "ready" | "failed";
export interface Snapshot { state: LoadState; library: Library }
const SERVER: Snapshot = Object.freeze({ state: "loading", library: emptyLibrary() }) as Snapshot;

type Change = { [K in StoreName]: { store: K; id: string; value: Records[K] | null } }[StoreName];

function apply(from: Library, changes: Change[]): Library {
  const library = { ...from };
  for (const c of changes) {
    const table = { ...library[c.store] } as Record<string, unknown>;
    if (c.value) table[c.id] = c.value; else delete table[c.id];
    (library as Record<string, unknown>)[c.store] = table;
  }
  return library;
}

export function createLibrary(name = DB_NAME) {
  let snap: Snapshot = SERVER;
  let db: Promise<IDBPDatabase<Schema>> | null = null;
  let channel: BroadcastChannel | null = null;
  let onError: () => void = () => {};
  let queue: Promise<unknown> = Promise.resolve();
  const pending = new Set<Change[]>();
  const listeners = new Set<() => void>();
  const emit = (next: Snapshot) => { snap = next; listeners.forEach((l) => l()); };

  const open = () => (db ??= openDB<Schema>(name, DB_VERSION, {
    upgrade(d, from) {
      if (from < 1) for (const s of STORES) d.createObjectStore(s, { keyPath: "id" });
    },
    // Another tab has a newer Facet that needs to upgrade the database: let it.
    blocking(_c, _b, event) { (event.target as IDBDatabase).close(); db = null; },
    terminated() { db = null; },
  }).catch((e) => { db = null; throw e; }));

  async function load() {
    try {
      const d = await open();
      const library = emptyLibrary();
      for (const s of STORES) for (const r of await d.getAll(s)) (library[s] as Record<string, unknown>)[r.id] = r;
      // Changes made while this was reading aren't in the database yet: keep showing them.
      emit({ state: "ready", library: [...pending].reduce(apply, library) });
    } catch {
      emit({ ...snap, state: "failed" });
    }
  }

  function start() {
    if (channel || typeof indexedDB === "undefined") return;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(name);
      // Reload after our own pending writes, so a slow save here isn't hidden by an older read.
      channel.onmessage = () => { queue = queue.then(load); };
    }
    queue = queue.then(load);
  }

  /** Applies changes at once on screen, then saves them together. Resolves false if the browser refused. */
  function write(changes: Change[]): Promise<boolean> {
    if (!changes.length) return Promise.resolve(true);
    emit({ ...snap, library: apply(snap.library, changes) });
    pending.add(changes);
    const job = queue.then(async () => {
      try {
        const tx = (await open()).transaction(STORES, "readwrite");
        for (const c of changes) {
          const s = tx.objectStore(c.store);
          if (c.value) void s.put(c.value as never).catch(() => undefined); else void s.delete(c.id).catch(() => undefined);
        }
        // Don't wait for the automatic commit: the page may be closing.
        tx.commit();
        await tx.done;
        channel?.postMessage("changed");
        return true;
      } catch {
        onError();
        return false;
      } finally {
        pending.delete(changes);
      }
    });
    queue = job;
    return job;
  }

  function put<K extends StoreName>(store: K, value: Records[K]) { return write([{ store, id: value.id, value } as Change]); }
  function remove(store: StoreName, key: string) { return write([{ store, id: key, value: null } as Change]); }

  /** Makes the stored library exactly `next` (restore, clear, and undoing either). */
  function replace(next: Library) {
    const changes: Change[] = [];
    for (const s of STORES) {
      for (const key of Object.keys(snap.library[s])) if (!next[s][key]) changes.push({ store: s, id: key, value: null } as Change);
      for (const [key, value] of Object.entries(next[s])) if (snap.library[s][key] !== value) changes.push({ store: s, id: key, value } as Change);
    }
    return write(changes);
  }

  return {
    get: () => snap,
    server: () => SERVER,
    subscribe(l: () => void) { start(); listeners.add(l); return () => { listeners.delete(l); }; },
    onError(fn: () => void) { onError = fn; },
    settled: () => queue,
    put, remove, replace,
  };
}
