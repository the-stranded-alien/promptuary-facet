import { longDate, byline, weekSpan } from "./format";
import { ALL, storiesIn, type Facet } from "./facets";
import { rank } from "./rank";
import type { Edition, Story } from "./schema";
import { WEEK_TOP, type Week } from "./week";
import { shareImage, shareName } from "./share";
import { SITE_NAME, SITE_URL, TAGLINE, sourceLabel, typeLabel } from "./taxonomy";

export const escapeXml = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const escapeMd = (s: string) => s.replace(/([\\[\]*_`<>])/g, "\\$1");
const mdUrl = (u: string) => u.replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\s/g, "%20");

export function editionMarkdown(e: Edition): string {
  const stories = rank(e.stories).map((s, i) => [
    `## ${i + 1}. [${escapeMd(s.title)}](${mdUrl(s.url)})`,
    `*${[typeLabel(s.type), sourceLabel(s.source), escapeMd(byline(s.authors))].filter(Boolean).join(" · ")}*`,
    `**Why read this:** ${s.whyRead}`,
    s.summary,
    s.discussionUrl && `[Discussion](${mdUrl(s.discussionUrl)})`,
  ].filter(Boolean).join("\n\n"));
  return [`# ${e.title}`, `${SITE_NAME} · Edition ${e.number} · ${longDate(e.date)}`, e.intro, ...stories, `---\n\n${SITE_URL}/${e.date}/`].filter(Boolean).join("\n\n") + "\n";
}

/** Every edition, or only one facet's stories in it. Editions with nothing for the facet are left out. */
export function rss(editions: Edition[], facet: Facet = ALL): string {
  const all = facet.id === ALL.id;
  const query = all ? "" : `?facet=${facet.id}`;
  const items = editions.map((e) => ({ e, stories: storiesIn(e.stories, facet) })).filter((x) => x.stories.length).slice(0, 30).map(({ e, stories }) => {
    const url = escapeXml(`${SITE_URL}/${e.date}/${query}`);
    const html = (all && e.intro ? `<p>${escapeXml(e.intro)}</p>` : "") + "<ol>" + stories.map((s) => `<li><p><a href="${escapeXml(s.url)}">${escapeXml(s.title)}</a></p><p>${escapeXml(s.whyRead)}</p></li>`).join("") + "</ol>";
    return `<item><title>${escapeXml(all ? e.title : stories[0].title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${new Date(`${e.date}T00:00:00Z`).toUTCString()}</pubDate><description>${escapeXml(html)}</description></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${all ? SITE_NAME : `${SITE_NAME}: ${facet.name}`}</title><link>${SITE_URL}/${query}</link><description>${escapeXml(all ? TAGLINE : facet.about)}</description><language>en</language><atom:link href="${SITE_URL}/${all ? "rss.xml" : `rss/${facet.id}.xml`}" rel="self" type="application/rss+xml"/>${items.join("")}</channel></rss>\n`;
}

/** The week's ten, once the week is over, so an item never changes. */
export function weeklyRss(weeks: Week[]): string {
  const items = weeks.filter((w) => w.done).slice(0, 12).map((w) => {
    const url = `${SITE_URL}/week/${w.start}/`;
    const top = rank(w.items.map((i) => i.story)).slice(0, WEEK_TOP);
    const html = "<ol>" + top.map((s) => `<li><p><a href="${escapeXml(s.url)}">${escapeXml(s.title)}</a></p><p>${escapeXml(s.whyRead)}</p></li>`).join("") + "</ol>";
    return `<item><title>${escapeXml(`The week of ${weekSpan(w.start, w.end)}`)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${new Date(`${w.end}T18:00:00Z`).toUTCString()}</pubDate><description>${escapeXml(html)}</description></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${SITE_NAME}: weekly</title><link>${SITE_URL}/week/</link><description>The week's ten most important stories, every Sunday.</description><language>en</language><atom:link href="${SITE_URL}/rss/weekly.xml" rel="self" type="application/rss+xml"/>${items.join("")}</channel></rss>\n`;
}

export function llmsTxt(editions: Edition[]): string {
  return `# ${SITE_NAME}\n\n> ${TAGLINE}\n\nEvery edition is available as Markdown. The latest one is also at ${SITE_URL}/latest.json.\n\n## Editions\n\n${editions.map((e) => `- [${escapeMd(e.title)}](${SITE_URL}/md/${e.date}.md): ${longDate(e.date)}, ${e.stories.length} stories`).join("\n")}\n`;
}

/** JSON-LD for a story page. It says the page is about someone else's article, and which one. */
export function storyJsonLd(e: Edition, s: Story): string {
  const url = `${SITE_URL}/${e.date}/${s.id}/`;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article", "@id": `${url}#article`, url, headline: s.title, description: s.gist ?? s.whyRead, datePublished: e.date, image: `${SITE_URL}${shareImage(shareName(e.date, s.id), s.title).url}`,
        author: { "@type": "Organization", name: SITE_NAME, url: `${SITE_URL}/about/` }, publisher: { "@type": "Organization", name: "Promptuary", url: "https://promptuary.in/" },
        isPartOf: { "@id": `${SITE_URL}/${e.date}/#issue` },
        isBasedOn: { "@type": "Article", url: s.url, headline: s.title, ...(s.authors.length ? { author: s.authors.map((name) => ({ "@type": "Person", name })) } : {}) },
      },
      { "@type": "BreadcrumbList", itemListElement: [[SITE_NAME, `${SITE_URL}/`], [e.title, `${SITE_URL}/${e.date}/`], [s.title, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) },
    ],
  }).replace(/</g, "\\u003c");
}

/** JSON-LD for an edition page. "<" is escaped so content can't close the script tag. */
export function editionJsonLd(e: Edition): string {
  const url = `${SITE_URL}/${e.date}/`;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "PublicationIssue", "@id": `${url}#issue`, url, issueNumber: String(e.number), name: e.title, datePublished: e.date, description: e.intro,
        isPartOf: { "@type": "Periodical", name: SITE_NAME, url: `${SITE_URL}/`, publisher: { "@type": "Organization", name: "Promptuary", url: "https://promptuary.in/" } },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Archive", item: `${SITE_URL}/archive/` },
          { "@type": "ListItem", position: 3, name: e.title, item: url },
        ],
      },
    ],
  }).replace(/</g, "\\u003c");
}
