/**
 * npm run publish-edition            checks .facet/picks.json, writes the edition and builds the site
 * npm run publish-edition -- --push  and then commits the edition and the run's log, and pushes them to main
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { applyPicks, picksSchema, type Reading } from "./core";
import { EDITIONS, loadCollected, loadConfig, loadEditions, ROOT, run, RUNS, save, WORK } from "./files";

const git = (...a: string[]) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim();
const npm = (script: string) => execFileSync("npm", ["run", "--silent", script], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

run(async () => {
  const push = process.argv.includes("--push");
  const collected = loadCollected();
  const file = path.join(EDITIONS, `${collected.day}.json`);
  const rel = path.relative(ROOT, file);

  if (push) {
    const dirty = git("status", "--porcelain").split("\n").filter(Boolean);
    if (dirty.length) throw new Error(`Only the edition may change, but these files differ. Undo them first:\n${dirty.join("\n")}`);
    git("fetch", "origin", "main");
    git("merge", "--ff-only", "origin/main");
  }

  const picksFile = path.join(WORK, "picks.json");
  if (!fs.existsSync(picksFile)) throw new Error("Write your choices to .facet/picks.json first.");
  const parsed = picksSchema.safeParse(JSON.parse(fs.readFileSync(picksFile, "utf8")));
  if (!parsed.success) throw new Error(`.facet/picks.json:\n${parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n")}`);
  const readings = new Map<string, Reading>();
  const texts = path.join(WORK, "text");
  for (const f of fs.existsSync(texts) ? fs.readdirSync(texts) : []) if (f.endsWith(".json")) readings.set(f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(texts, f), "utf8")) as Reading);

  const before = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
  const { aim, search } = loadConfig();
  const result = applyPicks({ collected, picks: parsed.data, readings, editions: loadEditions(), aim: { ...aim, searches: search.topics.length } });
  if (!result.edition) throw new Error(`Nothing was published. Fix these and run it again:\n${result.problems.map((p) => `  ${p}`).join("\n")}`);
  const { edition, log } = result;
  const logFile = path.join(RUNS, `${collected.at.slice(0, 16).replace(":", "")}.json`);
  save(file, edition);
  save(logFile, log);
  try { npm("check"); npm("build"); } catch (e) {
    fs.rmSync(logFile, { force: true });
    if (before === null) fs.rmSync(file); else fs.writeFileSync(file, before);
    const x = e as { stdout?: string; stderr?: string };
    throw new Error(`The site didn't build, so the edition was put back as it was.\n${`${x.stdout ?? ""}${x.stderr ?? ""}`.slice(-3000)}`);
  }
  const n = parsed.data.stories.length;
  console.log(`${rel}: ${n} added, ${edition.stories.length} in all. Most important first:\n${[...log.picked].sort((a, b) => b.importance - a.importance).map((p) => `  ${p.importance.toFixed(1)}  ${p.id}`).join("\n")}`);
  if (!push) return;

  git("add", "--", rel, path.relative(ROOT, logFile));
  git("commit", "-m", `Edition ${collected.day}: add ${n} ${n === 1 ? "story" : "stories"}\n\nCo-Authored-By: Claude Code <noreply@anthropic.com>`);
  for (let tries = 1; ; tries++) {
    try { git("push", "origin", "HEAD:main"); break; } catch (e) {
      if (tries === 4) throw new Error(`The edition is committed but couldn't be pushed.\n${(e as { stderr?: string }).stderr ?? ""}`);
      await new Promise((ok) => setTimeout(ok, 2000 * 2 ** tries));
      git("fetch", "origin", "main");
      git("rebase", "origin/main");
    }
  }
  console.log("Pushed to main. GitHub deploys it in a few minutes.");
});
