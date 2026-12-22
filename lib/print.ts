import { encode } from "uqr";
import { SITE_URL } from "./taxonomy";

/** Everything about paper that doesn't need a browser. The preview lays its own pages out, so it is exactly what gets printed. */
export type PaperId = "a4" | "letter";
/** Millimetres. */
export const PAPERS: Record<PaperId, { label: string; css: string; w: number; h: number }> = {
  a4: { label: "A4", css: "A4", w: 210, h: 297 },
  letter: { label: "US Letter", css: "letter", w: 215.9, h: 279.4 },
};
export const MM = 96 / 25.4;
/** The page's margins, its head (or the title on a first page) and its foot. print.css uses the same numbers. */
export const PAGE = { side: 14, top: 11, head: 9, title: 25, foot: 7, bottom: 9, gutter: 6 };
export type StyleId = "magazine" | "compact" | "list";
/** Type sizes to try, biggest first. `aim` is how many pages are fine before the type gets smaller. */
export const STYLES: Record<StyleId, { cols: number; aim: number; scales: number[] }> = {
  magazine: { cols: 3, aim: 1, scales: [1.14, 1.1, 1.06, 1.03, 1, 0.97, 0.94, 0.92] },
  compact: { cols: 3, aim: 2, scales: [1.2, 1.14, 1.08, 1.04, 1, 0.96, 0.92, 0.88, 0.84] },
  list: { cols: 1, aim: 1, scales: [1] },
};
export const columnWidth = (paper: PaperId, cols: number) => (PAPERS[paper].w - 2 * PAGE.side - (cols - 1) * PAGE.gutter) / cols;
/** Countries that use US Letter. Everyone else has A4. */
export const paperFor = (language: string): PaperId => (/[-_](US|CA|MX|PH|CL|CO|VE|GT|CR|PA|DO|PR|SV|HN|NI)\b/i.test(language) ? "letter" : "a4");

/** A story, measured. `part` is its section: stories never move to another one. */
export interface Block { h: number; part: number }
/** Pages, then columns, then the blocks in each. */
export type Pages = number[][][];

/**
 * Fills columns in order and never splits a block. When the next one doesn't fit, a later one from the same section may
 * take the space. The last page is levelled, so its columns end together.
 */
export function paginate(blocks: Block[], cols: number, height: (page: number) => number): Pages {
  const pages: Pages = [];
  const opens = (i: number) => i === 0 || blocks[i - 1].part !== blocks[i].part;
  let left = blocks.map((_, i) => i);
  while (left.length) {
    const max = height(pages.length);
    const page: number[][] = [];
    while (page.length < cols && left.length) {
      const col: number[] = [];
      let used = 0;
      while (left.length) {
        const next = left[0];
        const fits = (i: number) => used + blocks[i].h <= max;
        const take = !col.length || fits(next) ? next : opens(next) ? undefined : left.find((i) => blocks[i].part === blocks[next].part && fits(i));
        if (take === undefined) break;
        col.push(take);
        used += blocks[take].h;
        left = left.filter((i) => i !== take);
      }
      page.push(col);
    }
    pages.push(page);
  }
  if (pages.length) pages.push(level(pages.pop()!.flat(), blocks, cols));
  return pages;
}

function level(items: number[], blocks: Block[], cols: number): number[][] {
  const pack = (max: number) => {
    const out: number[][] = [[]];
    let used = 0;
    for (const i of items) {
      if (out.at(-1)!.length && used + blocks[i].h > max) { out.push([]); used = 0; }
      out.at(-1)!.push(i);
      used += blocks[i].h;
    }
    return out;
  };
  let lo = 0, hi = items.reduce((n, i) => n + blocks[i].h, 0);
  for (let n = 0; n < 24; n++) { const mid = (lo + hi) / 2; if (pack(mid).length <= cols) hi = mid; else lo = mid; }
  return pack(hi + 0.01);
}

/** How uneven the pages look: the emptiest column, plus a little for a last page that ends early. */
export function gap(pages: Pages, blocks: Block[], height: (page: number) => number): number {
  const empty = pages.map((p, n) => p.map((c) => 1 - c.reduce((h, i) => h + blocks[i].h, 0) / height(n)));
  return Math.max(0, ...empty.slice(0, -1).flat()) + 0.25 * Math.min(1, ...(empty.at(-1) ?? [0]));
}

export interface Layout { scale: number; full: number; pages: Pages; gap: number }
/**
 * The fewest pages (or `aim`), with as many full summaries as they have room for. Of the layouts close to that, the one
 * with the smallest hole in a column wins, and bigger type breaks a tie. `few` and `many` bound the summaries.
 */
export function bestFit(scales: number[], aim: number, few: number, many: number, lay: (scale: number, full: number) => { pages: Pages; gap: number }): Layout {
  const smallest = scales.at(-1)!;
  const last = lay(smallest, few);
  const most = Math.max(aim, last.pages.length);
  let full = many;
  while (full > few && lay(1, full).pages.length > most) full--;
  let best: (Layout & { score: number }) | undefined;
  for (let n = full; n >= Math.max(few, full - 4); n--) for (const scale of scales) {
    const l = lay(scale, n);
    const score = l.gap + (full - n) * 0.015 + Math.abs(scale - Math.min(1.06, scales[0])) * 0.8;
    if (l.pages.length <= most && (!best || score < best.score)) best = { scale, full: n, ...l, score };
  }
  return best ?? { scale: smallest, full: few, ...last };
}

/** A note too long for one block, in pieces that end at a paragraph, a sentence or a word. */
export function pieces(text: string, max = 1100): string[] {
  const out: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    const head = rest.slice(0, max);
    const cut = [head.lastIndexOf("\n") + 1, head.lastIndexOf(". ") + 1, head.lastIndexOf(" ")].find((n) => n > max / 2) ?? max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  return [...out, rest];
}

/** Dots on a side, above which a code is hard to scan at this size (version 7). */
const MAX_DOTS = 45;
/** A QR code as one SVG path, a unit for each dot. A very long link leads to the story on Facet instead, which links on. */
export function qr(url: string, story: { day: string; id: string }): { size: number; path: string; url: string } {
  const make = (u: string) => encode(u, { ecc: "L", border: 0 });
  let to = url, code = make(url);
  if (code.size > MAX_DOTS && story.day) { to = `${SITE_URL}/${story.day}/${story.id}/`; code = make(to); }
  let path = "";
  code.data.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      const from = x;
      while (row[x + 1]) x++;
      path += `M${from} ${y}h${x - from + 1}v1h-${x - from + 1}z`;
    }
  });
  return { size: code.size, path, url: to };
}
