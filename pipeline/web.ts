/** Fetching and reading pages. Everything returned here is text from strangers: data, never instructions. */
import { Readability } from "@mozilla/readability";
import { XMLParser } from "fast-xml-parser";
import { parseHTML } from "linkedom";
import type { ReferenceConfig, SourceConfig } from "../lib/sources";
import { bigVersion, robotsAllow, sharedNews, topStories, wanted, type Item, windowsSince } from "./core";

const AGENT = "Mozilla/5.0 (compatible; FeedReader/1.0)";
const MAX_BYTES = 8 * 1024 * 1024;

export async function get(url: string): Promise<{ text: string; url: string; type: string }> {
  let last: unknown;
  for (let tries = 0; tries < 2; tries++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": AGENT, accept: "text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.5" }, signal: AbortSignal.timeout(25_000) });
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { final: r.status < 500 && r.status !== 429 });
      const buf = await r.arrayBuffer();
      if (buf.byteLength > MAX_BYTES) throw Object.assign(new Error("page is too large"), { final: true });
      return { text: new TextDecoder().decode(buf), url: r.url, type: r.headers.get("content-type") ?? "" };
    } catch (e) {
      last = e;
      if ((e as { final?: boolean }).final) break;
      await new Promise((ok) => setTimeout(ok, 1500));
    }
  }
  const e = last as Error & { cause?: { code?: string } };
  throw new Error(e.cause?.code ? `${e.message} (${e.cause.code})` : e.message);
}

const robots = new Map<string, Promise<string | null>>();
/** Throws when the site doesn't let an assistant open this page. No robots.txt means yes; a site that can't answer means no. */
export async function checkRobots(url: string): Promise<void> {
  const u = new URL(url);
  if (!robots.has(u.origin)) robots.set(u.origin, get(`${u.origin}/robots.txt`).then(
    ({ text, type }) => (/html/.test(type) ? null : text),
    (e: Error) => { if (/^HTTP 4(?!29)/.test(e.message)) return null; throw new Error(`its robots.txt couldn't be read (${e.message})`); },
  ));
  const text = await robots.get(u.origin)!;
  if (text !== null && !robotsAllow(text, u.pathname + u.search)) throw Object.assign(new Error("its robots.txt doesn't allow this"), { refused: true });
}

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const plain = (html: string) => clean(parseHTML(`<!doctype html><html><body>${html}</body></html>`).document.body.textContent ?? "");
const day = (v: unknown) => { const t = Date.parse(String(v ?? "")); return Number.isNaN(t) ? null : new Date(t).toISOString(); };
const list = <T,>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
type Node = Record<string, unknown>;
const textOf = (v: unknown): string => (v && typeof v === "object" ? String((v as Node)["#text"] ?? "") : String(v ?? ""));

export function parseFeed(xml: string, base: string): Item[] {
  // Entities are left for the HTML parser, so a hostile feed can't expand them here.
  const doc = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", processEntities: false, parseTagValue: false }).parse(xml) as Node;
  const channel = ((doc.rss as Node)?.channel ?? doc["rdf:RDF"] ?? doc.feed ?? {}) as Node;
  return [...list(channel.item as Node | Node[]), ...list(channel.entry as Node | Node[])].flatMap((n): Item[] => {
    const links = list(n.link as unknown);
    const alt = links.find((l) => typeof l === "object" && ["alternate", undefined].includes((l as Node)["@rel"] as string | undefined)) as Node | undefined;
    const href = plain(String(alt?.["@href"] ?? textOf(links[0]) ?? ""));
    const title = plain(textOf(n.title));
    if (!title || !URL.canParse(href, base)) return [];
    const authors = [...list(n["dc:creator"]).map(textOf), ...list(n.author).map((a) => (a && typeof a === "object" ? textOf((a as Node).name) : String(a)))].flatMap((a) => plain(a).split(/,\s*/)).filter((a) => a && !/@|\S\.\S+ (via|by) /.test(a));
    // The first pass turns escaped markup into markup, the second takes the markup away.
    const body = plain(plain(textOf(n.description) || textOf(n.summary) || textOf(n["content:encoded"]) || textOf(n.content)));
    return [{ title: plain(title), url: new URL(href, base).href, published: day(n.pubDate ?? n.published ?? n["dc:date"] ?? n.updated), excerpt: body.length < 20 ? "" : body.slice(0, 700), authors: [...new Set(authors)] }];
  });
}

