/** The day as a skyline: every story is a tower, as tall as it's important, in its topic's colour. */
import { importance } from "./rank";
import type { Story } from "./schema";

const U = 24;
const px = (x: number, y: number, z: number): [number, number] => [(x - y) * 0.866 * U, ((x + y) / 2 - z) * U];
const pts = (...p: [number, number, number][]) => p.map((q) => px(...q).map((n) => n.toFixed(1)).join(",")).join(" ");

/** The three sides you can see, and lines for the floors. */
export interface Block { top: string; left: string; right: string; floors: string }
export interface Tower { id: string; topic: string; blocks: Block[] }
export interface Skyline { viewBox: string; towers: Tower[]; /** Low blocks where no story stands. */ lots: Block[] }

function block(x: number, y: number, z: number, w: number, h: number): Block {
  const floors: string[] = [];
  for (let f = 0.42; f < h - 0.1; f += 0.42) floors.push(`M${pts([x, y + w, z + f]).replace(",", " ")}L${pts([x + w, y + w, z + f]).replace(",", " ")}L${pts([x + w, y, z + f]).replace(",", " ")}`);
  return {
    top: pts([x, y, z + h], [x + w, y, z + h], [x + w, y + w, z + h], [x, y + w, z + h]),
    left: pts([x, y + w, z + h], [x + w, y + w, z + h], [x + w, y + w, z], [x, y + w, z]),
    right: pts([x + w, y, z + h], [x + w, y + w, z + h], [x + w, y + w, z], [x + w, y, z]),
    floors: floors.join(""),
  };
}

/** Tall towers stand in the centre and the lowest at the edges, so few are hidden. The same stories always give the same picture. */
export function skyline(stories: Story[]): Skyline {
  const n = Math.max(3, Math.ceil(Math.sqrt(stories.length * 1.35)));
  // The centre sits a little behind the middle. A little unevenness keeps it a city and not a pyramid.
  const from = (c: { x: number; y: number; i: number }) => Math.hypot(c.x - n * 0.34, c.y - n * 0.34) + ((c.i * 7) % 5) * 0.16;
  const cells = Array.from({ length: n * n }, (_, i) => ({ x: i % n, y: Math.floor(i / n), i })).sort((a, b) => from(a) - from(b));
  const values = stories.map(importance);
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const ranked = stories.map((s, i) => ({ s, v: values[i] })).sort((a, b) => b.v - a.v);
  const drawn: { near: number; tower?: Tower; lot?: Block }[] = cells.map((c, i) => {
    const near = c.x + c.y;
    const hit = ranked[i];
    if (!hit) return { near, lot: block(c.x + 0.08, c.y + 0.08, 0, 0.84, 0.14) };
    const share = high > low ? (hit.v - low) / (high - low) : 0.5;
    const h = 0.45 + ((c.i * 3) % 4) * 0.12 + share ** 1.7 * (n * 0.95);
    const z = h * 0.68;
    const blocks = h > 2.2 ? [block(c.x + 0.06, c.y + 0.06, 0, 0.88, z), block(c.x + 0.2, c.y + 0.2, z, 0.6, h - z)] : [block(c.x + 0.06, c.y + 0.06, 0, 0.88, h)];
    return { near, tower: { id: hit.s.id, topic: hit.s.topic, blocks } };
  }).sort((a, b) => a.near - b.near);
  const all = drawn.flatMap((d) => d.tower?.blocks ?? [d.lot!]).flatMap((b) => `${b.top} ${b.left} ${b.right}`.split(" ").map((p) => p.split(",").map(Number)));
  const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  return { viewBox: [x0 - 4, y0 - 10, x1 - x0 + 8, y1 - y0 + 14].map((v) => v.toFixed(1)).join(" "), towers: drawn.flatMap((d) => d.tower ?? []), lots: drawn.flatMap((d) => d.lot ?? []) };
}
