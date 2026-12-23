/**
 * Runs after `next build`. Keeps the site small: GitHub Pages holds 1 GB.
 *  - Removes each page's __next._full.txt, a copy of its index.txt that the browser never asks for.
 *  - Gives every story older than STORY_DAYS a tiny page that leads to its place in the edition, so old links keep working.
 */
import fs from "node:fs";
import path from "node:path";
import { escapeXml } from "@/lib/feeds";
import { parseEditions } from "@/lib/load";
import { hasPage, shareImage } from "@/lib/share";
import { SHORT_NAME, SITE_URL } from "@/lib/taxonomy";

const test = process.env.FACET_CONTENT;
const out = test ? "out-test" : "out", dir = path.join(test ?? "content", "editions");
let saved = 0;
for (const f of fs.readdirSync(out, { recursive: true, encoding: "utf8" })) {
  if (path.basename(f) !== "__next._full.txt") continue;
  const full = path.join(out, f), twin = path.join(path.dirname(full), "index.txt");
  if (!fs.existsSync(twin) || !fs.readFileSync(twin).equals(fs.readFileSync(full))) continue;
  saved += fs.statSync(full).size;
  fs.rmSync(full);
}

const editions = parseEditions(fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((name) => ({ name, text: fs.readFileSync(path.join(dir, name), "utf8") })));
let moved = 0;
for (const e of editions) for (const s of e.stories) {
  if (hasPage(e.date, editions[0].date)) continue;
  const to = `/${e.date}/#${s.id}`, title = escapeXml(s.title);
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${title} · ${SHORT_NAME}</title><meta name="viewport" content="width=device-width"><meta name="description" content="${escapeXml(s.gist ?? s.whyRead)}"><meta property="og:title" content="${title}"><meta property="og:image" content="${SITE_URL}${shareImage(e.date, "").url}"><link rel="canonical" href="${SITE_URL}/${e.date}/"><meta http-equiv="refresh" content="0;url=${to}"></head><body><a href="${to}">${title}</a></body></html>\n`;
  fs.mkdirSync(path.join(out, e.date, s.id), { recursive: true });
  fs.writeFileSync(path.join(out, e.date, s.id, "index.html"), html);
  moved++;
}
console.log(`Removed ${(saved / 1e6).toFixed(1)} MB of copies.${moved ? ` ${moved} older stories lead to their editions.` : ""}`);

// For scripts/keep-previous-assets.mjs, on the next deploy
const assets = fs.readdirSync(path.join(out, "_next/static"), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(out, path.join(f.parentPath, f.name)));
fs.writeFileSync(path.join(out, "asset-manifest.json"), JSON.stringify({ build: new Date().toISOString(), assets }));
