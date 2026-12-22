/** The rules of publishing, with no network, disk or clock, so they can be tested. */
import { z } from "zod";
import { ARTS, type ArtId } from "../lib/art";
import { slugify } from "../lib/format";
import { checkEdition, describeIssue, type EditionFile } from "../lib/schema";
import type { SourceId } from "../lib/taxonomy";

export interface Item { title: string; url: string; published: string | null; excerpt: string; authors: string[]; points?: number; discussionUrl?: string; publisher?: string }
export interface Candidate extends Item { key: string; source: string; group: SourceId }
export interface Collected { day: string; at: string; candidates: Candidate[] }

/**
 * Which day's page a run writes to. A run just before midnight writes tomorrow's page, and a late start
 * after midnight must land on the same page, so the answer is the local date six hours from now.
 */
export function targetDay(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now.getTime() + 6 * 3_600_000));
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
  for (const e of editions) for (const s of e.stories) k.add(s);
  return k;
}

const word = (w: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "iu");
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

/* ── What Claude writes ────────────────────────────────────────────── */
const score = z.number().min(1).max(10);
const pickSchema = z.strictObject({
  key: z.string(),
  /** Only for Google News, whose links don't lead to the publisher. */
  url: z.string().optional(),
  title: z.string().trim().min(3).max(140),
  authors: z.array(z.string().trim().min(1)).max(12).default([]),
  type: z.string(), topic: z.string(),
  art: z.enum(ARTS.map((a) => a.id) as [ArtId, ...ArtId[]]).optional(),
  whyRead: z.string().trim().min(40).max(320),
  summary: z.string().trim().min(80).max(1200).optional(),
  scores: z.strictObject({ interest: score, depth: score, novelty: score, utility: score }),
});
export const picksSchema = z.strictObject({
  /** Needed when the page is new. On an existing page, leave it out to keep the title. */
  edition: z.strictObject({ title: z.string().trim().min(3).max(60), intro: z.string().trim().min(40).max(500) }).optional(),
  stories: z.array(pickSchema),
});
export type Picks = z.infer<typeof picksSchema>;
/** What was read for a story: the whole article, or only the feed's description. */
export interface Reading { full: boolean; url: string; text: string }

/**
 * Adds the picks to the day's edition, or lists everything wrong with them. Never changes stories already there.
 * There's no limit on how many: being relevant is the only test, and that's decided before this.
 */
export function applyPicks(args: { collected: Collected; picks: Picks; readings: Map<string, Reading>; editions: EditionFile[] }): { edition: EditionFile; problems: [] } | { edition: null; problems: string[] } {
  const { collected, picks, readings, editions } = args;
  const problems: string[] = [];
  const byKey = new Map(collected.candidates.map((c) => [c.key, c]));
  const known = knownFrom(editions);
  const ids = new Set(editions.flatMap((e) => e.stories.map((s) => s.id)));
  const existing = editions.find((e) => e.date === collected.day);
  if (!picks.stories.length) problems.push("No stories were picked.");
  if (!existing && !picks.edition) problems.push(`${collected.day} is a new page, so it needs an edition title and intro.`);

  const stories: unknown[] = [];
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
    if (!reading.full && p.summary) bad("only the feed's description could be read, so leave out the summary.");
    const copied = copiedWords(`${p.whyRead}\n${p.summary ?? ""}`, reading.text);
    if (copied) bad(`this is copied from the article, use your own words: “${copied}”`);
    let id = slugify(p.title) || p.key;
    for (let i = 2; ids.has(id); i++) id = `${slugify(p.title) || p.key}-${i}`;
    ids.add(id);
    stories.push({
      id, title: p.title, url, authors: p.authors, source: c.group, type: p.type, topic: p.topic, ...(p.art ? { art: p.art } : {}),
      whyRead: p.whyRead, ...(p.summary ? { summary: p.summary } : {}), scores: p.scores, ...(c.discussionUrl ? { discussionUrl: c.discussionUrl } : {}),
    });
  }
  if (problems.length) return { edition: null, problems };
  const { edition, issues } = checkEdition({
    date: collected.day,
    title: picks.edition?.title ?? existing!.title,
    ...(picks.edition?.intro ?? existing?.intro ? { intro: picks.edition?.intro ?? existing?.intro } : {}),
    stories: [...(existing?.stories ?? []), ...stories],
  });
  return edition ? { edition, problems: [] } : { edition: null, problems: issues.map(describeIssue) };
}
