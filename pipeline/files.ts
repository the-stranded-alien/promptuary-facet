import fs from "node:fs";
import path from "node:path";
import { parseEditions } from "../lib/load";
import { parseConfig } from "../lib/sources";
import type { Collected } from "./core";

export const ROOT = path.resolve(import.meta.dirname, "..");
export const WORK = path.join(ROOT, ".facet");
/** What each run decided and why. */
export const RUNS = path.join(ROOT, "content/runs");
export const EDITIONS = path.join(ROOT, "content/editions");
export const loadConfig = () => parseConfig(fs.readFileSync(path.join(ROOT, "config/sources.json"), "utf8"));
/** The published editions as their files say, without the computed number. */
export const loadEditions = () => parseEditions(fs.readdirSync(EDITIONS).filter((f) => f.endsWith(".json")).map((name) => ({ name, text: fs.readFileSync(path.join(EDITIONS, name), "utf8") }))).map((e) => { const { number: _, ...file } = e; void _; return file; });
export const readingFile = (key: string) => path.join(WORK, "text", `${key}.json`);
export function loadCollected(): Collected {
  const f = path.join(WORK, "candidates.json");
  if (!fs.existsSync(f)) throw new Error("Nothing collected yet. Run: npm run collect");
  const c = JSON.parse(fs.readFileSync(f, "utf8")) as Collected;
  if (Date.now() - Date.parse(c.at) > 6 * 3_600_000) throw new Error("The collected list is more than 6 hours old. Run: npm run collect");
  return c;
}
export function save(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}
export function run(main: () => Promise<void> | void) {
  Promise.resolve().then(main).catch((e: Error) => { console.error(`\n${e.message}`); process.exitCode = 1; });
}