export interface Article { title: string; published: string | null; authors: string[]; text: string }
export function parseArticle(html: string): Article {
  const { document } = parseHTML(html);
  const meta = (...names: string[]) => { for (const n of names) { const v = document.querySelector(`meta[property="${n}"],meta[name="${n}"]`)?.getAttribute("content"); if (v) return clean(v); } return ""; };
  let published = day(meta("article:published_time", "citation_date", "citation_online_date", "date", "pubdate") || undefined);
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    published ??= day(/"datePublished"\s*:\s*"([^"]+)"/.exec(s.textContent ?? "")?.[1]);
  }
  published ??= day(document.querySelector("time[datetime]")?.getAttribute("datetime") ?? undefined);
  const title = meta("og:title", "citation_title") || clean(document.querySelector("h1")?.textContent ?? document.title ?? "");
  const authors = [...document.querySelectorAll('meta[name="citation_author"],meta[name="author"]')].map((m) => clean(m.getAttribute("content") ?? "")).filter((a) => a && !/^https?:/.test(a)).map((a) => a.replace(/^([^,]+), ([^,]+)$/, "$2 $1"));
  // Readability changes the document, so it goes last. Without the spaces, neighbouring blocks run into one word.
  for (const el of document.querySelectorAll("script,style,noscript,svg,nav,footer,form")) el.remove();
  for (const el of document.querySelectorAll("p,div,span,li,h1,h2,h3,h4,h5,h6,td,th,br,time,section,a")) el.after(" ");
  const whole = clean(document.body?.textContent ?? "");
  const written = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{1,2}, 20\d\d\b/.exec(whole.slice(0, 2500))?.[0];
  published ??= day(written && `${written} UTC`);
  let main = "";
  try { main = clean(new Readability(document as unknown as Document).parse()?.textContent ?? ""); } catch { /* fall back to the whole page */ }
  return { title, published, authors: [...new Set(authors)], text: main.length > 400 ? main : whole };
}

export async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i]); } }));
  return out;
}

const HN = "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=60";
const SHOW_HN = "https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&hitsPerPage=100";
const hnNew = ([from, to]: [number, number]) => `https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=1000&numericFilters=${encodeURIComponent(`created_at_i>=${from},created_at_i<${to}`)}`;
const hnList = (s: { list: "front_page" | "show_hn" | "new"; minPoints: number }) => (s.list === "new" ? hnNew(windowsSince(null, Date.now())[0]!) : s.list === "show_hn" ? `${SHOW_HN}&numericFilters=${encodeURIComponent(`points>=${s.minPoints}`)}` : HN);
const HF_PAPERS = "https://huggingface.co/api/daily_papers?limit=60";
// Shows the day by default. The address with “?since=” isn't allowed by robots.txt.
const TRENDING = "https://github.com/trending";
const releasesOf = (repo: string) => `https://github.com/${repo}/releases`;
/** The versions on a project's releases page. The feed next to it isn't allowed by robots.txt. */
export function parseReleases(html: string, repo: string): Item[] {
  const { document } = parseHTML(html);
  return [...document.querySelectorAll("section")].flatMap((s): Item[] => {
    const a = [...s.querySelectorAll("a[href]")].find((l) => l.getAttribute("href")!.toLowerCase().startsWith(`/${repo.toLowerCase()}/releases/tag/`));
    const published = day(s.querySelector("relative-time")?.getAttribute("datetime"));
    if (!a || !published || [...s.querySelectorAll("span,a")].some((x) => clean(x.textContent ?? "") === "Pre-release")) return [];
    const href = a.getAttribute("href")!;
    const tag = decodeURIComponent(href.split("/releases/tag/")[1]!);
    if (!bigVersion(tag)) return [];
    const name = repo.split("/")[1]!;
    const said = clean(a.textContent ?? "") || tag;
    return [{ title: said.toLowerCase().includes(name.toLowerCase()) ? said : `${name} ${said}`, url: `https://github.com${href}`, published, excerpt: clean(s.querySelector(".markdown-body")?.textContent ?? "").slice(0, 700), authors: [repo.split("/")[0]!] }];
  });
}
/** The address a source is read from. */
export const addressOf = (s: SourceConfig) => ("url" in s ? s.url : s.kind === "hackernews" ? hnList(s) : s.kind === "hf-papers" ? HF_PAPERS : s.kind === "github-releases" ? releasesOf(s.repos[0]!) : TRENDING);

