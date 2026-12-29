import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { parseEditions, parseStats } from "@/lib/load";
import { FACETS, hasWord, inFacet, fromStory, storiesIn, type Facet } from "@/lib/facets";
import { importanceOf, overall, rank } from "@/lib/rank";
import { related } from "@/lib/related";
import { searchDocs, toDocs } from "@/lib/search";
import { shareName } from "@/lib/share";
import { checkEdition, isDay } from "@/lib/schema";
import { editionJsonLd, editionMarkdown, llmsTxt, rss, storyJsonLd } from "@/lib/feeds";
import { editionEmailHtml, editionEmailText, UNSUBSCRIBE_TAG } from "@/lib/email";
import { addDays, addMonths, monthWeeks } from "@/lib/format";
import { cleanPrefs } from "@/lib/prefs";
import { slugify } from "@/lib/format";
import { ARTS, artFor, draw, paintOrder, type Box } from "@/lib/art";
import { draftToEdition, editionToDraft } from "@/lib/draft";

const dir = "content/editions/";
const files = fs.readdirSync(dir).map((name) => ({ name, text: fs.readFileSync(dir + name, "utf8") }));
const story = (id: string, over = {}) => ({ id, title: `Title ${id}`, url: "https://example.com/a", authors: ["A"], source: "blogs", type: "news", topic: "ai", whyRead: "Because.", scores: { interest: 5 }, ...over });
const file = (date: string, stories: unknown[], over = {}) => ({ name: `${date}.json`, text: JSON.stringify({ date, title: "T", stories, ...over }) });

describe("the published editions", () => {
  it("are all valid, newest first, numbered from the oldest", () => {
    const all = parseEditions(files);
    expect(all.length).toBeGreaterThan(0);
    expect(all.at(-1)!.number).toBe(1);
    expect(all[0].number).toBe(all.length);
  });
  it("have valid stats", () => expect(() => parseStats(fs.readFileSync("content/stats.jsonl", "utf8"))).not.toThrow());
});

describe("validation", () => {
  it("names the file and the problem", () => {
    expect(() => parseEditions([{ name: "2026-01-01.json", text: "{" }])).toThrow(/2026-01-01\.json: not valid JSON/);
    expect(() => parseEditions([{ ...file("2026-01-01", [story("a")]), name: "x.json" }])).toThrow(/must match its date/);
    expect(() => parseEditions([file("2026-01-01", [story("a", { url: "javascript:alert(1)" })])])).toThrow(/Story 1, link/);
  });
  it("rejects a story id used in two editions, or twice in one", () => {
    expect(() => parseEditions([file("2026-01-01", [story("a")]), file("2026-01-02", [story("a")])])).toThrow(/already used in 2026-01-01/);
    expect(checkEdition(JSON.parse(file("2026-01-01", [story("a"), story("a")]).text)).edition).toBeNull();
  });
  it("only accepts real dates", () => {
    expect(isDay("2026-02-28")).toBe(true);
    expect(isDay("2026-02-31")).toBe(false);
  });
  it("points at a bad stats line", () => expect(() => parseStats('{"date":"2026-01-01","inputTokens":1,"outputTokens":1,"costUsd":0}\n{"date":"x"}')).toThrow(/line 2/));
});

describe("ranking", () => {
  it("doesn't punish missing scores", () => {
    expect(overall({ interest: 8 })).toBe(8);
    expect(overall({ interest: 10, depth: 5, utility: 5, novelty: 5 })).toBe(7);
  });
  it("sorts by any score and leaves the input alone", () => {
    const [e] = parseEditions([file("2026-01-01", [story("a"), story("b", { scores: { interest: 9 } }), story("c", { scores: { interest: 1, depth: 9 } })])]);
    expect(rank(e.stories).map((s) => s.id)).toEqual(["b", "a", "c"]);
    expect(rank(e.stories, "depth")[0].id).toBe("c");
    expect(e.stories[0].id).toBe("a");
  });
});

