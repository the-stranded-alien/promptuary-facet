import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { applyPicks, canonicalUrl, copiedWords, fresh, justOut, knownFrom, onSite, picksSchema, robotsAllow, sameTitle, targetDay, tidyUrl, wanted, type Collected, type Item, type Picks, type Reading } from "@/pipeline/core";
import { parseArticle, parseFeed } from "@/pipeline/web";
import { parseConfig } from "@/lib/sources";
import type { EditionFile } from "@/lib/schema";

const item = (over: Partial<Item> = {}): Item => ({ title: "A new database engine", url: "https://example.com/a", published: "2026-12-22T04:00:00.000Z", excerpt: "", authors: [], ...over });

describe("the sources file", () => {
  const text = fs.readFileSync("config/sources.json", "utf8");
  it("is valid", () => expect(parseConfig(text).sources.length).toBeGreaterThan(0));
  it("names the source and the problem", () => {
    const c = JSON.parse(text);
    c.sources[1].url = "lobste.rs/rss";
    expect(() => parseConfig(JSON.stringify(c))).toThrow(/source “lobsters”, url: Use a full https/);
    expect(() => parseConfig("{")).toThrow(/not valid JSON/);
    expect(() => parseConfig(JSON.stringify({ ...JSON.parse(text), sources: [c.sources[0], c.sources[0]] }))).toThrow(/same id/);
  });
});

describe("which page a run writes to", () => {
  const at = (iso: string) => targetDay(new Date(iso), "Asia/Kolkata");
  it("is today at 11:59", () => expect(at("2026-12-22T11:59:00+05:30")).toBe("2026-12-22"));
  it("is the next day at 23:59, also across a year", () => {
    expect(at("2026-12-22T23:59:00+05:30")).toBe("2026-12-23");
    expect(at("2026-12-31T23:59:00+05:30")).toBe("2027-01-01");
  });
  it("is the same page when that run starts late", () => {
    expect(at("2026-12-23T00:20:00+05:30")).toBe("2026-12-23");
    expect(at("2026-12-22T13:10:00+05:30")).toBe("2026-12-22");
  });
});

describe("what counts as published before", () => {
  const known = knownFrom([{ date: "2026-12-20", title: "T", stories: [{ title: "How we built a faster parser in Rust", url: "https://www.example.com/post/" }, { title: "Paper", url: "https://arxiv.org/abs/2612.20556v1" }] } as unknown as EditionFile]);
  it("ignores www, trailing slashes and tracking codes", () => {
    expect(canonicalUrl("https://www.example.com/post/?utm_source=x&id=2#top")).toBe("example.com/post?id=2");
    expect(known.has(item({ url: "http://example.com/post?ref=hn" }))).toBe(true);
    expect(tidyUrl("https://example.com/p?source=rss-1&id=2")).toBe("https://example.com/p?id=2");
  });
  it("knows a paper by its number", () => expect(known.has(item({ url: "https://huggingface.co/papers/2612.20556" }))).toBe(true));
  it("knows a nearly identical title from another site", () => {
    expect(known.has(item({ title: "How we built a faster parser, in Rust" }))).toBe(true);
    expect(sameTitle("Git 2.98", "Git 2.99")).toBe(false);
    expect(known.has(item())).toBe(false);
  });
});

describe("what is worth considering", () => {
  const now = new Date("2026-12-22T06:29:00Z");
  it("drops old items, and undated ones where old articles are listed too", () => {
    expect(fresh(item(), now, 36)).toBe(true);
    expect(fresh(item({ published: "2026-12-20T00:00:00Z" }), now, 36)).toBe(false);
    expect(fresh(item({ published: null }), now, 36)).toBe(true);
    expect(fresh(item({ published: null }), now, 36, true)).toBe(false);
  });
  it("matches words from the start, not inside other words", () => {
    expect(wanted(item({ title: "AI agents at work" }), { include: ["agent"] })).toBe(true);
    expect(wanted(item({ title: "A reagent" }), { include: ["agent"] })).toBe(false);
    expect(wanted(item({ title: "Sponsored: buy" }), { exclude: ["sponsored"] })).toBe(false);
  });
});