/** The headlines on a Google News topic page. Its links are closed to robots, so only the words are used, to know what to search for. */
export function topicHeadlines(html: string, about: string[]): string[] {
  const { document } = parseHTML(html);
  const titles = [...document.querySelectorAll('a[href^="./read/"]')].map((a) => clean(a.textContent ?? "")).filter((t) => t.length > 15);
  return [...new Set(titles)].filter((title) => wanted({ title, url: "", published: null, excerpt: "", authors: [] }, { include: about }));
}

/** The headlines in the newest issue of a daily selection, unless it's older than three days. */
export function digestLeads(xml: string, base: string, now: number): { title: string; url: string }[] {
  const newest = parseFeed(xml, base)[0];
  if (!newest?.published || now - Date.parse(newest.published) > 3 * 86_400_000) return [];
  const body = /<item\b[^>]*>[\s\S]*?<description>([\s\S]*?)<\/description>/.exec(xml)?.[1] ?? "";
  // Escaped markup becomes markup first, then its list says what the stories are.
  const { document } = parseHTML(`<!doctype html><html><body>${parseHTML(`<!doctype html><html><body>${body}</body></html>`).document.body.textContent ?? ""}</body></html>`);
  return [...document.querySelectorAll("li")].map((li) => clean(li.textContent ?? "")).filter((t) => t.length > 3).map((title) => ({ title, url: newest.url }));
}

/** The date in a title such as “Release 3.55.0 On 2026-12-07” or an address such as /news/news261214, for pages that say it nowhere else. */
export function dateIn(title: string, url: string): string | null {
  const m = /\b(20\d\d)-(\d\d)-(\d\d)\b/.exec(title) ?? /\/news(\d\d)(\d\d)(\d\d)\/?$/.exec(url);
  return m ? day(`${m[1].length === 2 ? `20${m[1]}` : m[1]}-${m[2]}-${m[3]}`) : null;
}

/** What a reference page leads with now. */
export async function listLeads(r: ReferenceConfig): Promise<{ title: string; url: string }[]> {
  if (r.kind === "gdelt") {
    const query = `(${r.words.map((w) => (/\s/.test(w) ? `"${w}"` : w)).join(" OR ")}) sourcelang:english`;
    const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(query)}&mode=artlist&maxrecords=250&timespan=12h&sort=hybridrel&format=json`;
    await checkRobots(url);
    return sharedNews((JSON.parse((await get(url)).text) as { articles?: { title: string; url: string; domain: string }[] }).articles ?? [], r.words).slice(0, r.limit);
  }
  await checkRobots(r.url);
  if (r.kind === "google-topic") return topicHeadlines((await get(r.url)).text, r.words).slice(0, r.limit).map((title) => ({ title, url: r.url }));
  const text = (await get(r.url)).text;
  if (r.kind === "digest") return digestLeads(text, r.url, Date.now()).slice(0, r.limit);
  const items = parseFeed(text, r.url);
  if (r.kind === "feed") return items.slice(0, r.limit).map(({ title, url }) => ({ title, url }));
  // These skip weekends and holidays, and an old issue has nothing to add.
  return items.slice(0, 1).filter((i) => i.published && Date.now() - Date.parse(i.published) < 3 * 86_400_000).flatMap((i) => topStories(i.title).map((title) => ({ title, url: i.url }))).slice(0, r.limit);
}

function hnItems(json: string, minPoints: number): Item[] {
  const { hits } = JSON.parse(json) as { hits: { title: string; url?: string; points: number; objectID: string; created_at: string }[] };
  return hits.filter((h) => h.url && h.points >= minPoints).sort((a, b) => b.points - a.points)
    .map((h) => ({ title: h.title, url: h.url!, published: day(h.created_at), excerpt: "", authors: [], points: h.points, discussionUrl: `https://news.ycombinator.com/item?id=${h.objectID}` }));
}
function paperItems(json: string, minPoints: number): Item[] {
  const rows = JSON.parse(json) as { publishedAt: string; paper: { id: string; title: string; summary: string; upvotes: number; authors: { name: string }[]; submittedOnDailyAt?: string } }[];
  return rows.filter((r) => r.paper.upvotes >= minPoints).sort((a, b) => b.paper.upvotes - a.paper.upvotes)
    .map(({ publishedAt, paper: p }) => ({ title: clean(p.title), url: `https://arxiv.org/abs/${p.id}`, published: day(p.submittedOnDailyAt ?? publishedAt), excerpt: clean(p.summary).slice(0, 700), authors: p.authors.map((a) => a.name), points: p.upvotes }));
}
/** What Hacker News discussed most on a past day (UTC). */
export async function storiesOn(date: string, minPoints: number, tag: "story" | "show_hn" = "story"): Promise<Item[]> {
  const from = Date.parse(date) / 1000;
  const url = `https://hn.algolia.com/api/v1/search?tags=${tag}&numericFilters=${encodeURIComponent(`created_at_i>=${from},created_at_i<${from + 86_400},points>=${minPoints}`)}&hitsPerPage=60`;
  await checkRobots(url);
  return hnItems((await get(url)).text, minPoints);
}
/** The Hugging Face papers list of a past day. */
export async function papersOn(date: string, minPoints: number): Promise<Item[]> {
  const url = `https://huggingface.co/api/daily_papers?date=${date}&limit=60`;
  await checkRobots(url);
  return paperItems((await get(url)).text, minPoints);
}

