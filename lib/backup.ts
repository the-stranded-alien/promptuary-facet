import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { z } from "zod";
import { APP_VERSION } from "./releases";
import { cleanWords, ownFacets, type Facet } from "./facets";
import { longDate } from "./format";
import { draftSchema, emptyLibrary, noteSchema, readSchema, savedSchema, type Library, type Note, type Saved } from "./library";

export const BACKUP_VERSION = 1;
const MAX_BYTES = 50 * 1024 * 1024;
const manifestSchema = z.object({ app: z.literal("promptuary-facet"), version: z.number().int().positive(), exportedAt: z.string() });
const librarySchema = z.object({ saved: z.array(savedSchema), notes: z.array(noteSchema), read: z.array(readSchema), drafts: z.array(draftSchema) });

export function listMarkdown(library: Library, saved: Saved[] = Object.values(library.saved), notes: Note[] = Object.values(library.notes)): string {
  const esc = (s: string) => s.replace(/([\\[\]])/g, "\\$1");
  const url = (s: string) => s.replace(/\(/g, "%28").replace(/\)/g, "%29");
  const rows = new Map<string, { ref: Saved | Note; status?: string; note?: string }>();
  for (const s of saved) rows.set(s.id, { ref: s, status: s.status });
  for (const n of notes) rows.set(n.id, { ref: n, status: library.saved[n.id]?.status, note: n.body });
  const body = [...rows.values()].sort((a, b) => b.ref.day.localeCompare(a.ref.day)).map(({ ref, status, note }) => {
    const meta = [ref.day && longDate(ref.day), status && status[0].toUpperCase() + status.slice(1)].filter(Boolean).join(" · ");
    return `## [${esc(ref.title)}](${url(ref.url)})\n\n${meta}${note ? `\n\n${note.trim()}` : ""}`;
  });
  return `# My reading list\n\n${body.join("\n\n")}\n`;
}

/** Facets the reader made, and muted words. Backups from before 1.3 don't have them. */
export interface Mine { own: Facet[]; mute: string[] }

export function makeBackup(library: Library, mine: Mine = { own: [], mute: [] }, now = new Date()): Uint8Array<ArrayBuffer> {
  const lists = { saved: Object.values(library.saved), notes: Object.values(library.notes), read: Object.values(library.read), drafts: Object.values(library.drafts) };
  return zipSync({
    "manifest.json": strToU8(JSON.stringify({ app: "promptuary-facet", version: BACKUP_VERSION, appVersion: APP_VERSION, exportedAt: now.toISOString(), counts: Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, v.length])) }, null, 2)),
    "library.json": strToU8(JSON.stringify(lists, null, 2)),
    "facets.json": strToU8(JSON.stringify(mine, null, 2)),
    "reading-list.md": strToU8(listMarkdown(library)),
  }) as Uint8Array<ArrayBuffer>;
}

/** Reads a backup. Throws an Error with a message for the reader when it can't be used. */
export function readBackup(bytes: Uint8Array): { library: Library; at: string } & Mine {
  const notOurs = "This file isn't a newsletter backup. Choose a .zip made in Settings → Storage.";
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, {
      filter: (f) => {
        if (!["manifest.json", "library.json", "facets.json"].includes(f.name)) return false;
        if (f.originalSize > MAX_BYTES) throw new Error("too big");
        return true;
      },
    });
  } catch {
    throw new Error(notOurs);
  }
  const parse = (name: string): unknown => { try { return JSON.parse(strFromU8(files[name])); } catch { return null; } };
  const manifest = manifestSchema.safeParse(parse("manifest.json"));
  if (!manifest.success) throw new Error(notOurs);
  if (manifest.data.version > BACKUP_VERSION) throw new Error("This backup comes from a newer version. Reload the page to update, then try again.");
  const data = librarySchema.safeParse(parse("library.json"));
  if (!data.success) throw new Error("This backup is damaged, so nothing was imported. Try an earlier one.");
  const out = emptyLibrary();
  for (const s of data.data.saved) out.saved[s.id] = s;
  for (const n of data.data.notes) out.notes[n.id] = n;
  for (const r of data.data.read) out.read[r.id] = r;
  for (const d of data.data.drafts) out.drafts[d.id] = d;
  const mine = (parse("facets.json") ?? {}) as { own?: unknown; mute?: unknown };
  return { library: out, at: manifest.data.exportedAt, own: ownFacets(mine.own), mute: cleanWords(Array.isArray(mine.mute) ? mine.mute.filter((w) => typeof w === "string") : []) };
}

