import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { artFor, draw, type ArtId } from "@/lib/art";
import { getEditions } from "@/lib/content";
import { domainOf, longDate, plural } from "@/lib/format";
import { rank } from "@/lib/rank";
import { isRecent } from "@/lib/share";
import { TAGLINE, topicFacet, topicLabel } from "@/lib/taxonomy";
import { facesOf, type Face } from "@/lib/themes";

/**
 * Share pictures, drawn once at build time: /og/2026-12-22.png for an edition, /og/2026-12-22--story-name.png for a story,
 * /og/facet.png for everything else. Each one is a face in the colour of its topic, like the story on the site.
 */
export const dynamic = "force-static";
export const dynamicParams = false;
const FACES = facesOf("light", false);

interface Card { title: string; detail: string; art: ArtId; face: Face }
const editionCard = (e: ReturnType<typeof getEditions>[number]): Card => ({ title: e.title, detail: `${longDate(e.date)}, ${plural(e.stories.length, "story", "stories")}`, art: artFor(rank(e.stories)[0]), face: FACES[topicFacet(rank(e.stories)[0].topic)].solid });
function cards(): Map<string, Card> {
  return new Map<string, Card>([
    ["facet", { title: TAGLINE, detail: "Twice a day, free, no account", art: "layers", face: FACES.violet.solid }],
    ...getEditions().flatMap((e): [string, Card][] => [
      [e.date, editionCard(e)],
      ...(isRecent(e.date) ? e.stories.map((s): [string, Card] => [`${e.date}--${s.id}`, { title: s.title, detail: `${topicLabel(s.topic)}, from ${domainOf(s.url)}`, art: artFor(s), face: FACES[topicFacet(s.topic)].solid }]) : []),
    ]),
  ]);
}
export const generateStaticParams = () => [...cards().keys()].map((k) => ({ file: `${k}.png` }));

const file = (...p: string[]) => fs.readFileSync(path.join(process.cwd(), ...p));
const font = (family: string, name: string) => file("node_modules/@fontsource", family, "files", name);
/** Only letters the fonts have. For anything else the library would ask Google for a font during the build. */
const plain = (s: string) => [...s].map((c) => (/[ -~ -ÿŒœ–—‘-”•…€]/.test(c) ? c : c.normalize("NFKD").replace(/[^ -~]/g, ""))).join("").replace(/\s+/g, " ").trim();
const svg = (s: string) => `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** `share` of one colour over another. */
const mix = (over: string, share: number, under: string) => { const [a, b] = [hex(over), hex(under)]; return `rgb(${a.map((v, i) => Math.round(v * share + b[i] * (1 - share))).join(",")})`; };

/** The story's picture, with the same light as on the site (.f-face .f-art in app/globals.css). */
function picture(art: ArtId, { bg, on, key }: Face) {
  const { viewBox, ground, boxes } = draw(art);
  const [, , w, h] = viewBox.split(" ").map(Number);
  const scale = Math.min(450 / w, 460 / h);
  const body = boxes.map((b) => {
    const [side, top, left] = b.tone === "b" ? [mix("#000000", .3, key), mix("#ffffff", .42, key), key] : [mix("#000000", .26, bg), mix("#ffffff", b.tone === "c" ? .46 : .72, bg), mix("#ffffff", b.tone === "c" ? .16 : .34, bg)];
    const face = (points: string, fill: string) => `<polygon points="${points}" fill="${fill}" stroke="${side}" stroke-width="${(1 / scale).toFixed(2)}" stroke-linejoin="round"/>`;
    return face(b.left, left) + face(b.right, side) + face(b.top, top);
  }).join("");
  return { src: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><path d="${ground}" stroke="${on}" stroke-width="${(4 / scale).toFixed(2)}" stroke-linecap="round" opacity=".38"/>${body}</svg>`), width: Math.round(w * scale), height: Math.round(h * scale) };
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const card = cards().get((await params).file.replace(/\.png$/, ""));
  if (!card) return new Response("Not found", { status: 404 });
  const title = plain(card.title);
  const art = picture(card.art, card.face);
  const size = title.length <= 36 ? 98 : title.length <= 60 ? 80 : title.length <= 90 ? 66 : 54;
  /* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a picture, not a page */
  return new ImageResponse((
    <div style={{ display: "flex", width: "100%", height: "100%", background: card.face.bg, color: card.face.on, fontFamily: "Inter" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 700, padding: "56px 0 52px 64px" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "Bricolage Grotesque", fontSize: size, lineHeight: 0.98, letterSpacing: "-0.04em" }}>{title}</div>
          <div style={{ marginTop: 26, fontSize: 27 }}>{plain(card.detail)}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: 27 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 56, height: 56, marginRight: 16, borderRadius: 14, background: "#ffffff" }}><img src={svg(file("public/promptuary-mark.svg").toString())} width={44} height={44} /></div>
          Promptuary Newsletter
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 500, paddingRight: 24 }}><img src={art.src} width={art.width} height={art.height} /></div>
    </div>
  ), { width: 1200, height: 630, fonts: [{ name: "Bricolage Grotesque", data: font("bricolage-grotesque", "bricolage-grotesque-latin-700-normal.woff"), weight: 400 }, { name: "Inter", data: font("inter", "inter-latin-600-normal.woff"), weight: 400 }] });
}
