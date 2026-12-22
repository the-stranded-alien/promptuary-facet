/** Sources, story types and topics. Each topic has its own brand facet, matching the pillars in brand/BRAND.md (violet is always AI, teal is dev tools). Add one here and it works everywhere: filters, Compose, feeds and email. */
export const SITE_URL = "https://news.promptuary.in";
export const HUB_URL = "https://promptuary.in/";
export const SITE_NAME = "Promptuary Newsletter";
/** Where the full name doesn't fit: phones, covers, printed pages. */
export const SHORT_NAME = "Newsletter";
export const TAGLINE = "Engineering and AI reading worth your time, with the reason to read each piece.";

export const SOURCES = [
  { id: "blogs", label: "Blogs" },
  { id: "labs", label: "AI labs" },
  { id: "papers", label: "Papers" },
  { id: "github", label: "GitHub" },
  { id: "hn", label: "Hacker News" },
  { id: "news", label: "News" },
] as const;

export const TYPES = [
  { id: "deep_dive", label: "Deep dive" },
  { id: "research", label: "Research" },
  { id: "release", label: "Release" },
  { id: "tool", label: "Tool" },
  { id: "case_study", label: "Case study" },
  { id: "incident", label: "Incident" },
  { id: "tutorial", label: "Guide" },
  { id: "opinion", label: "Essay" },
  { id: "news", label: "News" },
] as const;

export const TOPICS = [
  { id: "ai", label: "AI", facet: "violet" },
  { id: "databases", label: "Databases", facet: "magenta" },
  { id: "systems", label: "Systems", facet: "coral" },
  { id: "engineering", label: "Engineering", facet: "amber" },
  { id: "tools", label: "Dev tools", facet: "teal" },
] as const;

/** What a story means for people who run software. The “Security and outages” facet uses these. */
export const TAGS = [
  { id: "security", label: "Security" },
  { id: "reliability", label: "Reliability" },
  { id: "breaking", label: "Breaking change" },
] as const;

export type TagId = (typeof TAGS)[number]["id"];
export type SourceId = (typeof SOURCES)[number]["id"];
export type TypeId = (typeof TYPES)[number]["id"];
export type TopicId = (typeof TOPICS)[number]["id"];

export const topicFacet = (id: string) => TOPICS.find((t) => t.id === id)?.facet ?? "amber";

const find = (list: readonly { id: string; label: string }[], id: string) => list.find((x) => x.id === id)?.label ?? id;
export const sourceLabel = (id: string) => find(SOURCES, id);
export const typeLabel = (id: string) => find(TYPES, id);
export const topicLabel = (id: string) => find(TOPICS, id);