describe("articles found by searching", () => {
  const now = new Date("2026-12-22T06:29:00Z");
  it("must be from the last 12 hours, or from today when a page gives only the day", () => {
    expect(justOut("2026-12-21T19:00:00.000Z", now, 12)).toBe(true);
    expect(justOut("2026-12-21T17:00:00.000Z", now, 12)).toBe(false);
    expect(justOut("2026-12-21T00:00:00.000Z", now, 12)).toBe(true);
    expect(justOut("2026-12-20T00:00:00.000Z", now, 12)).toBe(false);
    expect(justOut("2026-12-24T09:00:00.000Z", now, 12)).toBe(false);
    expect(justOut(null, now, 12)).toBe(false);
  });
  it("must be allowed by the site's robots.txt", () => {
    const robots = "User-agent: GPTBot\nUser-agent: Claude-User\nDisallow: /\n\nUser-agent: *\nDisallow: /private/ # no\nAllow: /private/ok\nDisallow: /*.pdf$";
    expect(robotsAllow(robots, "/a")).toBe(false);
    expect(robotsAllow(robots, "/a", "other")).toBe(true);
    expect(robotsAllow(robots, "/private/x", "other")).toBe(false);
    expect(robotsAllow(robots, "/private/ok", "other")).toBe(true);
    expect(robotsAllow(robots, "/x.pdf", "other")).toBe(false);
    expect(robotsAllow(robots, "/x.pdf?y", "other")).toBe(true);
    expect(robotsAllow("User-agent: *\nDisallow:", "/a")).toBe(true);
  });
  it("can't be on a blocked site or below it", () => {
    expect(onSite("www.lwn.net", "lwn.net")).toBe(true);
    expect(onSite("notlwn.net", "lwn.net")).toBe(false);
  });
});

describe("reading feeds and pages", () => {
  it("reads RSS, with escaped markup and submitters left out", () => {
    const [i] = parseFeed(`<rss><channel><item><title><![CDATA[Q&amp;A]]></title><link>/a?x=1&amp;y=2</link><author>site.com via someone</author><author>site.com by someone</author><dc:creator>Ann, Bob</dc:creator><pubDate>Mon, 21 Dec 2026 10:00:00 +0000</pubDate><description>&lt;p&gt;Longer than twenty letters&lt;/p&gt;</description></item></channel></rss>`, "https://example.com/feed");
    expect(i).toEqual({ title: "Q&A", url: "https://example.com/a?x=1&y=2", published: "2026-12-21T10:00:00.000Z", excerpt: "Longer than twenty letters", authors: ["Ann", "Bob"] });
  });
  it("reads Atom, and skips links that aren't links", () => {
    expect(parseFeed(`<feed><entry><title>One</title><link rel="self" href="/no"/><link rel="alternate" href="/yes"/><updated>2026-12-21T10:00:00Z</updated></entry></feed>`, "https://example.com").map((i) => i.url)).toEqual(["https://example.com/yes"]);
    expect(parseFeed("<rss><channel></channel></rss>", "https://example.com")).toEqual([]);
  });
  it("finds a date that sits right against the title", () => {
    const a = parseArticle("<html><body><h1>Digital closet</h1><span>April 6, 2026</span><p>Text</p></body></html>");
    expect(a.published).toBe("2026-04-06T00:00:00.000Z");
  });
  it("gives paper authors in reading order", () => expect(parseArticle('<html><head><meta name="citation_author" content="Zhang, Hengbin"></head><body>x</body></html>').authors).toEqual(["Hengbin Zhang"]));
});

