import type { SearchDoc } from "./search";

/** Stories about the same thing stay close in time. */
const DAYS = 120;
const COMMON = new Set("about after all also and any are because been before being but can could did does for from had has have here how into its just like made make makes many more most much need new not now one only other out over read reading see than that the their them then there these they this those too two use used using want was way well were what when where which while who why will with without work works worth would you your".split(" "));
/** Whole words of three letters or more, without a plural s. */
const words = (s: string) => new Set((s.toLowerCase().normalize("NFKD").match(/[\p{L}\p{N}]{3,}/gu) ?? []).map((w) => (w.length > 4 ? w.replace(/(?<!s)s$/, "") : w)).filter((w) => !COMMON.has(w)));

interface Index { seen: Map<string, number>; of: Map<string, { doc: SearchDoc; title: Set<string>; all: Set<string> }> }
const indexes = new WeakMap<SearchDoc[], Index>();
function indexOf(docs: SearchDoc[]): Index {
  const hit = indexes.get(docs);
  if (hit) return hit;
  const index: Index = { seen: new Map(), of: new Map(docs.map((doc) => [doc.id, { doc, title: words(doc.title), all: words(`${doc.title} ${doc.why}`) }])) };
  for (const { all } of index.of.values()) for (const w of all) index.seen.set(w, (index.seen.get(w) ?? 0) + 1);
  indexes.set(docs, index);
  return index;
}

/** Stories that share telling words with this one. Rare words count for more, and the same topic a little. Fewer when little fits. */
export function related(id: string, docs: SearchDoc[], n = 3): SearchDoc[] {
  const { seen, of } = indexOf(docs);
  const me = of.get(id);
  if (!me) return [];
  const day = Date.parse(me.doc.day);
  const weight = (w: string) => Math.log(1 + docs.length / seen.get(w)!);
  return [...of.values()].filter((x) => x !== me && Math.abs(Date.parse(x.doc.day) - day) <= DAYS * 86_400_000).map((x) => {
    const shared = [...me.all].filter((w) => x.all.has(w));
    const score = shared.reduce((sum, w) => sum + weight(w) * (me.title.has(w) || x.title.has(w) ? 1.5 : 1), 0);
    // Without a word that's in both titles, or the same topic and two words, it's a coincidence.
    const same = x.doc.topic === me.doc.topic;
    const enough = shared.some((w) => me.title.has(w) && x.title.has(w)) || (same && shared.length > 1);
    return { doc: x.doc, score: enough ? score * (same ? 1.4 : 1) : 0 };
  }).filter((x) => x.score >= 5).sort((a, b) => b.score - a.score || b.doc.day.localeCompare(a.doc.day)).slice(0, n).map((x) => x.doc);
}
