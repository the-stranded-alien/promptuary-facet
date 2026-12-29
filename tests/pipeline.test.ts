import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { applyPicks, bigVersion, canonicalUrl, copiedWords, fresh, justOut, knownFrom, notInArticle, onSite, picksSchema, robotsAllow, sameEvent, sameTitle, sharedNews, sourceReport, targetDay, tidyUrl, topStories, wanted, windowsSince, type Collected, type Item, type Picks, type Reading, type RunLog } from "@/pipeline/core";
import { dateIn, digestLeads, parseArticle, parseFeed, parseReleases, topicHeadlines } from "@/pipeline/web";
import { parseConfig } from "@/lib/sources";
import type { EditionFile } from "@/lib/schema";

const item = (over: Partial<Item> = {}): Item => ({ title: "A new database engine", url: "https://example.com/a", published: "2026-12-22T04:00:00.000Z", excerpt: "", authors: [], ...over });

describe("the sources file", () => {
  const text = fs.readFileSync("config/sources.json", "utf8");
  it("is valid", () => expect(parseConfig(text).sources.length).toBeGreaterThan(0));
  it("names the source and the problem", () => {
    const c = JSON.parse(text);
    c.sources.find((s: { id: string }) => s.id === "lobsters").url = "lobste.rs/rss";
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
  it("reads a project's releases, without test versions and small fixes", () => {
    const r = (tag: string, extra = "") => `<section><h2>${tag}</h2><a href="/Acme/tool/releases/tag/${tag}">${tag}</a>${extra}<relative-time datetime="2026-12-21T10:00:00Z"></relative-time><div class="markdown-body">Adds a thing</div></section>`;
    expect(parseReleases(`<html><body>${r("v2.1.0")}${r("v2.0.9")}${r("v3.0.0", "<span>Pre-release</span>")}</body></html>`, "acme/tool")).toEqual([
      { title: "tool v2.1.0", url: "https://github.com/Acme/tool/releases/tag/v2.1.0", published: "2026-12-21T10:00:00.000Z", excerpt: "Adds a thing", authors: ["acme"] },
    ]);
    expect(["v4.0.0", "0.14.0", "langgraph==1.2.0", "rust-v0.140.0", "2026.12.3", "v3.1"].filter((t) => !bigVersion(t))).toEqual([]);
    expect(["v4.0.1", "0.14.2", "v4.0.0-rc.1", "5.0.0b1", "v1.2.0-nightly.4", "latest"].filter(bigVersion)).toEqual([]);
  });
  it("gives paper authors in reading order", () => expect(parseArticle('<html><head><meta name="citation_author" content="Zhang, Hengbin"></head><body>x</body></html>').authors).toEqual(["Hengbin Zhang"]));
});

describe("hints from reference pages", () => {
  it("splits a newsletter's issue title into its stories", () => expect(topStories("Claude blocks research 🛑, building hardware in Shenzhen 🛠️")).toEqual(["Claude blocks research", "building hardware in Shenzhen"]));
  it("takes the headlines of a daily selection's newest issue, and nothing once it's old", () => {
    const item = (d: string, a: string) => `<item><title>Issue ${d}</title><link>https://example.com/${d}/</link><description>&lt;p&gt;Featured&lt;/p&gt;&lt;ul&gt;&lt;li&gt;${a}&lt;/li&gt;&lt;li&gt;Locks &amp;amp; queues explained&lt;/li&gt;&lt;/ul&gt;&lt;p&gt;A selection of 77 stories.&lt;/p&gt;</description><pubDate>${d}T00:00:00Z</pubDate></item>`;
    const xml = `<rss><channel><description>About</description>${item("2026-12-28", "Faster bitmaps")}${item("2026-12-27", "Older story")}</channel></rss>`;
    const url = "https://example.com/2026-12-28/";
    expect(digestLeads(xml, "https://example.com/rss.xml", Date.parse("2026-12-29T12:00:00Z"))).toEqual([{ title: "Faster bitmaps", url }, { title: "Locks & queues explained", url }]);
    expect(digestLeads(xml, "https://example.com/rss.xml", Date.parse("2027-01-02T00:00:00Z"))).toEqual([]);
  });
  it("asks for Hacker News posts since the last run, in half days", () => {
    const now = Date.parse("2026-12-30T12:00:00Z"), hours = (last: string | null) => windowsSince(last, now).map(([a, b]) => (b - a) / 3600);
    expect(hours("2026-12-30T00:00:00Z")).toEqual([12]);
    expect(hours("2026-12-30T11:00:00Z")).toEqual([12]);
    expect(hours("2026-12-29T18:00:00Z")).toEqual([12, 6]);
    expect(hours("2026-12-01T00:00:00Z")).toEqual([12, 12, 12, 12]);
    expect(hours(null)).toEqual([12, 12]);
    const w = windowsSince("2026-12-29T18:00:00Z", now);
    expect(w[1]![1]).toBe(w[0]![0]);
  });
  it("finds a date in a title or address when the page gives none", () => {
    expect(dateIn("SQLite Release 3.55.0 On 2026-12-07", "https://sqlite.org/releaselog/3_55_0.html")).toBe("2026-12-07T00:00:00.000Z");
    expect(dateIn("DeepSeek-V4.1", "https://api-docs.deepseek.com/news/news261214/")).toBe("2026-12-14T00:00:00.000Z");
    expect(dateIn("Version 3.55.0", "https://example.com/blog/post-1")).toBeNull();
  });
  it("takes only fitting headlines from a Google News topic page, and never its links", () => {
    const a = (t: string, href = "./read/x") => `<a href="${href}">${t}</a>`;
    expect(topicHeadlines(`<html><body>${a("")}${a("Acme releases an open source agent")}${a("Acme releases an open source agent")}${a("Shares fall in a quiet week")}${a("Release notes for everyone", "./topics/y")}</body></html>`, ["release"])).toEqual(["Acme releases an open source agent"]);
    const open = "User-agent: *\nDisallow: /\nAllow: /topics/";
    expect([robotsAllow(open, "/topics/x"), robotsAllow(open, "/rss/search?q=x"), robotsAllow(open, "/read/x")]).toEqual([true, false, false]);
  });
  it("keeps only events that three outlets wrote about themselves", () => {
    const a = (title: string, domain: string) => ({ title, domain, url: `https://${domain}/a` });
    expect(sharedNews([
      a("Congress passes AI chip export restrictions", "a.com"), a("Congress passes AI chip export bill , 90 - 8", "b.com"), a("AI chip export restrictions pass Congress", "c.com"),
      a("AI startup raises money today", "a.com"), a("AI startup raises money today", "b.com"), a("AI startup raises money today", "c.com"),
      a("Airline strike grounds thousands of flights", "a.com"), a("Airline strike grounds hundreds of flights", "b.com"), a("Airline strike grounds many flights", "c.com"),
    ], ["AI"])).toEqual([{ title: "Congress passes AI chip export restrictions", url: "https://a.com/a" }]);
  });
});

describe("the source report", () => {
  const log = (n: number, more: Partial<RunLog>): RunLog => ({ day: "2026-12-22", at: new Date(Date.UTC(2026, 11, 1 + n)).toISOString(), offered: {}, failed: [], picked: [], passed: [], ...more });
  const pick = (source: string, url: string, also: { source: string; url: string }[] = []) => ({ id: "x", source, url, because: "x", impact: 5, importance: 5, also });
  it("counts what each source gave, and points out the ones that need a look", () => {
    const logs = Array.from({ length: 14 }, (_, n) => log(n, { offered: n < 11 ? { good: 1, dull: 2, broken: 1 } : { good: 1, dull: 2 }, failed: n < 11 ? [] : ["broken"], picked: n ? [] : [pick("good", "https://good.com/1", [{ source: "merged", url: "https://m.com/1" }])] }));
    const { rows } = sourceReport(logs, [{ id: "good" }, { id: "dull" }, { id: "broken" }, { id: "merged" }, { id: "new" }]);
    const row = (id: string) => rows.find((r) => r.id === id)!;
    expect(row("good")).toMatchObject({ runs: 14, offered: 14, picked: 1, say: "" });
    expect(row("merged").merged).toBe(1);
    expect(row("dull").say).toContain("Nothing picked");
    expect(row("broken")).toMatchObject({ failed: 3, say: expect.stringContaining("last 3 runs") });
    expect(row("new")).toMatchObject({ runs: 0, say: "" });
  });
  it("names sites that searching keeps finding, and counts leads", () => {
    const { found, leads } = sourceReport([log(1, { picked: ["1", "2", "3"].map((n) => pick("web", `https://www.new.com/${n}`)), leads: [{ lead: "t-1", url: "https://t.com", result: "picked" }, { lead: "t-2", url: "https://t.com", result: "none", reason: "Funding" }] })], []);
    expect(found).toEqual([{ site: "new.com", picked: 3 }]);
    expect(leads).toEqual({ picked: 1, passed: 0, none: 1 });
  });
});

describe("checking facts against the article", () => {
  const article = "JFrog counted 9,112 malicious skills in nine days. Speed rose 4.47x on the Galaxy S26, and 1,300,000 people use macOS. A large language model wrote Git 2.98.1. In 2024 it cost $12.50.";
  it("accepts the same facts said another way", () => {
    expect(notInArticle("JFrog found about 9,100 in 9 days, up to 4.5 times faster. Some 1.3 million people use Macs. The LLM wrote Git 2.98.1, and it cost 12.5 dollars in 2024. Wonderful things follow.", article)).toEqual([]);
  });
  it("finds numbers and names that aren't there", () => {
    expect(notInArticle("JFrog found 9,200 of them in 11 days, says Google. GitHub paid $15, in 2025, for Git 2.99.1.", article)).toEqual(["9200", "11", "15", "2025", "2.99.1", "Google", "GitHub"]);
  });
});

it("groups titles about one event", () => {
  expect(sameEvent([{ key: "a", title: "Acme releases Titan 4, its largest open model" }, { key: "b", title: "How to tune Postgres" }, { key: "c", title: "Titan 4: Acme's largest open model yet" }, { key: "d", title: "Titan 4" }])).toEqual([["a", "c", "d"]]);
  expect(sameEvent([{ key: "a", title: "Acme raises prices for teams" }, { key: "b", title: "Acme hires a new chief for Europe" }, { key: "c", title: "Rust" }, { key: "d", title: "A year of Rust" }])).toEqual([]);
});

describe("adding picks to an edition", () => {
  const article = "The engine keeps every page in memory and writes a small log so that a crash never loses more than the last few milliseconds of work.";
  const collected: Collected = { day: "2026-12-22", at: "2026-12-22T06:29:00.000Z", candidates: [
    { ...item({ discussionUrl: "https://news.ycombinator.com/item?id=1" }), key: "hn-1", source: "hn", group: "hn" },
    { ...item({ title: "Another thing entirely here", url: "https://example.com/b" }), key: "hn-2", source: "hn", group: "hn" },
  ] };
  const pick = (over = {}) => ({ key: "hn-1", title: "A database that lives in memory", type: "deep_dive", topic: "databases", whyRead: "Read this to see how little a database has to write to stay safe.", gist: "A database that lives in memory stays safe with a small log.", scores: { interest: 8, depth: 8, novelty: 8, utility: 8 }, relevant: { useful: true, new: true, substance: true, because: "Explains how to stay safe with less writing." }, impact: 7, original: true, ...over });
  const readings = new Map<string, Reading>([["hn-1", { full: true, url: "https://example.com/a", text: article }], ["hn-2", { full: false, url: "https://example.com/b", text: article }]]);
  const pass = (key: string) => ({ key, reason: "Nothing new for our readers." });
  const edition = { title: "Small logs", intro: "Two looks at how storage engines keep your data safe when things go wrong." };
  const go = (stories: unknown[], over: { editions?: EditionFile[]; edition?: Picks["edition"]; passed?: unknown[] } = {}) =>
    applyPicks({ collected, readings, editions: over.editions ?? [], picks: picksSchema.parse({ stories, passed: over.passed ?? ["hn-1", "hn-2"].filter((k) => !stories.some((s) => (s as { key: string; also?: string[] }).key === k || (s as { also?: string[] }).also?.includes(k))).map(pass), ...("edition" in over ? { edition: over.edition } : { edition }) }) });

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
  it("merges articles about one event, and keeps why each was picked or passed", () => {
    const r = go([pick({ also: ["hn-2"], tags: ["reliability"] })]);
    expect(r.edition!.stories[0]).toMatchObject({ also: [{ url: "https://example.com/b", name: "example.com" }], tags: ["reliability"], published: "2026-12-22T04:00:00.000Z" });
    expect(r.edition!.stories[0].importance).toBeGreaterThan(go([pick()]).edition!.stories[0].importance!);
    // Neither article can come back as a story of its own.
    expect(go([pick({ key: "hn-2", title: "Something else altogether" })], { editions: [r.edition!] }).problems.join()).toMatch(/already published/);
    const { log } = go([pick()]) as { log: { picked: unknown[]; passed: unknown[] } };
    expect(log).toMatchObject({ picked: [{ because: "Explains how to stay safe with less writing." }], passed: [{ url: "https://example.com/b", reason: "Nothing new for our readers." }] });
  });
  it("needs an answer for every lead, and keeps the link but not the headline", () => {
    const leads = [{ key: "t-1", title: "Someone else's headline", url: "https://t.com/1" }, { key: "t-2", title: "Another headline", url: "https://t.com/2" }];
    const answer = (l: unknown[]) => applyPicks({ collected: { ...collected, leads }, readings, editions: [], picks: picksSchema.parse({ edition, stories: [pick()], passed: [pass("hn-2")], leads: l }) });
    expect(answer([{ lead: "t-1", key: "hn-1" }]).problems.join()).toMatch(/no answer: t-2/);
    expect(answer([{ lead: "t-1", key: "nope" }, { lead: "t-2", reason: "A funding round." }]).problems.join()).toMatch(/neither picked nor passed/);
    const r = answer([{ lead: "t-1", key: "hn-1" }, { lead: "t-2", reason: "A funding round." }]);
    expect(r).toMatchObject({ problems: [], log: { leads: [{ lead: "t-1", result: "picked" }, { lead: "t-2", result: "none", reason: "A funding round." }] } });
    expect(JSON.stringify(r)).not.toContain("headline");
  });
  it("sends a scheduled run back when it's thin, or when news takes over", () => {
    const candidates = Array.from({ length: 6 }, (_, i) => ({ ...item({ title: `Subject${i} explained`, url: `https://example.com/${i}` }), key: `c-${i}`, source: "s", group: "blogs" as const }));
    const all = new Map(candidates.map((c) => [c.key, { full: true, url: c.url, text: article }]));
    const go = (types: string[], more: object = {}, read = 6) => applyPicks({ collected: { ...collected, candidates }, editions: [], readings: new Map([...all].slice(0, read)), aim: { stories: 3, read: 5, searches: 1 }, picks: picksSchema.parse({ edition, searches: ["postgres release December 2026"], stories: types.map((type, i) => pick({ key: `c-${i}`, title: candidates[i]!.title, type })), passed: candidates.slice(types.length, read).map((c) => pass(c.key)), ...more }) });
    expect(go(["release", "tool", "tutorial"])).toMatchObject({ problems: [], log: { read: 6, searches: ["postgres release December 2026"] } });
    expect(go(["release"]).problems.join()).toMatch(/thin run: 1 stories/);
    expect(go(["release", "tool", "tool"], {}, 3).problems.join()).toMatch(/3 articles read/);
    expect(go(["release"], { short: "A public holiday, and the rest were adverts." })).toMatchObject({ problems: [], log: { short: expect.any(String) } });
    expect(go(["release", "tool", "tool"], { searches: [] }).problems.join()).toMatch(/listed 0 searches/);
    expect(go(["release", "news", "opinion"]).problems.join()).toMatch(/2 news stories and essays and 1 to use/);
    expect(go(["release", "tool", "research", "deep_dive", "news", "news"]).problems).toEqual([]);
    expect(go(["incident", "incident", "news"]).problems).toEqual([]);
  });
  it("needs a yes to every relevance question", () => {
    expect(() => go([pick({ relevant: { useful: true, new: false, substance: true, because: "It's a nice article." } })])).toThrow(/has to be yes/);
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
    ["an article that was read and forgotten", [pick()], { passed: [] }, /You read hn-2 but didn't decide/],
    ["one that is both picked and passed", [pick()], { passed: [pass("hn-1"), pass("hn-2")] }, /both picked and passed/],
    ["the same article under two stories", [pick({ also: ["hn-1"] })], {}, /listed under “also” twice/],
    ["a number the article doesn't have", [pick({ whyRead: "Read this to see how writes became 40 times faster in one year." })], {}, /doesn't have “40”/],
    ["a name the plain version made up", [pick({ plain: { title: "Safer files", whyRead: "Read this if you store photos and worry, as the team at Oracle does." } })], {}, /doesn't have “Oracle”/],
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
