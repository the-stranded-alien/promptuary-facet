/** The rules of publishing, with no network, disk or clock, so they can be tested. */
import { z } from "zod";
import { ARTS, type ArtId } from "../lib/art";
import { domainOf, slugify } from "../lib/format";
import { importanceOf, isUseful } from "../lib/rank";
import { checkEdition, describeIssue, type EditionFile } from "../lib/schema";
import { TAGS, type SourceId, type TagId } from "../lib/taxonomy";

export interface Item { title: string; url: string; published: string | null; excerpt: string; authors: string[]; points?: number; discussionUrl?: string; publisher?: string }
export interface Candidate extends Item { key: string; source: string; group: SourceId }
export interface Collected {
  day: string; at: string; candidates: Candidate[];
  /** How many new articles each source offered, and the ones that couldn't be reached. */
  offered?: Record<string, number>; failed?: string[];
  /** What the reference pages lead with. Pointers only: nothing on Facet comes from them. */
  leads?: Lead[];
}
export interface Lead { key: string; title: string; url: string }

/**
 * Which day's page a run writes to. A run just before midnight writes tomorrow's page, and a late start
 * after midnight must land on the same page, so the answer is the local date six hours from now.
 */
export const targetDay = (now: Date, timeZone: string) => localDay(new Date(now.getTime() + 6 * 3_600_000), timeZone);
export function localDay(at: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

const TRACKING = /^(utm_|mc_|fbclid$|gclid$|ref$|ref_src$|source$|cmpid$|campaign$)/i;
/** The same article always gives the same text, whichever link it came from. */
export function canonicalUrl(input: string): string {
  const u = new URL(input);
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
  let path = u.pathname.replace(/\/+$/, "").replace(/\/index\.html?$/, "");
  if (host === "arxiv.org") path = path.replace(/^\/(pdf|html)\//, "/abs/").replace(/(\.pdf|v\d+)+$/, "");
  if (host === "github.com") path = path.toLowerCase();
  const query = [...u.searchParams].filter(([k]) => !TRACKING.test(k)).sort().map(([k, v]) => `${k}=${v}`).join("&");
  return host + path + (query ? `?${query}` : "");
}
/** The link without its tracking codes. */
export function tidyUrl(input: string): string {
  const u = new URL(input);
  for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
  return u.href;
}
/** One paper has several addresses, so papers are also matched by their arXiv number. */
export function paperId(url: string): string | null {
  return /(?:arxiv\.org\/(?:abs|pdf|html)|huggingface\.co\/papers)\/(\d{4}\.\d{4,5})/.exec(url)?.[1] ?? null;
}

const words = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
/** True when two titles are nearly the same words. Short titles have to match exactly. */
export function sameTitle(a: string, b: string): boolean {
  const [x, y] = [new Set(words(a)), new Set(words(b))];
  if (!x.size || !y.size) return false;
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared / Math.max(x.size, y.size) >= (Math.min(x.size, y.size) < 5 ? 1 : 0.8);
}

/** Half-day windows from the last run until now: at least one, at most two days. One Hacker News answer holds at most 1000 posts. */
export function windowsSince(last: string | null, now: number): [number, number][] {
  const end = Math.floor(now / 1000), half = 43_200;
  const from = Math.max(end - 4 * half, Math.min(end - half, last ? Math.floor(Date.parse(last) / 1000) : end - 2 * half));
  return Array.from({ length: Math.ceil((end - from) / half) }, (_, n) => [Math.max(from, end - (n + 1) * half), end - n * half]);
}

/** Tells whether something was already published, or already seen in this run. */
export class Known {
  private urls = new Set<string>();
  private titles: string[] = [];
  add(s: { url: string; title: string }) { this.urls.add(canonicalUrl(s.url)); const p = paperId(s.url); if (p) this.urls.add(p); this.titles.push(s.title); }
  has(s: { url: string; title: string }): boolean {
    const p = paperId(s.url);
    return this.urls.has(canonicalUrl(s.url)) || (p !== null && this.urls.has(p)) || this.titles.some((t) => sameTitle(t, s.title));
  }
}
export function knownFrom(editions: EditionFile[]): Known {
  const k = new Known();
  for (const e of editions) for (const s of e.stories) { k.add(s); for (const a of s.also ?? []) k.add({ url: a.url, title: "" }); }
  return k;
}

// Matches from the start of a word, so “agent” finds “agents”. Very short ones, such as “AI”, have to be the whole word.
const word = (w: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}${w.length < 4 ? "(?![\\p{L}\\p{N}])" : ""}`, "iu");
export function wanted(i: Item, rules: { include?: string[]; exclude?: string[] }): boolean {
  const text = `${i.title} ${i.excerpt}`;
  return (!rules.include || rules.include.some((w) => word(w).test(text))) && !rules.exclude?.some((w) => word(w).test(text));
}
/** `needsDate` is for pages that also list old articles, where no date may mean years ago. */
export function fresh(i: Item, now: Date, maxAgeHours: number, needsDate = false): boolean {
  if (!i.published) return !needsDate;
  const age = now.getTime() - Date.parse(i.published);
  return age <= maxAgeHours * 3_600_000 && age > -24 * 3_600_000;
}
/**
 * For articles found by searching. Many pages give a day without a time, which reads as midnight,
 * so those count from the end of that day.
 */
export function justOut(published: string | null, now: Date, maxAgeHours: number): boolean {
  if (!published) return false;
  const dayOnly = published.endsWith("T00:00:00.000Z") ? 24 * 3_600_000 : 0;
  const age = now.getTime() - Date.parse(published);
  return age - dayOnly <= maxAgeHours * 3_600_000 && age > -24 * 3_600_000;
}

/** True when `site` is the host itself or a parent of it. */
export const onSite = (host: string, site: string) => host === site || host.endsWith(`.${site}`);

/** Whether a robots.txt lets an assistant acting for a person open this path. The group for Claude-User wins over the one for everyone. */
export function robotsAllow(robots: string, path: string, agent = "claude-user"): boolean {
  const groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[] = [];
  let open = false;
  for (const line of robots.split(/\r?\n/)) {
    const m = /^\s*(user-agent|allow|disallow)\s*:\s*([^#]*)/i.exec(line);
    if (!m) continue;
    const [key, value] = [m[1].toLowerCase(), m[2].trim()];
    if (key === "user-agent") {
      if (!open) groups.push({ agents: [], rules: [] });
      open = true;
      groups.at(-1)!.agents.push(value.toLowerCase());
    } else {
      open = false;
      if (value) groups.at(-1)?.rules.push({ allow: key === "allow", path: value });
    }
  }
  const own = groups.filter((g) => g.agents.includes(agent));
  const rules = (own.length ? own : groups.filter((g) => g.agents.includes("*"))).flatMap((g) => g.rules);
  const hit = rules
    .filter((r) => new RegExp(`^${r.path.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\$(?!$)/g, "\\$")}`).test(path))
    .sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow))[0];
  return hit?.allow ?? true;
}

/** The longest run of words the text shares with the article, when it's long enough to be copying. */
export function copiedWords(text: string, article: string, limit = 12): string | null {
  const t = words(text);
  const a = ` ${words(article).join(" ")} `;
  for (let i = 0; i + limit <= t.length; i++) {
    const run = t.slice(i, i + limit).join(" ");
    if (a.includes(` ${run} `)) return run;
  }
  return null;
}

/**
 * Whether a version is worth a look: not a test version, and not a small fix such as 4.2.7. Versions numbered by date
 * don't say which is which, so those count.
 */
export function bigVersion(tag: string): boolean {
  if (/(^|[^a-z])(alpha|beta|rc|canary|nightly|preview|dev|next|insiders|snapshot)|\d(a|b|rc)\d+$/i.test(tag)) return false;
  const v = /(\d+)\.(\d+)(?:\.(\d+))?/.exec(tag);
  if (!v) return /\d/.test(tag);
  return Number(v[1]) >= 2000 || !Number(v[3] ?? 0);
}

/** Groups of articles whose titles share most of their telling words, so they may be about the same event. */
export function sameEvent(items: { key: string; title: string }[]): string[][] {
  const telling = items.map((i) => ({ key: i.key, all: words(i.title), words: new Set(words(i.title).filter((w) => w.length > 3 || /\d/.test(w))) }));
  // “Pi Roam” is the same as “Acme releases Pi Roam, an open agent system”.
  const inside = (a: string[], b: string[]) => a.length >= 2 && a.length <= 5 && ` ${b.join(" ")} `.includes(` ${a.join(" ")} `);
  const groups: string[][] = [];
  telling.forEach((a, n) => {
    if (groups.some((g) => g.includes(a.key))) return;
    const near = telling.slice(n + 1).filter((b) => { const shared = [...a.words].filter((w) => b.words.has(w)).length; return (shared >= 3 && shared / Math.min(a.words.size, b.words.size) >= 0.5) || inside(a.all, b.all) || inside(b.all, a.all); });
    if (near.length) groups.push([a.key, ...near.map((b) => b.key)]);
  });
  return groups;
}

/** The stories in a newsletter's issue title, such as “Claude blocks research 🛑, building hardware in Shenzhen 🛠️”. */
export const topStories = (title: string) => title.split(/,\s+/).map((s) => s.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").trim()).filter((s) => s.length > 3);

/** Events that three outlets report, with at least two headlines of their own, most reported first. One syndicated text doesn't count. */
export function sharedNews<T extends { title: string; url: string; domain: string }>(articles: T[], about: string[]): { title: string; url: string }[] {
  const byTitle = new Map<string, { title: string; url: string; sites: Set<string> }>();
  for (const a of articles) {
    const title = a.title.replace(/\s+([,.:;!?’'])/g, "$1").replace(/\s+-\s+/g, "-").replace(/\s*(\||\s–\s).*$/, "").replace(/\s+/g, " ").trim();
    if (!wanted({ title, url: a.url, published: null, excerpt: "", authors: [] }, { include: about })) continue;
    const same = words(title).join(" ");
    const e = byTitle.get(same) ?? { title, url: a.url, sites: new Set<string>() };
    e.sites.add(a.domain);
    byTitle.set(same, e);
  }
  const all = [...byTitle.values()];
  return sameEvent(all.map((a, n) => ({ key: String(n), title: a.title })))
    .map((g) => { const same = g.map((k) => all[Number(k)]); return { ...same[0], sites: new Set(same.flatMap((a) => [...a.sites])).size }; })
    .filter((g) => g.sites >= 3).sort((a, b) => b.sites - a.sites).map(({ title, url }) => ({ title, url }));
}

const NUMBER_WORDS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred".split(" ");
const wordValue = (w: string) => { const i = NUMBER_WORDS.indexOf(w); return i < 0 ? null : i <= 20 ? i : i === 28 ? 100 : (i - 18) * 10; };
/** Names anyone may use without the article saying them. */
const COMMON = new Set("ai api cpu gpu sql llm http https url os us uk eu pc app web internet english january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday".split(" "));
const digits = (s: string) => s.replace(/(\d),(?=\d{3})/g, "$1");
/**
 * Numbers and names in the text that the article doesn't have. Rounding is fine (9,112 may become "about 9,100"),
 * and so are "nine" for 9 and 1.3 million for 1,300,000. Working out a new number isn't.
 */
export function notInArticle(text: string, article: string): string[] {
  const has = digits(article);
  const bag = words(article);
  const seen = new Set(bag);
  const numbers = [...has.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0])).concat(bag.flatMap((w) => wordValue(w) ?? []));
  const initials = bag.map((w) => w[0]).join("");
  const out = new Set<string>();

  for (const [raw] of digits(text).matchAll(/\d+(?:\.\d+)*/g)) {
    if (new RegExp(`(^|[^\\d.])${raw.replace(/\./g, "\\.")}($|[^\\d])`).test(has)) continue;
    const v = Number(raw);
    if (Number.isNaN(v)) { out.add(raw); continue; }
    const unit = raw.includes(".") ? 10 ** -raw.split(".")[1].length : 10 ** (/0*$/.exec(raw)![0].length);
    const slack = Math.min(unit / 2, Math.max(v * 0.03, 0)) + 1e-9;
    if (!numbers.some((n) => [1, 1e3, 1e6, 1e9, 1e-3, 1e-6, 1e-9].some((s) => Math.abs(n * s - v) <= slack))) out.add(raw);
  }
  // A capital at the start of a sentence says nothing, so those words only count when they have another capital or a digit inside.
  for (const m of text.matchAll(/(^|[.!?:]["”’)]*\s+|\n+|[^\p{L}\p{N}])(\p{Lu}[\p{L}\p{N}]*)/gu)) {
    const name = m[2];
    const starts = m[1] === "" || /[.!?:\n]/.test(m[1]);
    if (name.length < 2 || (starts && !/.[\p{Lu}\p{N}]/u.test(name))) continue;
    const w = words(name)[0];
    if (!w || COMMON.has(w) || COMMON.has(w.replace(/s$/, "")) || seen.has(w)) continue;
    const stem = w.replace(/(es|s)$/, "");
    if (stem.length >= 3 && bag.some((x) => x.startsWith(stem) || (x.length >= 4 && stem.startsWith(x)))) continue;
    if (/^\p{Lu}{2,5}s?$/u.test(name) && initials.includes(stem)) continue;
    out.add(name);
  }
  return [...out];
}

/* ── What Claude writes ────────────────────────────────────────────── */
const score = z.number().min(1).max(10);
const yes = z.literal(true, "Every answer has to be yes. If it isn't, list the article under “passed” instead");
const reason = z.string().trim().min(15).max(400);
const pickSchema = z.strictObject({
  key: z.string(),
  /** Only for Google News, whose links don't lead to the publisher. */
  url: z.string().optional(),
  title: z.string().trim().min(3).max(140),
  authors: z.array(z.string().trim().min(1)).max(12).default([]),
  type: z.string(), topic: z.string(),
  tags: z.array(z.enum(TAGS.map((t) => t.id) as [TagId, ...TagId[]])).default([]),
  art: z.enum(ARTS.map((a) => a.id) as [ArtId, ...ArtId[]]).optional(),
  whyRead: z.string().trim().min(40).max(320),
  /** What happened, in one sentence. */
  gist: z.string().trim().min(30).max(130),
  summary: z.string().trim().min(80).max(1200).optional(),
  scores: z.strictObject({ interest: score, depth: score, novelty: score, utility: score }),
  /** Why it's relevant. Kept with the run, not shown on the site. */
  relevant: z.strictObject({ useful: yes, new: yes, substance: yes, because: reason }),
  /** How much it changes for readers. */
  impact: score,
  /** True when the people who did the work wrote it. */
  original: z.boolean(),
  /** Keys of other articles about the same event. */
  also: z.array(z.string()).max(8).default([]),
  /** The story for people who don't write code. Leave it out when it doesn't matter to them. */
  plain: z.strictObject({ title: z.string().trim().min(3).max(140), whyRead: z.string().trim().min(40).max(320), summary: z.string().trim().min(80).max(900).optional() }).optional(),
});
export const picksSchema = z.strictObject({
  /** Needed when the page is new. On an existing page, leave it out to keep the title. */
  edition: z.strictObject({ title: z.string().trim().min(3).max(60), intro: z.string().trim().min(40).max(500) }).optional(),
  stories: z.array(pickSchema),
  /** Every article that was read and not picked, with the reason. */
  passed: z.array(z.strictObject({ key: z.string(), reason })).default([]),
  /** One answer for every lead from the reference pages: the article about it, or why there isn't one. */
  /** The words searched for, one line for each subject under `search.topics`. Kept with the run. */
  searches: z.array(z.string().trim().min(5).max(200)).default([]),
  /** Why there are fewer stories, or fewer articles read, than the config aims for. */
  short: reason.optional(),
  leads: z.array(z.union([z.strictObject({ lead: z.string(), key: z.string() }), z.strictObject({ lead: z.string(), reason: z.string().trim().min(5).max(200) })])).default([]),
});
export type Picks = z.infer<typeof picksSchema>;
/** What was read for a story: the whole article, or only the feed's description. */
export interface Reading { full: boolean; url: string; text: string }
/** What a run decided and why, kept in content/runs/ so a bad pick can be traced. */
export interface RunLog {
  day: string; at: string; offered: Record<string, number>; failed: string[];
  picked: { id: string; source: string; url: string; because: string; impact: number; importance: number; also: { source: string; url: string }[] }[];
  passed: { source: string; title: string; url: string; reason: string }[];
  /** Only the link to the reference page is kept, never its headline. */
  leads?: { lead: string; url: string; result: "picked" | "passed" | "none"; reason?: string }[];
  searches?: string[];
  read?: number;
  short?: string;
}
/** What a scheduled run has to do before it may publish. */
export interface Aim { stories: number; read: number; searches: number }
type Result = { edition: EditionFile; log: RunLog; problems: [] } | { edition: null; problems: string[] };

/**
 * Adds the picks to the day's edition, or lists everything wrong with them. Never changes stories already there.
 * There's no limit on how many. With an `aim`, a thin run has to say why, and news can't take over the page.
 */
export function applyPicks(args: { collected: Collected; picks: Picks; readings: Map<string, Reading>; editions: EditionFile[]; aim?: Aim }): Result {
  const { collected, picks, readings, editions, aim } = args;
  const problems: string[] = [];
  const byKey = new Map(collected.candidates.map((c) => [c.key, c]));
  const known = knownFrom(editions);
  const ids = new Set(editions.flatMap((e) => e.stories.map((s) => s.id)));
  const existing = editions.find((e) => e.date === collected.day);
  if (!picks.stories.length) problems.push("No stories were picked.");
  if (!existing && !picks.edition) problems.push(`${collected.day} is a new page, so it needs an edition title and intro.`);

  if (aim) {
    if (picks.searches.length < aim.searches) problems.push(`You listed ${picks.searches.length} searches. Search for each of the ${aim.searches} subjects under “search.topics”, and list what you searched for under “searches”.`);
    const thin = [picks.stories.length < aim.stories && `${picks.stories.length} stories, and a run aims for at least ${aim.stories}`, readings.size < Math.min(aim.read, collected.candidates.length) && `${readings.size} articles read, and a run reads at least ${aim.read}`].filter(Boolean);
    if (thin.length && !picks.short) problems.push(`This is a thin run: ${thin.join("; ")}. Read more of the list, starting with releases, tools and techniques. If there really is nothing more worth publishing, say why under “short”.`);
    const all = [...(existing?.stories ?? []), ...picks.stories];
    const useful = all.filter((s) => isUseful(s.type)).length;
    const isNews = (s: { type: string }) => s.type === "news" || s.type === "opinion";
    const news = all.filter(isNews).length;
    // One is always fine, so a page that starts with big news isn't stuck.
    if (picks.stories.filter(isNews).length > 1 && news * 2 > useful) problems.push(`The page would have ${news} news stories and essays and ${useful} to use or learn from. Have at least two of those for each news story: find more releases, tools, guides and techniques, or pass on the weakest news. Don't change a story's type to get past this.`);
  }

  const stories: unknown[] = [];
  const picked: RunLog["picked"] = [];
  const used = new Set(picks.stories.map((p) => p.key));
  for (const p of picks.stories) {
    const bad = (why: string) => problems.push(`“${p.title}”: ${why}`);
    const c = byKey.get(p.key);
    if (!c) { bad(`“${p.key}” isn't one of the collected articles.`); continue; }
    const reading = readings.get(p.key);
    if (!reading) { bad(`read it first: npm run read -- ${p.key}`); continue; }
    if (p.url && !c.publisher) bad("only Google News stories can set their own url.");
    const url = c.publisher ? reading.url : c.url;
    if (c.publisher && canonicalUrl(url).split(/[/?]/)[0] !== c.publisher) bad(`the link must be on ${c.publisher}.`);
    if (known.has({ url, title: p.title }) || known.has({ url, title: c.title })) { bad("already published, or picked twice."); continue; }
    known.add({ url, title: p.title });
    if (!reading.full && (p.summary || p.plain?.summary)) bad("only the feed's description could be read, so leave out the summary.");

    const plain = p.plain ? [p.plain.title, p.plain.whyRead, p.plain.summary ?? ""] : [];
    const copied = copiedWords([p.whyRead, p.gist, p.summary ?? "", ...plain].join("\n"), reading.text);
    if (copied) bad(`this is copied from the article, use your own words: “${copied}”`);
    const invented = notInArticle([p.whyRead, p.gist, p.summary ?? "", ...plain].join("\n"), [c.title, c.excerpt, c.authors.join(" "), p.authors.join(" "), url, reading.text].join("\n"));
    if (invented.length) bad(`the article doesn't have ${invented.map((x) => `“${x}”`).join(", ")}. Check each one, then use the article's own numbers and names or leave it out.`);

    const also: Candidate[] = [];
    for (const key of p.also) {
      const a = byKey.get(key);
      if (!a) bad(`“${key}” under “also” isn't one of the collected articles.`);
      else if (used.has(key)) bad(`“${key}” is picked or listed under “also” twice.`);
      else if (a.publisher) bad(`“${key}” is from Google News, whose links don't lead to the publisher.`);
      else { used.add(key); also.push(a); known.add({ url: a.url, title: a.title }); }
    }
    // Votes on Hugging Face are far rarer than points on Hacker News.
    const points = Math.max(0, ...[c, ...also].map((x) => (x.points ?? 0) * (x.source === "hf-papers" ? 4 : 1))) || undefined;
    const importance = importanceOf({ impact: p.impact, points, also: also.length, original: p.original, age: c.published ? Math.max(0, (Date.parse(collected.at) - Date.parse(c.published)) / 3_600_000) : undefined, type: p.type });
    const discussionUrl = c.discussionUrl ?? also.find((a) => a.discussionUrl)?.discussionUrl;

    let id = slugify(p.title) || p.key;
    for (let i = 2; ids.has(id); i++) id = `${slugify(p.title) || p.key}-${i}`;
    ids.add(id);
    stories.push({
      id, title: p.title, url, authors: p.authors, source: c.group, type: p.type, topic: p.topic, ...(p.tags.length ? { tags: p.tags } : {}), ...(p.art ? { art: p.art } : {}),
      whyRead: p.whyRead, ...(p.summary ? { summary: p.summary } : {}), gist: p.gist, ...(p.plain ? { plain: p.plain } : {}), scores: p.scores, importance,
      ...(c.published ? { published: c.published } : {}), ...(also.length ? { also: also.map((a) => ({ url: a.url, name: domainOf(a.url) })) } : {}), ...(discussionUrl ? { discussionUrl } : {}),
    });
    picked.push({ id, source: c.source, url, because: p.relevant.because, impact: p.impact, importance, also: also.map((a) => ({ source: a.source, url: a.url })) });
  }

  const passed: RunLog["passed"] = [];
  for (const x of picks.passed) {
    const c = byKey.get(x.key);
    if (!c) problems.push(`“${x.key}” under “passed” isn't one of the collected articles.`);
    else if (used.has(x.key)) problems.push(`“${x.key}” is both picked and passed.`);
    else { used.add(x.key); passed.push({ source: c.source, title: c.title, url: c.url, reason: x.reason }); }
  }
  const open = [...readings.keys()].filter((k) => byKey.has(k) && !used.has(k));
  if (open.length) problems.push(`You read ${open.join(", ")} but didn't decide. Pick each one, list it under a story's “also”, or list it under “passed” with the reason.`);

  const leads: NonNullable<RunLog["leads"]> = [];
  const chosen = new Set(picks.stories.flatMap((p) => [p.key, ...p.also]));
  const answers = new Map(picks.leads.map((l) => [l.lead, l]));
  for (const l of answers.keys()) if (!collected.leads?.some((x) => x.key === l)) problems.push(`“${l}” under “leads” isn't one of the leads.`);
  const unanswered: string[] = [];
  for (const { key: lead, url } of collected.leads ?? []) {
    const a = answers.get(lead);
    if (!a) unanswered.push(lead);
    else if ("reason" in a) leads.push({ lead, url, result: "none", reason: a.reason });
    else if (!used.has(a.key)) problems.push(`“${lead}” points to “${a.key}”, which you neither picked nor passed.`);
    else leads.push({ lead, url, result: chosen.has(a.key) ? "picked" : "passed" });
  }
  if (unanswered.length) problems.push(`These leads have no answer: ${unanswered.join(", ")}. Under “leads”, give the key of the article about each, or the reason there isn't one.`);

  if (problems.length) return { edition: null, problems };
  const { edition, issues } = checkEdition({
    date: collected.day,
    title: picks.edition?.title ?? existing!.title,
    ...(picks.edition?.intro ?? existing?.intro ? { intro: picks.edition?.intro ?? existing?.intro } : {}),
    stories: [...(existing?.stories ?? []), ...stories],
  });
  if (!edition) return { edition: null, problems: issues.map(describeIssue) };
  return { edition, log: { day: collected.day, at: collected.at, offered: collected.offered ?? {}, failed: collected.failed ?? [], picked, passed, ...(leads.length ? { leads } : {}), ...(picks.searches.length ? { searches: picks.searches } : {}), ...(aim ? { read: readings.size } : {}), ...(picks.short ? { short: picks.short } : {}) }, problems: [] };
}

