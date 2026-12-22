/** npm run sources: how each source has done, from the logs in content/runs/. */
import fs from "node:fs";
import path from "node:path";
import { sourceReport, type RunLog } from "./core";
import { loadConfig, run, RUNS } from "./files";

run(() => {
  const files = fs.existsSync(RUNS) ? fs.readdirSync(RUNS).filter((f) => f.endsWith(".json") && !f.startsWith("backfill-")) : [];
  if (!files.length) return console.log("No runs logged yet. Every published run adds one.");
  const logs = files.map((f) => JSON.parse(fs.readFileSync(path.join(RUNS, f), "utf8")) as RunLog);
  const { rows, found, leads } = sourceReport(logs, loadConfig().sources.filter((s) => s.enabled));
  const cell = (v: string | number, n: number) => String(v).padStart(n);
  console.log(`${files.length} ${files.length === 1 ? "run" : "runs"} logged.\n\n${"Source".padEnd(22)}  Runs  Offered  Picked  Merged  Passed  Failed`);
  for (const r of rows) console.log(`${r.id.padEnd(22)}${cell(r.runs, 6)}${cell(r.offered, 9)}${cell(r.picked, 8)}${cell(r.merged, 8)}${cell(r.passed, 8)}${cell(r.failed, 8)}${r.say ? `   ${r.say}` : ""}`);
  if (found.length) console.log(`\nSites that searching keeps finding. Consider adding them as sources:\n${found.map((s) => `  ${s.site}, ${s.picked} picked`).join("\n")}`);
  const all = leads.picked + leads.passed + leads.none;
  if (all) console.log(`\nLeads from the reference pages: ${leads.picked} of ${all} became stories, ${leads.passed} were read and passed, ${leads.none} had no fitting article.`);
});
