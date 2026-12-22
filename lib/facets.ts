/** Facets are ways to read the same newsletter: each one decides which stories you see and in what order. */
import { z } from "zod";
import { rank, type SortKey } from "./rank";
import type { Story } from "./schema";
import type { SearchDoc } from "./search";
import { SOURCES, TAGS, TOPICS, TYPES } from "./taxonomy";

/** Every group that's filled in has to match, and any one choice in a group is enough. Kinds are story types and tags. */
export interface Facet {
  id: string;
  name: string;
  about: string;
  topics?: readonly string[];
  kinds?: readonly string[];
  sources?: readonly string[];
  /** Only stories with a plain-language version, and shows that version. */
  plain?: boolean;
  /** Stories with one of these words are always in, or never. Never wins. */
  always?: readonly string[];
  never?: readonly string[];
  sort: SortKey;
}

export const ALL: Facet = { id: "all", name: "All stories", about: "Every story, with the most important first.", sort: "importance" };
/** The names can change. The ids can't: they're in links, feeds and what readers chose. */
export const FACETS: readonly Facet[] = [
  ALL,
  { id: "frontier", name: "AI", about: "Only AI: new models, research, agents and the tools around them.", topics: ["ai"], sort: "importance" },
  { id: "plain-english", name: "Plain English", about: "AI and tech news for people who don't write code, in everyday words.", plain: true, sort: "importance" },
  { id: "toolbox", name: "New tools", about: "Releases, tools and guides you can use this week.", kinds: ["release", "tool", "tutorial"], sort: "importance" },
  { id: "deep-end", name: "Long reads", about: "Papers, deep dives and case studies, with the deepest first.", kinds: ["deep_dive", "research", "case_study"], sort: "depth" },
  { id: "on-call", name: "Security and outages", about: "Security, outages, postmortems and breaking changes.", kinds: ["incident", "security", "reliability", "breaking"], sort: "importance" },
];
/** Each facet has a colour of its own: the band, the chosen tab and the small cube beside its name. */
export type FacetHue = "violet" | "magenta" | "coral" | "amber" | "teal" | "ink";
const FACET_HUES: Record<string, FacetHue> = { all: "amber", frontier: "violet", "plain-english": "coral", toolbox: "teal", "deep-end": "ink", "on-call": "magenta" };
const OWN_HUES: readonly FacetHue[] = ["teal", "coral", "magenta", "amber", "ink"];
export const hueOf = (id: string): FacetHue => FACET_HUES[id] ?? OWN_HUES[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % OWN_HUES.length]!;
export const KINDS = [...TYPES, ...TAGS] as const;
export const MAX_OWN = 8;

const oneOf = (list: readonly { id: string }[]) => { const ids = list.map((x) => x.id); return z.array(z.string()).transform((a) => [...new Set(a)].filter((x) => ids.includes(x))).optional().catch(undefined); };
export const cleanWords = (a: readonly string[]) => [...new Set(a.map((w) => w.trim().replace(/\s+/g, " ").slice(0, 40)).filter(Boolean))].slice(0, 40);
const words = z.array(z.string()).transform(cleanWords).optional().catch(undefined);
/** One the reader made. Read from storage or a backup, so anything unknown is dropped instead of breaking the page. */
const ownSchema = z.object({
  id: z.string().regex(/^my-[a-z0-9-]{1,40}$/),
  name: z.string().trim().min(1).max(30),
  topics: oneOf(TOPICS), kinds: oneOf(KINDS), sources: oneOf(SOURCES), plain: z.boolean().optional().catch(undefined),
  always: words, never: words,
  sort: z.enum(["importance", "newest", "interest", "depth", "utility", "novelty"]).catch("importance"),
});
export const ownFacets = (raw: unknown): Facet[] => {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw : []).flatMap((x): Facet[] => {
    const r = ownSchema.safeParse(x);
    if (!r.success || seen.has(r.data.id)) return [];
    seen.add(r.data.id);
    return [{ ...r.data, about: "A facet you made." }];
  }).slice(0, MAX_OWN);
};

/** The parts of a story a facet looks at. */
export interface Matchable { text: string; topic: string; type: string; source: string; tags?: readonly string[]; plain?: boolean }
export const fromStory = (s: Story): Matchable => ({ text: `${s.title} ${s.whyRead} ${s.authors.join(" ")}`, topic: s.topic, type: s.type, source: s.source, tags: s.tags, plain: Boolean(s.plain) });
export const fromDoc = (d: SearchDoc): Matchable => ({ text: `${d.title} ${d.why} ${d.authors}`, topic: d.topic, type: d.type, source: d.source, tags: d.tags, plain: d.plain });

const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/[‘’]/g, "'");
/** Whole words and their plurals, so "ai" isn't found in "said" and "agent" is found in "agents". */
export function hasWord(text: string, list: readonly string[] = []): boolean {
  if (!list.length) return false;
  const t = fold(text);
  return list.some((w) => new RegExp(`(^|[^\\p{L}\\p{N}])${fold(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(s|es)?($|[^\\p{L}\\p{N}])`, "u").test(t));
}

const group = (chosen: readonly string[] | undefined, has: readonly string[]) => !chosen?.length || chosen.some((x) => has.includes(x));
export function inFacet(m: Matchable, f: Facet): boolean {
  if (hasWord(m.text, f.never)) return false;
  if (hasWord(m.text, f.always)) return true;
  // Words to always show, and nothing else chosen, means only those words.
  if (f.always?.length && !f.topics?.length && !f.kinds?.length && !f.sources?.length && !f.plain) return false;
  return (!f.plain || Boolean(m.plain)) && group(f.topics, [m.topic]) && group(f.kinds, [m.type, ...(m.tags ?? [])]) && group(f.sources, [m.source]);
}

/** A facet's stories in its own order. Plain facets get the plain-language words. */
export function storiesIn(stories: Story[], f: Facet): Story[] {
  const mine = rank(stories, f.sort).filter((s) => inFacet(fromStory(s), f));
  return f.plain ? mine.map((s) => (s.plain ? { ...s, title: s.plain.title, whyRead: s.plain.whyRead, summary: s.plain.summary, gist: undefined } : s)) : mine;
}

/** What a facet the reader made shows, such as "About AI, Databases. Never: crypto." */
export function describeFacet(f: Facet): string {
  const names = (ids: readonly string[] | undefined, list: readonly { id: string; label: string }[]) => ids?.map((i) => list.find((x) => x.id === i)?.label ?? i).join(", ");
  const say = (label: string, value?: string) => (value ? `${label} ${value}.` : "");
  return [
    say("About", names(f.topics, TOPICS)), say("Only:", names(f.kinds, KINDS)), say("From", names(f.sources, SOURCES)), f.plain ? "In plain English." : "",
    say("Always:", f.always?.join(", ")), say("Never:", f.never?.join(", ")),
  ].filter(Boolean).join(" ") || "Every story, in an order you chose.";
}
