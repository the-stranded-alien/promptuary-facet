/** npm run read -- <key> [<key>…]: opens the chosen articles and prints their text. For Google News: <key>=<publisher's link>. */
import { onSite, type Reading } from "./core";
import { loadCollected, loadConfig, readingFile, run, save } from "./files";
import { show } from "./show";
import { checkRobots, get, parseArticle, pool } from "./web";

run(async () => {
  const { candidates } = loadCollected();
  const { blockedSites, sources } = loadConfig();
  const everyNew = sources.filter((s) => s.kind === "hackernews" && s.list === "new").map((s) => s.id);
  const args = process.argv.slice(2);
  if (!args.length) throw new Error("Say which articles to read: npm run read -- hacker-news-1 openai-2");
  await pool(args, 4, async (arg) => {
    const at = arg.indexOf("=");
    const [key, link] = at < 0 ? [arg, undefined] : [arg.slice(0, at), arg.slice(at + 1)];
    const c = candidates.find((x) => x.key === key);
    if (!c) { console.log(`\n=== ${key}: not in the collected list`); return; }
    if (c.publisher && !link) { console.log(`\n=== ${key}: find this story on ${c.publisher}, then run: npm run read -- ${key}=<link>`); return; }
    const url = c.publisher ? link! : c.url;
    let reading: Reading | null = null;
    let why = "";
    try {
      // Hacker News and some feeds link to other people's sites, which decide for themselves.
      if (blockedSites.some((s) => onSite(new URL(url).hostname, s))) throw new Error("this site refuses AI or automated use");
      await checkRobots(url);
      const page = await get(url);
      if (!/html|xml|text/.test(page.type)) throw new Error(`it's a ${page.type} file`);
      const a = parseArticle(page.text);
      // People also post old articles there, and the date of the post says nothing about that.
      const from = a.published ?? /\((?:19|20)\d\d\)$/.exec(c.title)?.[0].slice(1, 5);
      if (everyNew.includes(c.source) && from && Date.now() - Date.parse(from) > 7 * 86_400_000) { console.log(`\n=== ${key}: it's an old article, from ${from.slice(0, 10)}. Don't pick it.`); return; }
      if (a.text.length < 400) throw new Error("the page has almost no text");
      reading = { full: true, url, text: a.text };
      why = [a.published && `published ${a.published.slice(0, 10)}`, a.authors.length && `by ${a.authors.join(", ")}`].filter(Boolean).join(", ");
    } catch (e) {
      why = (e as Error).message;
      if (c.excerpt.length >= 120) reading = { full: false, url, text: c.excerpt };
    }
    if (!reading) { console.log(`\n=== ${key}: couldn't be read (${why}). Don't pick it.`); return; }
    save(readingFile(key), reading);
    const authors = !why.includes("by ") && c.authors.length ? `, by ${c.authors.join(", ")}` : "";
    show({ key, title: c.title, url }, reading.full ? `${why}${authors}` : `Only the feed's description could be read (${why})${authors}. Say no more than it says, and leave out the summary.`, reading.text);
  });
});
