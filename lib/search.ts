import { sourceLabel, topicLabel, typeLabel } from "./taxonomy";
import type { Edition } from "./schema";

export interface SearchDoc { id: string; day: string; title: string; why: string; authors: string; source: string; type: string; topic: string; url: string; tags?: string[]; plain?: true }

export function toDocs(editions: Edition[]): SearchDoc[] {
  return editions.flatMap((e) => e.stories.map((s) => ({
    id: s.id, day: e.date, title: s.title, why: s.whyRead, authors: s.authors.join(", "), source: s.source, type: s.type, topic: s.topic, url: s.url, ...(s.tags?.length ? { tags: s.tags } : {}), ...(s.plain ? { plain: true as const } : {}),
  })));
}

const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

/** Every word must appear somewhere; title matches rank first, then newer editions. */
export function searchDocs(docs: SearchDoc[], query: string, limit = 40): SearchDoc[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hits: { d: SearchDoc; score: number }[] = [];
  for (const d of docs) {
    const title = fold(d.title);
    const rest = fold(`${d.why} ${d.authors} ${sourceLabel(d.source)} ${typeLabel(d.type)} ${topicLabel(d.topic)} ${d.url} ${d.day}`);
    let score = 0;
    let ok = true;
    for (const w of words) {
      if (title.startsWith(w)) score += 6;
      else if (title.includes(w)) score += 4;
      else if (rest.includes(w)) score += 1;
      else { ok = false; break; }
    }
    if (ok) hits.push({ d, score });
  }
  return hits.sort((a, b) => b.score - a.score || b.d.day.localeCompare(a.d.day)).slice(0, limit).map((h) => h.d);
}