describe("importance", () => {
  const usual = { impact: 6, also: 0, original: true, age: 3 };
  it("rises with impact, discussion, other reports, the original and freshness, within 0 to 10", () => {
    const base = importanceOf(usual);
    for (const more of [{ impact: 8 }, { points: 300 }, { also: 2 }]) expect(importanceOf({ ...usual, ...more })).toBeGreaterThan(base);
    for (const less of [{ original: false }, { age: 30 }]) expect(importanceOf({ ...usual, ...less })).toBeLessThan(base);
    // Something to use or learn from beats much-discussed news of the same weight.
    expect(importanceOf({ ...usual, type: "release" })).toBeGreaterThan(importanceOf({ ...usual, points: 600, type: "news" }));
    expect(importanceOf({ impact: 1, also: 0, original: false, age: 99, type: "news" })).toBeGreaterThanOrEqual(1);
    expect(importanceOf({ impact: 10, points: 9000, also: 9, original: true, age: 0 })).toBe(10);
  });
  it("puts a big event above a well-written small one", () => {
    expect(importanceOf({ impact: 9, points: 600, also: 2, original: true, age: 5 })).toBeGreaterThan(importanceOf({ impact: 5, points: 30, also: 0, original: true, age: 5 }) + 2);
  });
  it("can be read without, for older editions", () => {
    const [e] = parseEditions([file("2026-01-01", [story("old", { scores: { interest: 9 } }), story("new", { importance: 7 })])]);
    expect(rank(e.stories).map((s) => s.id)).toEqual(["new", "old"]);
  });
  it("sorts by date too, with undated stories last", () => {
    const [e] = parseEditions([file("2026-01-01", [story("a"), story("b", { published: "2026-01-01T03:00:00Z" }), story("c", { published: "2026-01-01T09:00:00Z" })])]);
    expect(rank(e.stories, "newest").map((s) => s.id)).toEqual(["c", "b", "a"]);
  });
});

describe("facets", () => {
  const [e] = parseEditions([file("2026-01-01", [
    story("model", { type: "release", title: "A model from Acme" }), story("paper", { type: "research", topic: "databases", scores: { interest: 5, depth: 6 } }), story("deep", { type: "deep_dive", topic: "systems", scores: { interest: 1, depth: 9 } }),
    story("hole", { type: "news", topic: "tools", tags: ["security"], plain: { title: "Update your browser", whyRead: "It's quick." } }),
  ])]);
  const ids = (f: Partial<Facet>) => storiesIn(e.stories, { id: "my-x", name: "X", about: "", sort: "importance", ...f }).map((s) => s.id).sort();
  const built = (id: string) => storiesIn(e.stories, FACETS.find((f) => f.id === id)!);
  it("sort stories into the built-in ones", () => {
    expect(built("all")).toHaveLength(4);
    expect(built("frontier").map((s) => s.id)).toEqual(["model"]);
    expect(built("toolbox").map((s) => s.id)).toEqual(["model"]);
    expect(built("deep-end").map((s) => s.id)).toEqual(["deep", "paper"]);
    expect(built("on-call").map((s) => s.id)).toEqual(["hole"]);
  });
  it("show the plain words in Plain English, and leave the story alone", () => {
    expect(built("plain-english")).toMatchObject([{ id: "hole", title: "Update your browser", summary: undefined }]);
    expect(e.stories[3].title).toBe("Title hole");
  });
  it("need a match in every group, and any one within a group", () => {
    expect(ids({ topics: ["ai", "databases"] })).toEqual(["model", "paper"]);
    expect(ids({ topics: ["ai", "databases"], kinds: ["research", "security"] })).toEqual(["paper"]);
    expect(ids({ topics: ["systems"], always: ["acme"] })).toEqual(["deep", "model"]);
    expect(ids({ always: ["acme"] })).toEqual(["model"]);
    expect(ids({ always: ["acme"], never: ["Acme"] })).toEqual([]);
    expect(inFacet(fromStory(e.stories[0]), { ...FACETS[0], never: ["cme"] })).toBe(true);
  });
  it("match whole words, plurals and accents", () => {
    expect(hasWord("He said it", ["ai"])).toBe(false);
    expect(hasWord("Coding agents, at last", ["agent"])).toBe(true);
    expect(hasWord("A résumé of C++ news", ["resume"])).toBe(true);
    expect(hasWord("A résumé of C++ news", ["c++"])).toBe(true);
    expect(hasWord("anything", [])).toBe(false);
  });
  it("have their own feeds, with only their stories and links back to the facet", () => {
    const x = rss([e], FACETS[2]);
    expect(x).toContain("Update your browser");
    expect(x).toContain("https://news.promptuary.in/2026-01-01/?facet=plain-english");
    expect(x).not.toContain("Acme");
    expect(rss([e], { ...FACETS[1], topics: ["engineering"] })).not.toContain("<item>");
  });
});

