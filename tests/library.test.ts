import "fake-indexeddb/auto";
import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { listMarkdown, makeBackup, readBackup } from "@/lib/backup";
import { blankDraft, draftToEdition, editionToDraft, guessFromUrl } from "@/lib/draft";
import { createLibrary, emptyLibrary, mergeLibrary, snapshot, type Library, type Note, type Saved } from "@/lib/library";
import { checkEdition } from "@/lib/schema";

const ref = (id: string) => ({ id, day: "2026-01-01", title: `T ${id}`, url: "https://example.com/" });
const saved = (id: string, savedAt = 1): Saved => ({ ...ref(id), status: "unread", savedAt });
const note = (id: string, body: string, updatedAt = 1): Note => ({ ...ref(id), body, updatedAt, history: [] });
const lib = (p: Partial<Library>): Library => ({ ...emptyLibrary(), ...p });
let n = 0;
async function opened(name = `t${n++}`) {
  const l = createLibrary(name);
  l.subscribe(() => {});
  await l.settled();
  return { l, name };
}

describe("the store", () => {
  it("keeps data after reopening", async () => {
    const { l, name } = await opened();
    expect(l.get().state).toBe("ready");
    expect(await l.put("saved", saved("a"))).toBe(true);
    await l.put("notes", note("b", "hi"));
    await l.remove("saved", "a");
    const again = (await opened(name)).l;
    expect(again.get().library.saved).toEqual({});
    expect(again.get().library.notes.b.body).toBe("hi");
  });
  it("doesn't lose a change made while it's still loading", async () => {
    const l = createLibrary(`t${n++}`);
    l.subscribe(() => {});
    const done = l.put("saved", saved("early"));
    await done;
    await l.settled();
    expect(l.get().library.saved.early).toBeTruthy();
  });
  it("lets two tabs change different records", async () => {
    const { l: a, name } = await opened();
    const { l: b } = await opened(name);
    await Promise.all([a.put("saved", saved("a")), b.put("saved", saved("b"))]);
    expect(Object.keys((await opened(name)).l.get().library.saved).sort()).toEqual(["a", "b"]);
  });
  it("replace makes it match exactly, and can be undone", async () => {
    const { l, name } = await opened();
    await l.put("saved", saved("a"));
    const before = l.get().library;
    await l.replace(emptyLibrary());
    expect(l.get().library.saved).toEqual({});
    await l.replace(before);
    expect((await opened(name)).l.get().library.saved.a).toBeTruthy();
  });
});

describe("notes", () => {
  it("snapshots the old text once and caps history", () => {
    let x = note("a", "v0");
    for (let i = 1; i <= 40; i++) x = { ...snapshot(x, i), body: `v${i}` };
    expect(x.history).toHaveLength(30);
    expect(x.history[0].body).toBe("v39");
    const same = { ...x, body: "v39" };
    expect(snapshot(same, 1)).toBe(same);
  });
});

describe("merging a backup", () => {
  it("never loses text: the older note joins the history", () => {
    const m = mergeLibrary(lib({ notes: { a: note("a", "mine", 5) }, saved: { a: saved("a") } }), lib({ notes: { a: note("a", "theirs", 9) }, saved: { b: saved("b") } }));
    expect(m.notes.a.body).toBe("theirs");
    expect(m.notes.a.history.map((h) => h.body)).toEqual(["mine"]);
    expect(Object.keys(m.saved)).toEqual(["a", "b"]);
  });
});

describe("backups", () => {
  const full = lib({ saved: { a: saved("a") }, notes: { a: note("a", "my note") }, read: { a: { id: "a", at: 3 } }, drafts: { d: { ...blankDraft("2026-01-01"), id: "d" } } });
  const zip = (m: unknown, l: unknown) => zipSync({ "manifest.json": strToU8(JSON.stringify(m)), "library.json": strToU8(JSON.stringify(l)) });
  const manifest = { app: "promptuary-facet", version: 1, exportedAt: "x" };
  it("round-trips, with facets the reader made", () => {
    const own = [{ id: "my-db", name: "Databases", about: "A view you made.", topics: ["databases"], sort: "depth" as const }];
    expect(readBackup(makeBackup(full, { own, mute: ["crypto"] }, new Date("2026-12-23T10:00:00Z")))).toEqual({ at: "2026-12-23T10:00:00.000Z", library: full, own, mute: ["crypto"] });
  });
  it("opens one from before facets existed", () => expect(readBackup(zip(manifest, { saved: [saved("a")], notes: [], read: [], drafts: [] }))).toMatchObject({ library: { saved: { a: saved("a") } }, own: [], mute: [] }));
  it("explains what's wrong", () => {
    expect(() => readBackup(strToU8("nope"))).toThrow(/isn't a newsletter backup/);
    expect(() => readBackup(zip({ app: "other" }, {}))).toThrow(/isn't a newsletter backup/);
    expect(() => readBackup(zip({ ...manifest, version: 9 }, {}))).toThrow(/newer version/);
    expect(() => readBackup(zip(manifest, { saved: 1 }))).toThrow(/damaged/);
    expect(() => readBackup(zip(manifest, { saved: [{ ...saved("a"), url: "javascript:alert(1)" }], notes: [], read: [], drafts: [] }))).toThrow(/damaged/);
  });
  it("exports one Markdown entry per story", () => {
    const md = listMarkdown(full);
    expect(md.match(/^## /gm)).toHaveLength(1);
    expect(md).toContain("my note");
  });
});

describe("drafts", () => {
  it("round-trip an edition", () => {
    const { edition } = checkEdition({ date: "2026-01-01", title: "T", intro: "I", stories: [{ id: "a", title: "A", url: "https://a.com", authors: ["X", "Y"], source: "hn", type: "news", topic: "ai", whyRead: "W", summary: "S", scores: { interest: 7, depth: 3 }, discussionUrl: "https://b.com", importance: 7.5, tags: ["security"], plain: { title: "P", whyRead: "Q" } }] });
    expect(checkEdition(draftToEdition(editionToDraft(edition!))).edition).toEqual(edition);
  });
  it("reports what a blank draft still needs", () => expect(checkEdition(draftToEdition(blankDraft("2026-01-01"))).issues.length).toBeGreaterThan(2));
  it("guesses from a link", () => {
    expect(guessFromUrl("https://github.com/duckdb/duckdb")).toEqual({ source: "github", type: "tool", title: "duckdb" });
    expect(guessFromUrl("not a link")).toEqual({});
  });
});
