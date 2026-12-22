/**
 * An edition as an email. It follows the site's front page (lib/front.ts): the lead, the day in 30 seconds,
 * then three tiers that get quieter. Built from 600px tables with inline styles and system fonts, because mail apps
 * ignore most CSS. They ignore CSS variables too, so this file hard-codes the token values from
 * brand/tokens/tokens.json (one of the few places the brand allows hex).
 * The <style> block only adds to it: phone sizes and dark colours, for apps that read it.
 */
import { escapeXml as esc } from "./feeds";
import { byline, domainOf, longDate } from "./format";
import { frontPage } from "./front";
import { rank } from "./rank";
import type { EditionFile, Story } from "./schema";
import { storyPath } from "./share";
import { HUB_URL, SITE_URL, topicFacet, typeLabel } from "./taxonomy";
import { facesOf } from "./themes";

/** Swap this for your sending service's own unsubscribe tag before sending. */
export const UNSUBSCRIBE_TAG = "{{unsubscribe_url}}";
/** The headline font where it is installed, or a heavy sans every device has. */
const HEAD = "'Bricolage Grotesque',Inter,'Helvetica Neue',Helvetica,Arial,sans-serif";
const FACES = facesOf("light", false);
const FONT = "Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const TEXT = "#13111F", SOFT = "#35315A", META = "#57537A", LINE = "#E3E1F0", PAGE = "#F4F3FA", LINK = "#581CF9";

/** Classes only matter to apps that read <style>. Dark colours are the dark theme's tokens. */
const STYLE = `
@media (max-width:480px){.p{padding-left:16px!important;padding-right:16px!important}.h1{font-size:36px!important}.o{padding:0!important}}
@media (prefers-color-scheme:dark){.bg{background-color:#0C0B14!important}.card{background-color:#15131F!important}.t,.t a{color:#F4F3FA!important}.s{color:#CFCBE6!important}.m{color:#A7A2C6!important}.a{color:#B59CFF!important}.l{border-color:#322E48!important}}
[data-ogsc] .t,[data-ogsc] .t a{color:#F4F3FA!important}[data-ogsc] .s{color:#CFCBE6!important}[data-ogsc] .m{color:#A7A2C6!important}[data-ogsc] [data-ogsc] .a{color:#B59CFF!important}
`.trim();

export interface EmailOptions { number?: number; preheader?: string }