describe("search", () => {
  const docs = toDocs(parseEditions([file("2026-01-01", [story("a", { title: "Raft paper" }), story("b", { whyRead: "Mentions raft too" })])]));
  it("needs every word and puts titles first", () => {
    expect(searchDocs(docs, "RAFT").map((d) => d.id)).toEqual(["a", "b"]);
    expect(searchDocs(docs, "raft mentions").map((d) => d.id)).toEqual(["b"]);
    expect(searchDocs(docs, "  ")).toEqual([]);
  });
});

describe("feeds and email escape what they're given", () => {
  const nasty = parseEditions([file("2026-01-01", [story("a", { title: '</script><b>"x" & y', whyRead: "a < b", url: "https://example.com/?a=1&b=(2)" })])])[0];
  it("rss", () => {
    const x = rss([nasty]);
    expect(x).not.toContain("<b>");
    expect(x).toContain("https://news.promptuary.in/2026-01-01/");
  });
  it("json-ld", () => expect(editionJsonLd({ ...nasty, title: "</script>" })).not.toContain("</script>"));
  it("markdown", () => {
    expect(editionMarkdown(nasty)).toContain("(https://example.com/?a=1&b=%282%29)");
    expect(llmsTxt([nasty])).toContain("/md/2026-01-01.md");
  });
  it("email", () => {
    const html = editionEmailHtml(nasty, { number: 4 });
    expect(html).not.toContain("<b>");
    expect(html).toContain("Edition 4");
    expect(html).toContain(UNSUBSCRIBE_TAG);
    expect(html).not.toContain("var(--");
    expect(editionEmailText(nasty)).toContain("a < b");
  });
  it("email follows the front page, and leaves no story out", () => {
    const e = parseEditions([file("2026-01-01", Array.from({ length: 14 }, (_, i) => story(`s${i}`, { importance: 9 - i / 2, gist: `Gist ${i}.` })))])[0];
    const html = editionEmailHtml(e), text = editionEmailText(e);
    const at = ["Title s0<", "The day in 30 seconds", "Need to know", "Title s1<", "Worth your time", "Title s4<", "In brief", "Title s13<", "Unsubscribe"].map((x) => html.indexOf(x));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(at).not.toContain(-1);
    for (const s of e.stories) { expect(html).toContain(`>${s.title}<`); expect(text).toContain(s.title); }
    expect(html).toContain("https://news.promptuary.in/2026-01-01/s0/");
  });
  it("keeps real editions under Gmail's 102 KB clip", () => {
    for (const e of parseEditions(files)) expect(editionEmailHtml(e).length).toBeLessThan(100_000);
  });
});

it("cleans preferences and slugs", () => {
  expect(cleanPrefs({ theme: "neon", ai: "x", font: "comic" })).toEqual({ theme: "system", day: "light", night: "dark", contrast: "device", ai: true, font: "newsreader", size: "standard", measure: "standard", leading: "standard", facet: "all", own: [], mute: [], print: {} });
  expect(cleanPrefs({ highContrast: true }).contrast).toBe("on");
  expect(cleanPrefs({ highContrast: false }).contrast).toBe("device");
  expect(cleanPrefs({ theme: "time", day: "dark", night: "midnight" })).toMatchObject({ theme: "time", day: "light", night: "midnight" });
  const own = [{ id: "my-a", name: "Mine", topics: ["ai", "sport"], always: [" Rust ", "Rust", ""], sort: "loudest" }, { id: "frontier", name: "Not mine" }, 3];
  expect(cleanPrefs({ facet: "my-a", own, mute: ["crypto", 4] })).toMatchObject({ facet: "my-a", own: [{ id: "my-a", topics: ["ai"], always: ["Rust"], sort: "importance" }], mute: ["crypto"] });
  expect(cleanPrefs({ facet: "my-a" }).facet).toBe("all");
  expect(slugify("Parse, don't Validaté!")).toBe("parse-dont-validate");
});

