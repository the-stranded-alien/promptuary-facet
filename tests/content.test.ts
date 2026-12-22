import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { parseEditions, parseStats } from "@/lib/load";
import { overall, rank } from "@/lib/rank";
import { searchDocs, toDocs } from "@/lib/search";
import { checkEdition, isDay } from "@/lib/schema";
import { editionJsonLd, editionMarkdown, llmsTxt, rss } from "@/lib/feeds";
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
    expect(x).toContain("https://facet.promptuary.in/2026-01-01/");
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
  it("keeps real editions under Gmail's 102 KB clip", () => {
    for (const e of parseEditions(files)) expect(editionEmailHtml(e).length).toBeLessThan(100_000);
  });
});

it("cleans preferences and slugs", () => {
  expect(cleanPrefs({ theme: "neon", ai: "x", font: "comic" })).toEqual({ theme: "system", highContrast: false, ai: true, font: "newsreader" });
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