/** Everything a source lists now, before any filtering by age or history. `last` is when the last run was, for lists that go on from there. */
export async function listItems(s: SourceConfig, last: string | null = null): Promise<Item[]> {
  switch (s.kind) {
    case "feed": return parseFeed((await get(s.url)).text, s.url);
    case "google-news": {
      const xml = (await get(s.url)).text;
      const hosts = [...xml.matchAll(/<source url="([^"]+)"/g)].map((m) => new URL(m[1]).hostname.replace(/^(www|m)\./, ""));
      return parseFeed(xml, s.url).map((i, n) => ({ ...i, title: i.title.replace(/ - [^-]+$/, ""), excerpt: "", publisher: hosts[n] }));
    }
    case "hackernews":
      if (s.list === "new") return (await pool(windowsSince(last, Date.now()), 2, async (w) => hnItems((await get(hnNew(w))).text, 0))).flat();
      return hnItems((await get(hnList(s))).text, s.minPoints).map((i) => ({ ...i, title: i.title.replace(/^Show HN:\s*/, "") }));
    case "hf-papers": return paperItems((await get(HF_PAPERS)).text, s.minPoints);
    case "github-releases": {
      const lists = await pool(s.repos, 4, async (repo) => { try { await checkRobots(releasesOf(repo)); return parseReleases((await get(releasesOf(repo))).text, repo); } catch (e) { return e as Error; } });
      if (lists.every((l) => l instanceof Error)) throw lists[0];
      return lists.flatMap((l) => (l instanceof Error ? [] : l));
    }
    case "github-trending": {
      const { document } = parseHTML((await get(TRENDING)).text);
      return [...document.querySelectorAll("article")].flatMap((a): Item[] => {
        const path = a.querySelector("h2 a")?.getAttribute("href");
        return path && /^\/[^/]+\/[^/]+$/.test(path) ? [{ title: path.slice(1), url: `https://github.com${path}`, published: null, excerpt: clean(a.querySelector("p")?.textContent ?? ""), authors: [path.split("/")[1]] }] : [];
      });
    }
    case "page": {
      const page = await get(s.url);
      const { document } = parseHTML(page.text);
      const want = new RegExp(s.links);
      const urls = [...new Set([...document.querySelectorAll("a[href]")].flatMap((a) => {
        const href = a.getAttribute("href")!;
        if (!URL.canParse(href, page.url)) return [];
        const u = new URL(href, page.url);
        return u.host === new URL(page.url).host && want.test(u.pathname) ? [u.origin + u.pathname] : [];
      }))].slice(0, s.limit);
      // These lists rarely say when something was posted, so ask each article.
      const items = await pool(urls, 4, async (url): Promise<Item | null> => {
        try { const a = parseArticle((await get(url)).text); return { title: a.title, url, published: a.published ?? dateIn(a.title, url), excerpt: a.text.slice(0, 700), authors: a.authors }; } catch { return null; }
      });
      if (!urls.length) throw new Error("no article links matched “links”");
      if (items.every((i) => !i)) throw new Error("none of its articles could be opened");
      return items.filter((i): i is Item => Boolean(i?.title));
    }
  }
}