export interface SourceRow { id: string; runs: number; offered: number; picked: number; merged: number; passed: number; failed: number; say: string }
/**
 * How each source has done over the logged runs, with a word about the ones that need a look, the sites that
 * searching keeps finding, and how many of the reference pages' leads became stories.
 */
export function sourceReport(logs: RunLog[], sources: { id: string }[]): { rows: SourceRow[]; found: { site: string; picked: number }[]; leads: { picked: number; passed: number; none: number } } {
  const runs = [...logs].sort((a, b) => a.at.localeCompare(b.at));
  const sum = (f: (r: RunLog) => number) => runs.reduce((n, r) => n + f(r), 0);
  const rows = sources.map(({ id }): SourceRow => {
    const asked = runs.filter((r) => id in r.offered || r.failed.includes(id));
    const row = { id, runs: asked.length, offered: sum((r) => r.offered[id] ?? 0), picked: sum((r) => r.picked.filter((p) => p.source === id).length), merged: sum((r) => r.picked.flatMap((p) => p.also).filter((a) => a.source === id).length), passed: sum((r) => r.passed.filter((p) => p.source === id).length), failed: asked.filter((r) => r.failed.includes(id)).length };
    const last = asked.slice(-3);
    const say = last.length === 3 && last.every((r) => r.failed.includes(id)) ? "Failed in its last 3 runs. Check its address, or turn it off."
      : asked.length >= 14 && row.offered >= 20 && !row.picked && !row.merged ? "Nothing picked in a week or more. Consider turning it off."
      : asked.length >= 60 && !row.offered ? "Nothing new in a month." : "";
    return { ...row, say };
  });
  const sites = new Map<string, number>();
  for (const p of runs.flatMap((r) => r.picked.filter((x) => x.source === "web"))) { const site = new URL(p.url).hostname.replace(/^www\./, ""); sites.set(site, (sites.get(site) ?? 0) + 1); }
  const leads = { picked: 0, passed: 0, none: 0 };
  for (const l of runs.flatMap((r) => r.leads ?? [])) leads[l.result]++;
  return { rows: rows.sort((a, b) => Number(!a.say) - Number(!b.say) || b.picked - a.picked || b.offered - a.offered), found: [...sites].map(([site, picked]) => ({ site, picked })).filter((s) => s.picked >= 3).sort((a, b) => b.picked - a.picked), leads };
}