describe("pictures", () => {
  it("draws every one, with the part that matters in it", () => {
    for (const { id } of ARTS) {
      const d = draw(id);
      expect(d.boxes.some((b) => b.tone === "b"), id).toBe(true);
      expect(JSON.stringify(d), id).not.toMatch(/NaN|Infinity|null/);
    }
  });
  it("paints nearer boxes over farther ones", () => {
    const far: Box = [0, 0, 0, 1, 1, 1, "a"], near: Box = [2, 0, 0, 1, 1, 1, "b"], above: Box = [0, 0, 1, 1, 1, 1, "c"];
    expect(paintOrder([near, above, far])[0]).toBe(far);
  });
  it("falls back to the story type's picture", () => {
    expect(artFor({ type: "incident" })).toBe("topple");
    expect(artFor({ type: "incident", art: "ring" })).toBe("ring");
  });
  it("keeps a story's picture through Compose", () => {
    const e = parseEditions(files)[0];
    expect(draftToEdition(editionToDraft(e))).toEqual({ date: e.date, title: e.title, intro: e.intro, stories: e.stories });
  });
});

describe("story pages", () => {
  const fixed = fs.readdirSync("e2e/content/editions").map((name) => ({ name, text: fs.readFileSync(`e2e/content/editions/${name}`, "utf8") }));
  const docs = toDocs(parseEditions(fixed));
  it("relates stories about the same thing, never the story itself, and at most three", () => {
    const titles = (id: string) => related(id, docs).map((d) => d.id);
    expect(titles("attention-is-all-you-need")[0]).toBe("the-illustrated-transformer");
    expect(titles("postmortem-lessons")).toContain("how-complex-systems-fail");
    for (const d of docs) { expect(titles(d.id)).not.toContain(d.id); expect(titles(d.id).length).toBeLessThanOrEqual(3); }
    expect(related("missing", docs)).toEqual([]);
  });
  it("doesn't relate stories over one everyday word, or over a long time", () => {
    const at = (id: string, day: string, title: string, topic = "ai") => ({ id, day, title, why: "", authors: "", source: "blogs", type: "news", topic, url: "https://example.com/" });
    const list = [at("a", "2026-06-01", "Postgres vacuum explained"), at("b", "2026-06-02", "Postgres vacuum tuning"), at("c", "2025-01-01", "Postgres vacuum history"), at("d", "2026-06-02", "How this works with your data")];
    expect(related("a", list).map((d) => d.id)).not.toContain("c");
    expect(related("d", list)).toEqual([]);
  });
  it("names the original in the page's data, and escapes it", () => {
    const [e] = parseEditions([file("2026-01-02", [story("x", { title: "</script><b>" })])]);
    const json = storyJsonLd(e, e.stories[0]);
    expect(json).not.toContain("</script>");
    expect(JSON.parse(json)["@graph"][0].isBasedOn.url).toBe("https://example.com/a");
  });
  it("gives old stories their edition's share picture", () => {
    expect(shareName("2020-01-01", "x")).toBe("2020-01-01");
    expect(shareName(new Date().toISOString().slice(0, 10), "x")).toMatch(/--x$/);
  });
  it("ignores reading settings it doesn't know", () => {
    expect(cleanPrefs({ size: "huge", leading: "loose" })).toMatchObject({ size: "standard", measure: "standard", leading: "loose" });
  });
});

describe("dates", () => {
  it("moves by days and months, stopping at a short month's end", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
  });
  it("lays a month out in weeks from Monday", () => {
    const weeks = monthWeeks("2026-12");
    expect(weeks[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });
});

it("downloads never carry the newsletter's old name", () => {
  const files = fs.readdirSync("components").map((f) => fs.readFileSync(`components/${f}`, "utf8")).join("\n");
  const names = [...files.matchAll(/download(?:\(|=\{)`([^`]+)`/g)].map((m) => m[1]);
  expect(names.length).toBeGreaterThanOrEqual(6);
  expect(names.filter((n) => /facet/i.test(n.replace(/\$\{[^}]*\}/g, "")))).toEqual([]);
});
