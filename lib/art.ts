/**
 * Story pictures, built from the shape in the Promptuary logo: an isometric box.
 * They are drawn as solid shaded blocks in the colours of the story's topic, with one block in a contrasting colour.
 * Each scene is a list of boxes, so the pictures are original, tiny, themeable and sharp at any size.
 * Tones: a = the story's colour, b = the one part that matters, c = quiet.
 */
import type { TypeId } from "./taxonomy";

export type Tone = "a" | "b" | "c";
/** x (towards lower right), y (towards lower left), z (up), then width, depth, height. */
export type Box = [x: number, y: number, z: number, w: number, d: number, h: number, tone: Tone];

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Repeats without looking repeated, and gives the same picture on every build. */
const vary = (i: number, list: number[]) => list[(i * 7 + (i >> 1) * 3) % list.length];

const SCENES = {
  gate: () => [
    [0, 0.2, 0, 0.8, 0.8, 1.5, "c"], [1.2, 1.3, 0, 0.6, 0.6, 0.6, "c"], [1.6, -0.2, 0, 1.3, 0.7, 0.5, "c"], [2.7, 1.1, 0, 0.7, 0.7, 1.1, "c"],
    [4.3, -0.9, 0, 0.9, 0.7, 2.7, "a"], [4.3, 1.8, 0, 0.9, 0.7, 2.7, "a"], [4.3, -0.9, 2.7, 0.9, 3.4, 0.8, "a"],
    ...range(3).map((i): Box => [6.3 + i * 1.8, 0.3, 0, 1, 1, 1, "b"]),
  ],
  wall: () => range(25).flatMap((n): Box[] => {
    const [i, j] = [n % 5, Math.floor(n / 5)];
    if (i === 2 && j === 2) return [[1.9, 1.9, 0, 1.2, 1.2, 1.2, "b"]];
    if (i > 0 && i < 4 && j > 0 && j < 4) return [];
    const back = i === 0 || j === 0;
    return [[i, j, 0, 0.92, 0.92, back ? vary(n, [2.6, 3.2, 2.2]) : 0.55, n % 3 === 0 ? "c" : "a"]];
  }),
  search: () => range(49).map((n): Box => {
    const [i, j] = [n % 7, Math.floor(n / 7)];
    return i === 4 && j === 3 ? [i, j, 0, 0.86, 0.86, 2.4, "b"] : [i, j, 0, 0.86, 0.86, j === 3 ? 0.8 : 0.25, j === 3 ? "a" : "c"];
  }),
  tokens: () => [
    ...range(18).map((n): Box => [(n % 6) * 1.25, Math.floor(n / 6) * 1.25, 0, 1.1, 1.1, 1, n % 4 === 1 ? "c" : "a"]),
    [1.35, 1.35, 1.5, 0.9, 0.9, 0.3, "b"], [3.85, 0.1, 1.5, 0.9, 0.9, 0.3, "b"], [5.1, 2.6, 1.5, 0.9, 0.9, 0.3, "b"],
  ],
  tree: () => [
    ...range(9).map((i): Box => [i * 1.2, 0, 0, 0.9, 1.4, 0.8, i === 5 ? "b" : "a"]),
    ...range(3).flatMap((i): Box[] => [[i * 3.6 + 0.4, 0.55, 1.2, 2.5, 0.3, 0.2, "c"], [i * 3.6 + 1.05, 0, 1.8, 1.2, 1.4, 0.8, i === 1 ? "b" : "a"]]),
    [1.5, 0.55, 3.1, 7.5, 0.3, 0.2, "c"], [4.45, 0, 3.7, 1.6, 1.4, 0.9, "b"],
  ],
  columns: () => range(5).flatMap((i): Box[] => range(4).map((k): Box => [i * 1.45, 0, k * 0.85 + (i === 3 ? 1 : 0), 0.95, 3.4, 0.75, i === 3 ? "b" : k === 3 ? "c" : "a"])),
  topple: () => [
    [0, 0, 0, 1.3, 1.3, 1, "a"], [0.1, 0, 1.05, 1.3, 1.3, 1, "a"], [0.55, 0.1, 2.1, 1.3, 1.3, 1, "b"], [0.35, 0, 3.15, 1.3, 1.3, 1, "a"], [0.8, 0.1, 4.2, 1.3, 1.3, 1, "a"],
    [3.6, 0.2, 0, 1.3, 1.3, 1, "c"], [2.6, 2.4, 0, 1.3, 1.3, 1, "c"], [5.4, 1.5, 0, 1.3, 1.3, 1, "c"],
  ],
  pipeline: () => [
    [0, 0, 0, 1.7, 1.7, 2.8, "a"], [1.7, 0.6, 0.5, 1.1, 0.5, 0.35, "c"], [2.8, 0, 0, 1.7, 1.7, 2.1, "a"], [4.5, 0.6, 0.5, 1.1, 0.5, 0.35, "c"],
    [5.6, 0, 0, 1.7, 1.7, 1.4, "a"], [7.3, 0.6, 0.5, 1.1, 0.5, 0.35, "c"], [8.4, 0, 0, 1.7, 1.7, 1.7, "b"],
  ],
  ring: () => range(12).map((i): Box => {
    const t = (i / 12) * Math.PI * 2;
    const key = i >= 1 && i <= 3;
    // Rounded, because browsers and Node disagree about the last digit, which changed the drawing order.
    const at = (v: number) => Math.round((3.4 + v * 3.4) * 1000) / 1000;
    return [at(Math.cos(t)), at(Math.sin(t)), 0, 1.1, 1.1, key ? 1.7 : 0.9, key ? "b" : i % 2 ? "a" : "c"];
  }),
  agreement: () => ([[0, 0, 4], [3.4, 0, 4], [1.7, 1.7, 6], [0, 3.4, 4], [3.4, 3.4, 3]] as const).flatMap(([x, y, n]) => range(n).map((k): Box => [x, y, k * 0.6, 1.4, 1.4, 0.48, n === 6 ? "b" : k === 3 ? "c" : "a"])),
  outlier: () => range(28).map((n): Box => {
    const [i, j] = [n % 7, Math.floor(n / 7)];
    return i === 5 && j === 1 ? [i, j, 0, 0.8, 0.8, 5, "b"] : [i, j, 0, 0.8, 0.8, vary(n, [0.5, 0.9, 0.7, 1.2, 0.6]), n % 5 === 0 ? "c" : "a"];
  }),
  layers: () => range(6).map((k): Box => [0, 0, k * 0.95, 4.2, 4.2, 0.42, k === 3 ? "b" : k % 2 ? "c" : "a"]),
  loop: () => [
    [1.4, 0.45, 0.4, 3.2, 0.5, 0.3, "c"], [0.45, 1.4, 0.4, 0.5, 3.2, 0.3, "c"], [1.4, 5.05, 0.4, 3.2, 0.5, 0.3, "c"], [5.05, 1.4, 0.4, 0.5, 3.2, 0.3, "c"],
    [0, 0, 0, 1.4, 1.4, 1.4, "a"], [4.6, 0, 0, 1.4, 1.4, 1.4, "a"], [0, 4.6, 0, 1.4, 1.4, 1.4, "a"], [4.6, 4.6, 0, 1.4, 1.4, 2.2, "b"],
  ],
  shelf: () => [0, 2.7].flatMap((z, row): Box[] => [
    [0, 0, z, 7, 1.6, 0.25, "c"],
    ...range(9).map((i): Box => (row === 1 && i === 5 ? [0.2 + i * 0.75, 1, z + 0.25, 0.6, 1.4, 1.9, "b"] : [0.2 + i * 0.75, 0.1, z + 0.25, 0.6, 1.4, vary(i + row * 4, [1.4, 1.9, 1.6, 2]), i % 4 === 2 ? "c" : "a"])),
  ]),
  barriers: () => range(4).flatMap((i): Box[] => {
    const x = i * 2.3;
    const t: Tone = i % 2 ? "c" : "a";
    return [[x, 0, 0, 0.4, 1.4, 3.8, t], [x, 1.4, 0, 0.4, 1, 1.4, t], [x, 1.4, 2.4, 0.4, 1, 1.4, t], [x, 2.4, 0, 0.4, 1.4, 3.8, t], [x + 0.4, 1.7, 1.7, 1.9, 0.4, 0.4, "b"]];
  }),
  smaller: () => [[0, 0, 0, 3.4, 3.4, 3.4, "c"], [4.1, 0.6, 0, 2.2, 2.2, 2.2, "a"], [7, 1, 0, 1.4, 1.4, 1.4, "a"], [9.1, 1.25, 0, 0.9, 0.9, 0.9, "b"]],
} satisfies Record<string, () => Box[]>;

