import type { FacetHue } from "@/lib/facets";

/* The cube of the Promptuary mark, repeated. It's whole at the right edge and comes apart towards the text. */
const H = 132, S = 19, HALF = 16.45;
const RAINBOW = ["amber", "coral", "magenta", "violet", "teal"] as const;
const SIDES = ["t", "l", "r"] as const;
type Side = (typeof SIDES)[number];

/** The same "random" number between 0 and 1 for the same place, on the server and in the browser. */
const chance = (a: number, b: number, c: number) => { let n = (a * 374761 + b * 668265 + c * 97531 + 1013) % 1000003; n = (n * 7919 + 4421) % 1000003; return ((n * 6007) % 1000003) / 1000003; };
const at = (x: number, y: number) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`;
const side = (s: Side, x: number, y: number) => {
  const c = at(x, y), left = at(x - HALF, y - S / 2), right = at(x + HALF, y - S / 2);
  if (s === "t") return `M${c}L${left}L${at(x, y - S)}L${right}Z`;
  return s === "l" ? `M${c}L${left}L${at(x - HALF, y + S / 2)}L${at(x, y + S)}Z` : `M${c}L${right}L${at(x + HALF, y + S / 2)}L${at(x, y + S)}Z`;
};

/** One path for every hue and side, so a pattern is at most 15 shapes. */
function draw(W: number): [string, string][] {
  const paths = new Map<string, string>();
  for (let row = 0; row * S * 1.5 < H + S; row++) for (let col = 0; col * HALF * 2 < W + HALF * 2; col++) {
    const x = col * HALF * 2 + (row % 2 ? HALF : 0), y = row * S * 1.5 + 4, there = Math.max(0, x / W - .04) * 1.9;
    const hue = RAINBOW[Math.min(4, Math.max(0, Math.floor((x / W) * 5.4 - .5 + (chance(col, row, 9) - .5) * 1.5)))]!;
    SIDES.forEach((s, i) => { if (chance(col, row, i) < there) { const k = `${hue} ${s}`; paths.set(k, (paths.get(k) ?? "") + side(s, x, y)); } });
  }
  return [...paths];
}
/** The narrow one is for phones and tablets, where the wide one would be cut off before it reached its colours. */
const SIZES = [["wide", 780, draw(780)], ["narrow", 260, draw(260)]] as const;

/** Decoration for a band in a facet's colour. `every` uses all the brand's colours instead of shades of one. */
export function FacetPattern({ every }: { every?: boolean }) {
  return (
    <div className="f-pattern" aria-hidden="true" data-every={every || undefined}>
      {SIZES.map(([size, W, paths]) => (
        <svg key={size} className={size} viewBox={`0 0 ${W} ${H}`} width={W} height={H} focusable="false">
          {paths.map(([k, d]) => { const [hue, s] = k.split(" "); return <path key={k} className={s} data-hue={hue} d={d} />; })}
        </svg>
      ))}
    </div>
  );
}

/** One small cube in a facet's colour, to tell the facets apart at a glance. */
export function FacetMark({ hue, every }: { hue: FacetHue; every?: boolean }) {
  return (
    <svg className="f-mark" viewBox="0 0 14 16" width="14" height="16" aria-hidden="true" focusable="false" data-hue={hue} data-every={every || undefined}>
      <path className="t" d="M7 0L14 4L7 8L0 4Z" /><path className="l" d="M0 4L7 8V16L0 12Z" /><path className="r" d="M14 4L7 8V16L14 12Z" />
    </svg>
  );
}
