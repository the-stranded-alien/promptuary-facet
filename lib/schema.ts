import { z } from "zod";
import { ARTS, type ArtId } from "./art";
import { SOURCES, TAGS, TOPICS, TYPES, type SourceId, type TagId, type TopicId, type TypeId } from "./taxonomy";

const ids = <T extends string>(list: readonly { id: T }[]) => list.map((x) => x.id) as [T, ...T[]];

/** A real calendar date as YYYY-MM-DD ("2026-02-31" is rejected). */
export function isDay(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function isWebUrl(s: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(s).protocol);
  } catch {
    return false;
  }
}

const daySchema = z.string().refine(isDay, "Use a real date as YYYY-MM-DD");
const urlSchema = z.string().refine(isWebUrl, "Use a full link that starts with https://");
const score = z.number().min(1, "Scores go from 1 to 10").max(10, "Scores go from 1 to 10");

export const storySchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single dashes"),
  title: z.string().trim().min(1, "Add a title"),
  url: urlSchema,
  authors: z.array(z.string().trim().min(1)).default([]),
  source: z.enum(ids<SourceId>(SOURCES)),
  type: z.enum(ids<TypeId>(TYPES)),
  topic: z.enum(ids<TopicId>(TOPICS)),
  /** The picture. Leave it out to use the story type's usual one. */
  art: z.enum(ids<ArtId>(ARTS)).optional(),
  whyRead: z.string().trim().min(1, "Say why it's worth reading"),
  summary: z.string().trim().optional(),
  /** What happened, in one sentence. The day in 30 seconds and shared links use it. */
  gist: z.string().trim().min(1).optional(),
  scores: z.strictObject({ interest: score, depth: score.optional(), novelty: score.optional(), utility: score.optional() }),
  discussionUrl: urlSchema.optional(),
  /** How much it matters today, worked out when it's published. It decides the order. */
  importance: z.number().min(0).max(10).optional(),
  /** When the article itself came out. */
  published: z.string().refine((s) => !Number.isNaN(Date.parse(s)), "Use a date and time").optional(),
  /** Other articles about the same event. */
  also: z.array(z.strictObject({ url: urlSchema, name: z.string().trim().min(1) })).optional(),
  tags: z.array(z.enum(ids<TagId>(TAGS))).optional(),
  /** The same story in everyday words, for people who don't write code. Only stories that matter to them have it. */
  plain: z.strictObject({ title: z.string().trim().min(1), whyRead: z.string().trim().min(1), summary: z.string().trim().optional() }).optional(),
});

export const editionSchema = z
  .strictObject({
    date: daySchema,
    title: z.string().trim().min(1, "Give the edition a title"),
    intro: z.string().trim().optional(),
    stories: z.array(storySchema).min(1, "Add at least one story"),
  })
  .superRefine((e, ctx) => {
    const seen = new Set<string>();
    e.stories.forEach((s, i) => {
      if (seen.has(s.id)) ctx.addIssue({ code: "custom", path: ["stories", i, "id"], message: `“${s.id}” is used twice in this edition` });
      seen.add(s.id);
    });
  });

export type Story = z.infer<typeof storySchema>;
export type EditionFile = z.infer<typeof editionSchema>;
/** An edition with its number, counted from the first one published. */
export type Edition = EditionFile & { number: number };
/** What every page knows about each edition. `facets` counts the stories in each built-in facet that has any. */
export interface EditionMeta { date: string; number: number; title: string; /** The top story's title. */ lead: string; count: number; art: ArtId; topics: TopicId[]; facets: Record<string, number> }

export interface Issue { path: (string | number)[]; message: string }

export function checkEdition(raw: unknown): { edition: EditionFile; issues: [] } | { edition: null; issues: Issue[] } {
  const r = editionSchema.safeParse(raw);
  if (r.success) return { edition: r.data, issues: [] };
  return { edition: null, issues: r.error.issues.map((i) => ({ path: i.path as (string | number)[], message: i.message })) };
}

const FIELDS: Record<string, string> = { url: "link", whyRead: "why read this", discussionUrl: "discussion link", id: "story id", utility: "usefulness" };

export function describeIssue(i: Issue): string {
  const [a, n, ...rest] = i.path;
  if (a === "stories" && typeof n === "number") return `Story ${n + 1}${rest.length ? `, ${rest.filter((r) => r !== "scores").map((r) => FIELDS[r] ?? r).join(" ")}` : ""}: ${i.message}`;
  return i.message;
}