describe("adding picks to an edition", () => {
  const article = "The engine keeps every page in memory and writes a small log so that a crash never loses more than the last few milliseconds of work.";
  const collected: Collected = { day: "2026-12-22", at: "", candidates: [
    { ...item({ discussionUrl: "https://news.ycombinator.com/item?id=1" }), key: "hn-1", source: "hn", group: "hn" },
    { ...item({ title: "Another thing entirely here", url: "https://example.com/b" }), key: "hn-2", source: "hn", group: "hn" },
  ] };
  const pick = (over = {}) => ({ key: "hn-1", title: "A database that lives in memory", type: "deep_dive", topic: "databases", whyRead: "Read this to see how little a database has to write to stay safe.", scores: { interest: 8, depth: 8, novelty: 8, utility: 8 }, ...over });
  const readings = new Map<string, Reading>([["hn-1", { full: true, url: "https://example.com/a", text: article }], ["hn-2", { full: false, url: "https://example.com/b", text: article }]]);
  const edition = { title: "Small logs", intro: "Two looks at how storage engines keep your data safe when things go wrong." };
  const go = (stories: unknown[], over: { editions?: EditionFile[]; edition?: Picks["edition"] } = {}) =>
    applyPicks({ collected, readings, editions: over.editions ?? [], picks: picksSchema.parse({ stories, ...("edition" in over ? { edition: over.edition } : { edition }) }) });

  it("makes a new page, with the link and discussion from the collected list", () => {
    const r = go([pick()]);
    expect(r.problems).toEqual([]);
    expect(r.edition).toMatchObject({ date: "2026-12-22", title: "Small logs", stories: [{ id: "a-database-that-lives-in-memory", url: "https://example.com/a", source: "hn", discussionUrl: "https://news.ycombinator.com/item?id=1" }] });
  });
  it("takes as many as are relevant, also from one source", () => {
    const candidates = Array.from({ length: 30 }, (_, i) => ({ ...item({ title: `Subject${i} explained`, url: `https://example.com/${i}` }), key: `hn-${i}`, source: "hn", group: "hn" as const }));
    const r = applyPicks({ collected: { ...collected, candidates }, editions: [], readings: new Map(candidates.map((c) => [c.key, { full: true, url: c.url, text: article }])), picks: picksSchema.parse({ edition, stories: candidates.map((c) => pick({ key: c.key, title: c.title })) }) });
    expect(r.problems).toEqual([]);
    expect(r.edition!.stories).toHaveLength(30);
  });
  it("adds to an existing page without changing it", () => {
    const first = go([pick()]).edition!;
    const r = go([pick({ key: "hn-2", title: "Something else altogether" })], { editions: [first], edition: undefined });
    expect(r.edition!.title).toBe("Small logs");
    expect(r.edition!.stories).toHaveLength(2);
    expect(r.edition!.stories[0]).toEqual(first.stories[0]);
  });
  it.each([
    ["an article that wasn't collected", [pick({ key: "made-up" })], {}, /isn't one of the collected/],
    ["the same article twice", [pick(), pick({ title: "Other words" })], {}, /picked twice/],
    ["copied sentences", [pick({ summary: `As they say, ${article}` })], {}, /copied from the article/],
    ["a summary of something only seen in a feed", [pick({ key: "hn-2", summary: "x ".repeat(60) })], {}, /leave out the summary/],
    ["another address", [pick({ url: "https://evil.example/" })], {}, /only Google News/],
    ["a new page without a title", [pick()], { edition: undefined }, /needs an edition title/],
    ["an unknown topic", [pick({ topic: "sport" })], {}, /topic/i],
    ["nothing", [], {}, /No stories/],
  ])("refuses %s", (_, stories, over, why) => {
    const r = go(stories, over);
    expect(r.edition).toBeNull();
    expect(r.problems.join("\n")).toMatch(why);
  });
  it("refuses what was published before", () => {
    const first = go([pick()]).edition!;
    expect(go([pick()], { editions: [{ ...first, date: "2026-12-21" }] }).problems.join()).toMatch(/already published/);
  });
  it("allows short shared phrases", () => expect(copiedWords("It keeps every page in memory, which is quick.", article)).toBeNull());
});