export type ArtId = keyof typeof SCENES;

export const ARTS: readonly { id: ArtId; label: string }[] = [
  { id: "agreement", label: "Agreement: matching stacks and a leader" },
  { id: "barriers", label: "Barriers: holes that line up" },
  { id: "columns", label: "Columns: one pulled from a table" },
  { id: "gate", label: "Gate: mixed shapes in, one shape out" },
  { id: "layers", label: "Layers: stacked sheets" },
  { id: "loop", label: "Loop: four steps in a circle" },
  { id: "outlier", label: "Outlier: one tall bar" },
  { id: "pipeline", label: "Pipeline: steps joined together" },
  { id: "ring", label: "Ring: nodes in a circle" },
  { id: "search", label: "Search: one match in a grid" },
  { id: "shelf", label: "Shelf: one book pulled out" },
  { id: "smaller", label: "Smaller: big to small" },
  { id: "tokens", label: "Tokens: a few on a plain base" },
  { id: "topple", label: "Topple: a tower giving way" },
  { id: "tree", label: "Tree: a path down to one leaf" },
  { id: "wall", label: "Wall: a small thing well protected" },
];

const BY_TYPE: Record<TypeId, ArtId> = {
  deep_dive: "layers", research: "search", release: "columns", tool: "pipeline", case_study: "wall",
  incident: "topple", tutorial: "tree", opinion: "gate", news: "outlier",
};
export const artFor = (s: { art?: ArtId; type: TypeId }): ArtId => s.art ?? BY_TYPE[s.type];

