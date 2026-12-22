/**
 * Email HTML for an edition: 600px, tables, inline styles, system fonts.
 * Email clients ignore CSS variables, so this file hard-codes the token values
 * from brand/tokens/tokens.json (the one place the brand allows hex).
 */
import { byline, domainOf, longDate } from "./format";
import { escapeXml as esc } from "./feeds";
import { rank } from "./rank";
import type { EditionFile } from "./schema";
import { HUB_URL, SITE_URL, typeLabel } from "./taxonomy";

/** Swap this for your sending service's own unsubscribe tag before sending. */
export const UNSUBSCRIBE_TAG = "{{unsubscribe_url}}";
/** The reading font where it is installed, or the closest one every device has. */
const SERIF = "Newsreader,Georgia,'Times New Roman',serif";
const FONT = "Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export interface EmailOptions { number?: number; preheader?: string }

export function editionEmailHtml(e: EditionFile, { number, preheader }: EmailOptions = {}): string {
  const web = `${SITE_URL}/${e.date}/`;
  const pre = preheader || e.intro || rank(e.stories)[0]?.whyRead || "";
  const meta = [number ? `Edition ${number}` : "", longDate(e.date)].filter(Boolean).join(" · ");
  const paragraphs = (s: string, style: string) => s.split(/\n{2,}/).map((p) => `<p style="${style}">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  const stories = rank(e.stories).map((s) => `
<tr><td style="padding:24px 32px 0 32px;border-top:1px solid #E3E1F0;">
<p style="margin:0 0 6px 0;font-size:13px;line-height:1.4;color:#57537A;"><strong style="color:#8A5300;">${esc(typeLabel(s.type))}</strong> · ${esc([domainOf(s.url), byline(s.authors)].filter(Boolean).join(" · "))}</p>
<h2 style="margin:0 0 8px 0;font-family:${SERIF};font-size:20px;line-height:1.3;font-weight:700;"><a href="${esc(s.url)}" style="color:#13111F;text-decoration:none;">${esc(s.title)}</a></h2>
${paragraphs(s.whyRead, "margin:0 0 12px 0;font-size:16px;line-height:1.6;color:#35315A;")}
<p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;"><a href="${esc(s.url)}" style="color:#581CF9;font-weight:600;">Read it</a>${s.discussionUrl ? ` &nbsp; <a href="${esc(s.discussionUrl)}" style="color:#581CF9;">Discussion</a>` : ""}</p>
</td></tr>`).join("");
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${esc(e.title)}</title></head>
<body style="margin:0;padding:0;background-color:#F4F3FA;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(pre.length > 90 ? `${pre.slice(0, 89).trimEnd()}…` : pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F4F3FA"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="width:100%;max-width:600px;background-color:#FFFFFF;font-family:${FONT};color:#13111F;">
<tr><td height="4" bgcolor="#581CF9" style="height:4px;font-size:0;line-height:0;background-color:#581CF9;background-image:linear-gradient(90deg,#581CF9,#EB2C87,#F75153,#FEAA02);">&nbsp;</td></tr>
<tr><td style="padding:24px 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="42"><img src="${SITE_URL}/email-logo.png" width="32" height="32" alt="Promptuary" style="display:block;border:0;"></td>
<td style="font-size:17px;font-weight:700;">Facet</td>
<td align="right" style="font-size:13px;color:#57537A;">${esc(meta)}</td></tr></table>
</td></tr>
<tr><td style="padding:0 32px 24px 32px;">
<h1 style="margin:0 0 12px 0;font-family:${SERIF};font-size:28px;line-height:1.2;font-weight:800;">${esc(e.title)}</h1>
${e.intro ? paragraphs(e.intro, "margin:0 0 16px 0;font-size:16px;line-height:1.6;color:#35315A;") : ""}
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#FEAA02" style="border-radius:8px;"><a href="${web}" style="display:inline-block;padding:12px 20px;font-size:15px;font-weight:700;color:#13111F;text-decoration:none;">Read on the web</a></td></tr></table>
</td></tr>${stories}
<tr><td style="padding:24px 32px;border-top:1px solid #E3E1F0;font-size:13px;line-height:1.6;color:#57537A;">
You're getting this because you subscribed at <a href="${SITE_URL}/" style="color:#581CF9;">facet.promptuary.in</a>. <a href="${UNSUBSCRIBE_TAG}" style="color:#581CF9;">Unsubscribe</a><br>
More from Promptuary: <a href="${HUB_URL}" style="color:#581CF9;">promptuary.in</a> · <a href="https://markdown.promptuary.in/" style="color:#581CF9;">Markdown</a> · <a href="https://draw.promptuary.in/" style="color:#581CF9;">Draw</a>
</td></tr>
</table></td></tr></table></body></html>
`;
}

/** The preview for someone who reads in high contrast. What's sent doesn't change: readers' own settings apply to it. */
export const strongerPreview = (html: string) => html.replaceAll("#57537A", "#2A2650").replaceAll("#35315A", "#1A1733").replaceAll("#8A5300", "#5F3900").replaceAll("color:#581CF9", "color:#3A0FB0").replaceAll("solid #E3E1F0", "solid #625D88");

export function editionEmailText(e: EditionFile, { number }: EmailOptions = {}): string {
  const stories = rank(e.stories).map((s, i) => `${i + 1}. ${s.title}\n${[typeLabel(s.type), byline(s.authors)].filter(Boolean).join(" · ")}\n\n${s.whyRead}\n\n${s.url}${s.discussionUrl ? `\nDiscussion: ${s.discussionUrl}` : ""}`);
  return [
    `FACET${number ? ` · Edition ${number}` : ""} · ${longDate(e.date)}`,
    e.title, e.intro, ...stories,
    `Read on the web: ${SITE_URL}/${e.date}/`,
    `You're getting this because you subscribed at facet.promptuary.in.\nUnsubscribe: ${UNSUBSCRIBE_TAG}`,
  ].filter(Boolean).join("\n\n") + "\n";
}
