import { draw, type ArtId } from "@/lib/art";

/** Decorative: the title and the reason to read carry the meaning, so screen readers skip it. */
export function StoryArt({ art }: { art: ArtId }) {
  const { viewBox, ground, boxes } = draw(art);
  return (
    <svg className="f-art" viewBox={viewBox} aria-hidden="true" focusable="false">
      <path className="ground" d={ground} />
      {boxes.map((b, i) => (
        <g key={i} data-tone={b.tone} style={{ animationDelay: `${Math.round((i / boxes.length) * 420)}ms` }}>
          <polygon className="l" points={b.left} /><polygon className="r" points={b.right} /><polygon className="t" points={b.top} />
          <path className="h" d={b.hatch} />
        </g>
      ))}
    </svg>
  );
}
