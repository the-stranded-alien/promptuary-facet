import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { artFor, draw, type ArtId } from "@/lib/art";
import { getEditions } from "@/lib/content";
import { domainOf, longDate, plural } from "@/lib/format";
import { rank } from "@/lib/rank";
import { isRecent } from "@/lib/share";
import { TAGLINE, topicLabel } from "@/lib/taxonomy";

/**
 * Share pictures, drawn once at build time: /og/2026-12-22.png for an edition, /og/2026-12-22--story-name.png for a story,
 * /og/facet.png for everything else. Pictures can't use CSS tokens, so these are the values from styles/promptuary.css.
 */
export const dynamic = "force-static";
export const dynamicParams = false;
const INK = "#13111f";
const AMBER = "#feaa02";
const LINE = "#6b4700";

interface Card { title: string; detail: string; art: ArtId }
const editionCard = (e: ReturnType<typeof getEditions>[number]): Card => ({ title: e.title, detail: `${longDate(e.date)}, ${plural(e.stories.length, "story", "stories")}`, art: artFor(rank(e.stories)[0]) });
function cards(): Map<string, Card> {
  return new Map<string, Card>([
    ["facet", { title: TAGLINE, detail: "Twice a day, free, no account", art: "layers" }],
    ...getEditions().flatMap((e): [string, Card][] => [
      [e.date, editionCard(e)],
      ...(isRecent(e.date) ? e.stories.map((s): [string, Card] => [`${e.date}--${s.id}`, { title: s.title, detail: `${topicLabel(s.topic)}, from ${domainOf(s.url)}`, art: artFor(s) }]) : []),
    ]),
  ]);
}
export const generateStaticParams = () => [...cards().keys()].map((k) => ({ file: `${k}.png` }));

const file = (...p: string[]) => fs.readFileSync(path.join(process.cwd(), ...p));
const font = (family: string, name: string) => file("node_modules/@fontsource", family, "files", name);
/** Only letters the fonts have. For anything else the library would ask Google for a font during the build. */
const plain = (s: string) => [...s].map((c) => (/[ -~ -ÿŒœ–—‘-”•…€]/.test(c) ? c : c.normalize("NFKD").replace(/[^ -~]/g, ""))).join("").replace(/\s+/g, " ").trim();
const svg = (s: string) => `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;

/** The story's line drawing in ink on amber, with the one block that matters in white. */
function picture(art: ArtId) {
  const { viewBox, ground, boxes } = draw(art);
  const [, , w, h] = viewBox.split(" ").map(Number);
  const scale = Math.min(430 / w, 400 / h);
  const px = (n: number) => (n / scale).toFixed(2);
  const body = boxes.map((b) => {
    const key = b.tone === "b";
    const face = (points: string, fill: string) => `<polygon points="${points}" fill="${fill}" stroke="${key ? INK : LINE}" stroke-width="${px(key ? 2.4 : 1.8)}" stroke-linejoin="round"/>`;
    return face(b.left, key ? "#ffffff" : AMBER) + face(b.right, key ? "#ffe9bd" : AMBER) + face(b.top, key ? "#ffffff" : "#ffbe3d") + `<path d="${b.hatch}" fill="none" stroke="${key ? INK : LINE}" stroke-width="${px(1)}" opacity=".6"/>`;
  }).join("");
  return { src: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><path d="${ground}" stroke="${LINE}" stroke-width="${px(3.4)}" stroke-linecap="round" opacity=".55"/>${body}</svg>`), width: Math.round(w * scale), height: Math.round(h * scale) };
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const card = cards().get((await params).file.replace(/\.png$/, ""));
  if (!card) return new Response("Not found", { status: 404 });
  const title = plain(card.title);
  const art = picture(card.art);
  const size = title.length <= 36 ? 88 : title.length <= 60 ? 74 : title.length <= 90 ? 62 : 52;
  /* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a picture, not a page */
  return new ImageResponse((
    <div style={{ display: "flex", width: "100%", height: "100%", background: AMBER, color: INK, fontFamily: "Inter" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 700, padding: "56px 0 52px 64px" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "Newsreader", fontSize: size, lineHeight: 1.02, letterSpacing: "-0.025em" }}>{title}</div>
          <div style={{ marginTop: 26, fontSize: 27 }}>{plain(card.detail)}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: 27 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 56, height: 56, marginRight: 16, borderRadius: 14, background: "#ffffff" }}><img src={svg(file("public/promptuary-mark.svg").toString())} width={44} height={44} /></div>
          Promptuary Facet
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 500, paddingRight: 24 }}><img src={art.src} width={art.width} height={art.height} /></div>
    </div>
  ), { width: 1200, height: 630, fonts: [{ name: "Newsreader", data: font("newsreader", "newsreader-latin-600-normal.woff"), weight: 400 }, { name: "Inter", data: font("inter", "inter-latin-600-normal.woff"), weight: 400 }] });
}
