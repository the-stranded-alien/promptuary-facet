import { z } from "zod";
import { checkEdition, describeIssue, isDay, type Edition } from "./schema";

export function parseEditions(files: { name: string; text: string }[]): Edition[] {
  const out: Edition[] = [];
  const owner = new Map<string, string>();
  for (const { name, text } of [...files].sort((a, b) => a.name.localeCompare(b.name))) {
    const fail = (why: string): never => { throw new Error(`content/editions/${name}: ${why}`); };
    let raw: unknown;
    try { raw = JSON.parse(text); } catch (e) { fail(`not valid JSON (${(e as Error).message})`); }
    const { edition, issues } = checkEdition(raw);
    if (!edition) return fail(issues.map(describeIssue).join("; "));
    if (name !== `${edition.date}.json`) fail(`the file name must match its date, ${edition.date}.json`);
    // Bookmarks and notes are keyed by story id, so an id can only be used once across all editions.
    for (const s of edition.stories) {
      const other = owner.get(s.id);
      if (other) fail(`story id “${s.id}” is already used in ${other}`);
      owner.set(s.id, name);
    }
    out.push({ ...edition, number: out.length + 1 });
  }
  return out.reverse();
}

const statSchema = z.strictObject({
  date: z.string().refine(isDay, "Use YYYY-MM-DD"),
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  costUsd: z.number().nonnegative(),
});
export type StatRow = z.infer<typeof statSchema>;

export function parseStats(text: string): StatRow[] {
  const rows = text.split("\n").map((l, i) => ({ l: l.trim(), n: i + 1 })).filter((x) => x.l).map(({ l, n }) => {
    let raw: unknown;
    try { raw = JSON.parse(l); } catch { throw new Error(`content/stats.jsonl line ${n}: not valid JSON`); }
    const r = statSchema.safeParse(raw);
    if (!r.success) throw new Error(`content/stats.jsonl line ${n}: ${r.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    return r.data;
  });
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}
