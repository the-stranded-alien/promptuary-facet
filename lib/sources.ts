import { z } from "zod";
import { SOURCES, type SourceId } from "./taxonomy";

const groups = SOURCES.map((s) => s.id) as [SourceId, ...SourceId[]];
const regex = z.string().refine((s) => { try { new RegExp(s); return true; } catch { return false; } }, "Not a valid pattern");
const url = z.string().refine((s) => /^https:\/\//.test(s) && URL.canParse(s), "Use a full https:// address");

const base = {
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single dashes"),
  name: z.string().trim().min(1),
  /** The label the story gets on the site. */
  group: z.enum(groups),
  enabled: z.boolean().default(true),
  /** The most items to consider in one run, newest or most popular first. */
  limit: z.number().int().min(1).max(2000).default(40),
  /** Overrides the shared maxAgeHours. */
  maxAgeHours: z.number().positive().optional(),
  /** Keep only items whose title or description has one of these words, or drop items that do. */
  include: z.array(z.string().trim().min(1)).optional(),
  exclude: z.array(z.string().trim().min(1)).optional(),
  note: z.string().optional(),
};
const points = { minPoints: z.number().int().nonnegative().default(0) };

const sourceSchema = z.discriminatedUnion("kind", [
  /** RSS or Atom. Use this for anything that has a feed. */
  z.strictObject({ ...base, kind: z.literal("feed"), url }),
  /** A page that lists articles and has no feed. `links` is a pattern for the article paths. */
  z.strictObject({ ...base, kind: z.literal("page"), url, links: regex }),
  z.strictObject({ ...base, ...points, kind: z.literal("hackernews"), /** The front page, things people made, or every post since the last run, whatever its points. */ list: z.enum(["front_page", "show_hn", "new"]).default("front_page") }),
  z.strictObject({ ...base, ...points, kind: z.literal("hf-papers") }),
  z.strictObject({ ...base, kind: z.literal("github-trending") }),
  /** New versions of these projects, from their releases pages. Test versions and small fixes are left out. */
  z.strictObject({ ...base, kind: z.literal("github-releases"), repos: z.array(z.string().regex(/^[\w.-]+\/[\w.-]+$/, "Use owner/name")).min(1) }),
  z.strictObject({ ...base, kind: z.literal("google-news"), url }),
]);

/** Pages that say what matters today. A run uses them only as pointers to look for the original. */
const referenceBase = { id: base.id, name: base.name, limit: z.number().int().min(1).max(20).default(6), note: z.string().optional() };
const referenceSchema = z.discriminatedUnion("kind", [
  z.strictObject({ ...referenceBase, kind: z.literal("feed"), url }),
  /** A newsletter whose issue titles are its top stories, split by commas. Only the newest issue counts. */
  z.strictObject({ ...referenceBase, kind: z.literal("issues"), url }),
  /** A daily selection whose feed lists the headlines of each issue. Only the newest issue counts. */
  z.strictObject({ ...referenceBase, kind: z.literal("digest"), url }),
  /** A topic page on Google News, which its robots.txt leaves open. Its feeds and searches are closed. Only headlines with one of these words. */
  z.strictObject({ ...referenceBase, kind: z.literal("google-topic"), url: url.refine((u) => u.startsWith("https://news.google.com/topics/"), "Use a news.google.com/topics/ address"), words: z.array(z.string().trim().min(1)).min(1) }),
  /** News coverage worldwide. Only events that several outlets report, with one of these words in the headline. */
  z.strictObject({ ...referenceBase, kind: z.literal("gdelt"), words: z.array(z.string().trim().min(1)).min(1) }),
]);

export const configSchema = z.strictObject({
  timezone: z.string().refine((tz) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } }, "Not a time zone, such as Asia/Kolkata"),
  /** How old an item from a source below may be. */
  maxAgeHours: z.number().positive(),
  /** Every run also searches the web, for articles no older than this. */
  search: z.strictObject({ maxAgeHours: z.number().positive(), topics: z.array(z.string().trim().min(1)).min(1) }),
  /** What a run aims for. Publishing fewer stories than `stories`, or reading fewer articles than `read`, needs a reason. */
  aim: z.strictObject({ stories: z.number().int().positive(), read: z.number().int().positive() }),
  /** Sites that refuse automated or AI use, so their articles are never added from a search. */
  blockedSites: z.array(z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, "Use a domain, such as example.com")),
  audience: z.string().trim().min(1),
  lookFor: z.array(z.string().trim().min(1)).min(1),
  skip: z.array(z.string().trim().min(1)),
  references: z.array(referenceSchema).default([]),
  sources: z.array(sourceSchema).min(1).refine((l) => new Set(l.map((s) => s.id)).size === l.length, "Two sources have the same id"),
});
export type FacetConfig = z.infer<typeof configSchema>;
export type SourceConfig = FacetConfig["sources"][number];
export type ReferenceConfig = FacetConfig["references"][number];

export function parseConfig(text: string): FacetConfig {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch (e) { throw new Error(`config/sources.json: not valid JSON (${(e as Error).message})`); }
  const r = configSchema.safeParse(raw);
  if (r.success) return r.data;
  const list = (raw as { sources?: { id?: string }[] }).sources;
  throw new Error(r.error.issues.map((i) => {
    const [a, n, ...rest] = i.path;
    const where = a === "sources" && typeof n === "number" ? [`source “${list?.[n]?.id ?? n + 1}”`, ...rest].join(", ") : i.path.join(".");
    return `config/sources.json: ${where}: ${i.message}`;
  }).join("\n"));
}
