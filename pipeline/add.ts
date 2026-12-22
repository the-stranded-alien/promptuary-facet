/** npm run add -- [--as news] <link> [<link>…]: adds articles found by searching the web to the collected list, and prints their text. */
import path from "node:path";
import { justOut, Known, knownFrom, onSite, tidyUrl, type Candidate } from "./core";
import { loadCollected, loadConfig, loadEditions, readingFile, run, save, WORK } from "./files";
import { SOURCES, type SourceId } from "../lib/taxonomy";
import { checkRobots, get, parseArticle, pool } from "./web";
import { show } from "./show";

run(async () => {
  const config = loadConfig();
  const collected = loadCollected();
  const args = process.argv.slice(2);
  const as = args[0] === "--as" ? args.splice(0, 2)[1] : undefined;
  if (as && !SOURCES.some((s) => s.id === as)) throw new Error(`“${as}” isn't a group. Use one of: ${SOURCES.map((s) => s.id).join(", ")}.`);
  if (!args.length) throw new Error("Say which links to add: npm run add -- https://example.com/post");
  const published = knownFrom(loadEditions());
  const seen = new Known();
  for (const c of collected.candidates) seen.add(c);
  const now = new Date();
  let next = collected.candidates.filter((c) => c.source === "web").length;

  const pages = await pool(args, 4, async (link) => {
    try {
      if (!URL.canParse(link) || !/^https:\/\/[^/@:]+\.[a-z]{2,}(\/|$)/i.test(link)) throw new Error("it isn't a full https:// link");
      const banned = (u: string) => config.blockedSites.some((s) => onSite(new URL(u).hostname, s));
      if (banned(link)) throw new Error("this site refuses AI or automated use, so look for the original or another report");
      await checkRobots(link).catch((e: Error) => { throw new Error(`${e.message}, so look for the original or another report`); });
      const page = await get(link);
      if (banned(page.url)) throw new Error("it leads to a site that refuses AI or automated use");
      if (!/html|xml|text/.test(page.type)) throw new Error(`it's a ${page.type} file`);
      return { link, url: tidyUrl(page.url), article: parseArticle(page.text) };
    } catch (e) { return { link, why: (e as Error).message }; }
  });

  for (const p of pages) {
    const no = (why: string) => console.log(`\n=== not added: ${p.link}\n    ${why}`);
    if (!("article" in p) || !p.article) { no(p.why ?? "it couldn't be read"); continue; }
    const { url, article: a } = p;
    if (!a.title || a.text.length < 400) { no("the page has almost no text"); continue; }
    if (published.has({ url, title: a.title })) { no("already published"); continue; }
    if (seen.has({ url, title: a.title })) { no("already in the collected list"); continue; }
    if (!a.published) { no("the page doesn't say when it was published"); continue; }
    if (!justOut(a.published, now, config.search.maxAgeHours)) { no(`published ${a.published.slice(0, 16).replace("T", " ")}, which is older than ${config.search.maxAgeHours} hours`); continue; }
    seen.add({ url, title: a.title });
    const host = new URL(url).hostname;
    const home = config.sources.find((s) => "url" in s && onSite(host, new URL(s.url).hostname.replace(/^www\./, "")));
    const c: Candidate = { key: `web-${++next}`, source: "web", group: (as as SourceId | undefined) ?? (onSite(host, "arxiv.org") ? "papers" : onSite(host, "github.com") ? "github" : home?.group ?? "blogs"), title: a.title, url, published: a.published, excerpt: a.text.slice(0, 700), authors: a.authors };
    collected.candidates.push(c);
    save(readingFile(c.key), { full: true, url, text: a.text });
    show(c, `published ${a.published.slice(0, 10)}${a.authors.length ? `, by ${a.authors.join(", ")}` : ""}`, a.text);
  }
  save(path.join(WORK, "candidates.json"), collected);
});