const link = (href: string, words: string) => `<a class="a" href="${esc(href)}" style="color:${LINK};">${esc(words)}</a>`;
const paragraphs = (s: string, size: number, bottom: number) => s.split(/\n{2,}/).map((p) => `<p class="s" style="margin:0 0 ${bottom}px 0;font-size:${size}px;line-height:1.6;color:${SOFT};">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
const from = (s: Story) => `<p class="m" style="margin:0 0 6px 0;font-size:13px;line-height:1.5;color:${META};">${esc([typeLabel(s.type), "from", domainOf(s.url)].join(" "))}${s.authors.length ? `, by ${esc(byline(s.authors))}` : ""}</p>`;
const headline = (s: Story, tag: string, size: number, bottom: number, cls = "t") => `<${tag} class="${cls}" style="margin:0 0 ${bottom}px 0;font-family:${HEAD};font-size:${size}px;line-height:${size > 26 ? 1.12 : 1.25};font-weight:800;letter-spacing:-.03em;color:${TEXT};"><a href="${esc(s.url)}" style="color:${TEXT};text-decoration:none;">${esc(s.title)}</a></${tag}>`;
const row = (inner: string, pad: string) => `<tr><td class="p" style="padding:${pad};">${inner}</td></tr>`;
const tier = (title: string) => row(`<h2 class="t l" style="margin:0;padding:20px 0 0 0;border-top:1px solid ${LINE};font-size:15px;line-height:1.4;font-weight:700;color:${TEXT};">${title}</h2>`, "16px 40px 0 40px");

export function editionEmailHtml(e: EditionFile, { number, preheader }: EmailOptions = {}): string {
  const { layout, lead, short, need, worth, brief } = frontPage(rank(e.stories));
  const web = `${SITE_URL}/${e.date}/`;
  const face = FACES[topicFacet(lead.topic)].solid;
  const page = (s: Story) => `${SITE_URL}${storyPath(e.date, s.id)}`;
  const pre = preheader || e.intro || lead.gist || lead.whyRead;
  const more = (s: Story) => `<p class="m" style="margin:0;font-size:14px;line-height:1.6;color:${META};">${[link(s.url, "Read the original"), link(page(s), "Our summary"), s.discussionUrl ? link(s.discussionUrl, "Discussion") : ""].filter(Boolean).join(" &nbsp; ")}</p>`;
  /** A band in the topic's colour runs down its side. */
  const full = (s: Story) => row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td width="8" bgcolor="${FACES[topicFacet(s.topic)].solid.bg}" style="width:8px;border-radius:4px;font-size:0;">&nbsp;</td><td style="padding:2px 0 2px 20px;">${from(s)}${headline(s, "h3", 24, 8)}${paragraphs(s.whyRead, 16, 10)}${more(s)}</td></tr></table>`, "20px 40px 8px 40px");
  const shorter = (s: Story) => row(from(s) + headline(s, "h3", 19, 6) + paragraphs(s.gist ?? s.whyRead, 15, 0), "16px 40px 4px 40px");
  const line = (s: Story) => row(headline(s, "h3", 16, 2) + `<p class="m" style="margin:0;font-size:13px;line-height:1.5;color:${META};">${esc(domainOf(s.url))}</p>`, "12px 40px 0 40px");
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${esc(e.title)}</title><style>${STYLE}</style></head>
<body class="bg" style="margin:0;padding:0;background-color:${PAGE};">
<div style="display:none;max-height:0;overflow:hidden;">${esc(pre.length > 90 ? `${pre.slice(0, 89).trimEnd()}…` : pre)}</div>
<table class="bg" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${PAGE}"><tr><td class="o" align="center" style="padding:24px 12px;">
<table class="card" role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="width:100%;max-width:600px;background-color:#FFFFFF;font-family:${FONT};color:${TEXT};">
<tr><td height="4" bgcolor="${LINK}" style="height:4px;font-size:0;line-height:0;background-color:${LINK};background-image:linear-gradient(90deg,#581CF9,#EB2C87,#F75153,#FEAA02);">&nbsp;</td></tr>
${row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="36"><a href="${web}"><img src="${SITE_URL}/email-logo.png" width="26" height="26" alt="Promptuary" style="display:block;border:0;"></a></td>
<td class="t" style="font-family:${HEAD};font-size:22px;line-height:1.2;font-weight:700;color:${TEXT};">Newsletter</td>
<td class="m" align="right" style="font-size:13px;line-height:1.4;color:${META};">${esc(longDate(e.date))}${number ? `<br>Edition ${number}` : ""}</td></tr></table>`, "20px 40px")}
${row(`<h1 class="t l" style="margin:0 0 6px 0;padding:20px 0 0 0;border-top:1px solid ${LINE};font-size:17px;line-height:1.4;font-weight:700;color:${TEXT};">${esc(e.title)}</h1>${e.intro ? paragraphs(e.intro, 16, 0) : ""}`, "0 40px 28px 40px")}
${row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${face.bg}" style="padding:28px 28px 30px 28px;border-radius:22px;background-color:${face.bg};color:${face.on};">
<p style="margin:0 0 12px 0;font-size:13px;line-height:1.5;font-weight:600;color:${face.on};">${esc(`${typeLabel(lead.type)} from ${domainOf(lead.url)}`)}${lead.authors.length ? `, by ${esc(byline(lead.authors))}` : ""}</p>
<h2 class="h1" style="margin:0 0 14px 0;font-family:${HEAD};font-size:42px;line-height:1;font-weight:800;letter-spacing:-.04em;color:${face.on};"><a href="${esc(lead.url)}" style="color:${face.on};text-decoration:none;">${esc(lead.title)}</a></h2>
${lead.whyRead.split(/\n{2,}/).map((p) => `<p style="margin:0 0 18px 0;font-size:17px;line-height:1.5;color:${face.on};">${esc(p)}</p>`).join("")}
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${face.on}" style="border-radius:99px;"><a href="${esc(lead.url)}" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:700;color:${face.bg};text-decoration:none;">Read the original</a></td><td style="padding-left:18px;font-size:14px;"><a href="${esc(page(lead))}" style="color:${face.on};">Our summary</a>${lead.discussionUrl ? ` &nbsp; <a href="${esc(lead.discussionUrl)}" style="color:${face.on};">Discussion</a>` : ""}</td></tr></table>
</td></tr></table>`, "0 40px 24px 40px")}
${short.length ? row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${FACES.ink.bg}" style="padding:22px 28px 12px 28px;border-radius:22px;background-color:${FACES.ink.bg};"><h2 style="margin:0 0 10px 0;font-size:15px;line-height:1.4;font-weight:700;color:${FACES.ink.key};">The day in 30 seconds</h2>${short.map((s) => `<p style="margin:0 0 12px 0;font-size:16px;line-height:1.45;color:${FACES.ink.on};">${esc(s.gist ?? s.title)}</p>`).join("")}</td></tr></table>`, "0 40px 12px 40px") : ""}
${need.length ? tier("Need to know") + need.map(full).join("") : ""}
${worth.length ? tier(layout === "quiet" ? "Also today" : "Worth your time") + worth.map(layout === "quiet" ? full : shorter).join("") : ""}
${brief.length ? tier("In brief") + brief.map(line).join("") : ""}
${row(`<div class="l" style="border-top:1px solid ${LINE};padding-top:20px;"><p class="m" style="margin:0 0 10px 0;font-size:13px;line-height:1.6;color:${META};">${link(web, "Read this edition on the web")}. AI chooses and summarises the stories, and nobody checks them first, so read the original before you rely on one.</p>
<p class="m" style="margin:0 0 10px 0;font-size:13px;line-height:1.6;color:${META};">You're getting this because you subscribed at ${link(`${SITE_URL}/`, "news.promptuary.in")}. <a class="a" href="${UNSUBSCRIBE_TAG}" style="color:${LINK};">Unsubscribe</a></p>
<p class="m" style="margin:0;font-size:13px;line-height:1.6;color:${META};">More from Promptuary: ${link(HUB_URL, "promptuary.in")}, ${link("https://markdown.promptuary.in/", "Markdown")} and ${link("https://draw.promptuary.in/", "Draw")}</p></div>`, "28px 40px 32px 40px")}
</table></td></tr></table></body></html>
`;
}

/** The preview for someone who reads in high contrast. What's sent doesn't change: readers' own settings apply to it. */
export const strongerPreview = (html: string) => html.replaceAll(META, "#2A2650").replaceAll(SOFT, "#1A1733").replaceAll(`color:${LINK}`, "color:#3A0FB0").replaceAll(`solid ${LINE}`, "solid #625D88");

export function editionEmailText(e: EditionFile, { number }: EmailOptions = {}): string {
  const { layout, lead, short, need, worth, brief } = frontPage(rank(e.stories));
  const story = (s: Story) => `${s.title}\n${typeLabel(s.type)} from ${domainOf(s.url)}${s.authors.length ? `, by ${byline(s.authors)}` : ""}\n\n${s.whyRead}\n\n${s.url}${s.discussionUrl ? `\nDiscussion: ${s.discussionUrl}` : ""}`;
  const part = (title: string, list: string[]) => (list.length ? [`${title}\n${"-".repeat(title.length)}`, ...list] : []);
  return [
    `FACET\n${longDate(e.date)}${number ? `, edition ${number}` : ""}`,
    e.title, e.intro, story(lead),
    ...(short.length ? [`The day in 30 seconds\n${short.map((s) => `- ${s.gist ?? s.title}`).join("\n")}`] : []),
    ...part("Need to know", need.map(story)),
    ...part(layout === "quiet" ? "Also today" : "Worth your time", worth.map(story)),
    ...part("In brief", brief.map((s) => `${s.title}\n${s.url}`)),
    `Read on the web: ${SITE_URL}/${e.date}/`,
    "AI chooses and summarises the stories, and nobody checks them first, so read the original before you rely on one.",
    `You're getting this because you subscribed at news.promptuary.in.\nUnsubscribe: ${UNSUBSCRIBE_TAG}`,
  ].filter(Boolean).join("\n\n") + "\n";
}
