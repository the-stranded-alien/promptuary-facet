import "server-only";
import fs from "node:fs";
import path from "node:path";
import { artFor } from "./art";
import { FACETS, storiesIn } from "./facets";
import { parseEditions, parseStats } from "./load";
import { rank } from "./rank";
import type { Edition, EditionMeta } from "./schema";
import { toDocs, type SearchDoc } from "./search";
import { weeksOf, type Week } from "./week";

/** The browser tests build with their own fixed content, so a new edition can't break them. */
const content = path.join(process.cwd(), process.env.FACET_CONTENT ?? "content");
const dir = path.join(content, "editions");
let cache: Edition[] | null = null;

/** Every edition, newest first. Throws with the file name when one is invalid, which fails the build. */
export function getEditions(): Edition[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((name) => ({ name, text: fs.readFileSync(path.join(dir, name), "utf8") }));
  cache = parseEditions(files);
  return cache;
}
export const getEdition = (day: string) => getEditions().find((e) => e.date === day);
export const getMetas = (): EditionMeta[] => getEditions().map((e) => {
  const stories = rank(e.stories);
  return { date: e.date, number: e.number, title: e.title, lead: stories[0].title, count: stories.length, art: artFor(stories[0]), topics: stories.map((s) => s.topic), facets: Object.fromEntries(FACETS.map((f) => [f.id, storiesIn(e.stories, f).length]).filter(([, n]) => n)) };
});
export function getStats() {
  const file = path.join(content, "stats.jsonl");
  return fs.existsSync(file) ? parseStats(fs.readFileSync(file, "utf8")) : [];
}
export const getYears = () => [...new Set(getEditions().map((e) => e.date.slice(0, 4)))];
let weeks: { from: Edition[]; list: Week[] } | null = null;
export function getWeeks(): Week[] {
  const from = getEditions();
  if (weeks?.from !== from) weeks = { from, list: weeksOf(from) };
  return weeks.list;
}
let docs: { from: Edition[]; list: SearchDoc[] } | null = null;
export function getDocs(): SearchDoc[] {
  const from = getEditions();
  if (docs?.from !== from) docs = { from, list: toDocs(from) };
  return docs.list;
}