/* ── Drawing ───────────────────────────────────────────────────────── */
const U = 20;
/** The space between shading lines, in box units. */
const GAP = 0.17;
const px = (x: number, y: number, z: number): [number, number] => [(x - y) * 0.866 * U, ((x + y) / 2 - z) * U];

/** True when `a` is behind `b`, false when it's in front, null when the order can't matter. */
function behind(a: Box, b: Box): boolean | null {
  const E = 1e-6;
  const back = a[0] + a[3] <= b[0] + E || a[1] + a[4] <= b[1] + E || a[2] + a[5] <= b[2] + E;
  const front = b[0] + b[3] <= a[0] + E || b[1] + b[4] <= a[1] + E || b[2] + b[5] <= a[2] + E;
  return back === front ? null : back;
}
const nearness = (b: Box) => Math.round((b[0] + b[1] + b[2] + (b[3] + b[4] + b[5]) / 2) * 1000);

/** Back to front, so nearer boxes cover farther ones. */
export function paintOrder(boxes: Box[]): Box[] {
  const left = [...boxes].sort((a, b) => nearness(a) - nearness(b));
  const out: Box[] = [];
  while (left.length) {
    const i = left.findIndex((a) => left.every((b) => a === b || behind(b, a) !== true));
    out.push(...left.splice(Math.max(i, 0), 1));
  }
  return out;
}

/** `hatch` shades the right side with lines that follow its perspective. */
export interface Drawn { tone: Tone; top: string; left: string; right: string; hatch: string }
/** `ground` is a field of dots the boxes stand on. */
export interface Drawing { viewBox: string; ground: string; boxes: Drawn[] }
const cache = new Map<ArtId, Drawing>();

export function draw(id: ArtId): Drawing {
  const hit = cache.get(id);
  if (hit) return hit;
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const face = (...pts: [number, number, number][]) => pts.map((p) => {
    const [x, y] = px(...p);
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  const at = (x: number, y: number, z: number) => px(x, y, z).map((n) => n.toFixed(1)).join(" ");
  const scene = SCENES[id]() as Box[];
  const boxes = paintOrder(scene).map(([x, y, z, w, d, h, tone]): Drawn => ({
    tone,
    top: face([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]),
    left: face([x, y + d, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x, y + d, z]),
    right: face([x + w, y, z + h], [x + w, y + d, z + h], [x + w, y + d, z], [x + w, y, z]),
    hatch: range(Math.max(0, Math.ceil(h / GAP) - 1)).map((i) => `M${at(x + w, y, z + (i + 1) * GAP)}L${at(x + w, y + d, z + (i + 1) * GAP)}`).join(""),
  }));
  // Dots on a grid around the footprint, in the shape of an ellipse so the field has no corners.
  const [gx0, gy0, gx1, gy1] = [Math.min(...scene.map((b) => b[0])), Math.min(...scene.map((b) => b[1])), Math.max(...scene.map((b) => b[0] + b[3])), Math.max(...scene.map((b) => b[1] + b[4]))];
  const [cx, cy, rx, ry] = [(gx0 + gx1) / 2, (gy0 + gy1) / 2, (gx1 - gx0) / 2 + 2, (gy1 - gy0) / 2 + 2];
  const ground = range(Math.ceil(rx * 2) + 1).flatMap((i) => range(Math.ceil(ry * 2) + 1).map((j): [number, number] => [Math.floor(cx - rx) + i, Math.floor(cy - ry) + j]))
    .filter(([x, y]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1).map(([x, y]) => `M${at(x, y, 0)}h.01`).join("");
  const pad = 6;
  const drawing = { ground, viewBox: [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2].map((n) => n.toFixed(1)).join(" "), boxes };
  cache.set(id, drawing);
  return drawing;
}
