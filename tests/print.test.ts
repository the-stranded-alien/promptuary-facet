import jsQR from "jsqr";
import { describe, expect, it } from "vitest";
import { bestFit, gap, paginate, paperFor, pieces, qr, type Block } from "@/lib/print";

const blocks = (hs: number[], part = (i: number) => 0 * i): Block[] => hs.map((h, i) => ({ h, part: part(i) }));
const sum = (c: number[], b: Block[]) => c.reduce((n, i) => n + b[i].h, 0);

describe("pages", () => {
  const hs = [90, 60, 70, 40, 85, 30, 55, 65, 45, 80, 35, 50, 75, 60, 40, 95, 30, 55, 65, 45];
  const b = blocks(hs, (i) => (i < 3 ? 0 : i < 9 ? 1 : 2));
  const pages = paginate(b, 3, (n) => (n ? 240 : 200));
  it("has every story once, and none is cut", () => {
    expect(pages.flat(2).sort((x, y) => x - y)).toEqual(hs.map((_, i) => i));
    pages.forEach((p, n) => p.forEach((c) => expect(sum(c, b)).toBeLessThanOrEqual(n ? 240 : 200)));
  });
  it("keeps the sections in order", () => {
    const parts = pages.flat(2).map((i) => b[i].part);
    expect(parts).toEqual([...parts].sort());
  });
  it("levels the last page", () => {
    const last = paginate(blocks([50, 50, 50, 50, 50, 50]), 3, () => 300);
    expect(last).toEqual([[[0, 1], [2, 3], [4, 5]]]);
  });
  it("gives a block taller than a column one of its own", () => expect(paginate(blocks([500, 20]), 1, () => 100)).toEqual([[[0]], [[1]]]));
  it("handles nothing", () => expect(paginate([], 3, () => 100)).toEqual([]));
});

describe("fitting", () => {
  const lay = (hs: number[], extra: number) => (scale: number, full: number) => {
    const b = blocks(hs.map((h, i) => (h + (i < full ? extra : 0)) * scale * scale)), height = () => 200;
    const pages = paginate(b, 3, height);
    return { pages, gap: gap(pages, b, height) };
  };
  const hs = Array.from({ length: 20 }, (_, i) => 40 + (i * 17) % 30);
  it("never uses more pages than the smallest type needs", () => {
    const l = lay(hs, 30), scales = [1.14, 1.06, 1, 0.92];
    const fit = bestFit(scales, 1, 6, 20, l);
    expect(fit.pages.length).toBe(l(0.92, 6).pages.length);
    expect(fit.full).toBeGreaterThanOrEqual(6);
  });
  it("gives a small edition all its summaries", () => expect(bestFit([1.14, 1], 1, 2, 5, lay([30, 30, 30, 30, 30], 10)).full).toBe(5));
});

describe("QR codes", () => {
  const scan = (c: { size: number; path: string }) => {
    const dot = 4, w = (c.size + 8) * dot, px = new Uint8ClampedArray(w * w * 4).fill(255);
    for (const [, x, y, len] of c.path.matchAll(/M(\d+) (\d+)h(\d+)/g)) for (let i = 0; i < Number(len) * dot; i++) for (let j = 0; j < dot; j++) {
      const at = (((Number(y) + 4) * dot + j) * w + (Number(x) + 4) * dot + i) * 4;
      px[at] = px[at + 1] = px[at + 2] = 0;
    }
    return jsQR(px, w, w)?.data;
  };
  const story = { day: "2026-12-22", id: "a-story" };
  it("can be read, and lead to the article", () => {
    for (const url of ["https://a.co/", "https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/", "https://example.com/?q=caf%C3%A9&b=2"]) expect(scan(qr(url, story))).toBe(url);
  });
  it("lead to the story on Facet when the link is too long to scan small", () => {
    const c = qr(`https://example.com/${"long/".repeat(60)}`, story);
    expect(c.size).toBeLessThanOrEqual(45);
    expect(scan(c)).toBe("https://facet.promptuary.in/2026-12-22/a-story/");
  });
});

it("knows who uses US Letter", () => {
  expect(["en-US", "fr-CA", "es-MX"].map(paperFor)).toEqual(["letter", "letter", "letter"]);
  expect(["en-GB", "en-IN", "de", ""].map(paperFor)).toEqual(["a4", "a4", "a4", "a4"]);
});

it("splits a long note without losing a word", () => {
  const note = Array.from({ length: 700 }, (_, i) => `word${i}${i % 12 ? "" : "."}`).join(" ");
  const parts = pieces(note);
  expect(parts.length).toBeGreaterThan(3);
  expect(parts.every((p) => p.length <= 1100)).toBe(true);
  expect(parts.join(" ").split(/\s+/)).toEqual(note.split(" "));
  expect(pieces("short")).toEqual(["short"]);
});
