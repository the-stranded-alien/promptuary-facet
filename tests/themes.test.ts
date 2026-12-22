import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast, facesOf, HUES, SHADES, THEMES, themesCss, type Palette } from "@/lib/themes";

it("app/themes.css is up to date (run npm run themes)", () => {
  expect(fs.readFileSync("app/themes.css", "utf8")).toBe(themesCss());
});

it("Light and Dark are the brand's own colours", () => {
  const css = fs.readFileSync("styles/promptuary.css", "utf8");
  const block = (sel: RegExp) => css.slice(css.search(sel)).split("\n}")[0];
  const token = (b: string, n: string) => b.match(new RegExp(`--${n}:\\s*(#[0-9A-Fa-f]{6})`))?.[1].toUpperCase();
  for (const [id, sel] of [["light", /^:root \{/m], ["dark", /^\.dark[^{]*\{/m]] as const) {
    const p = THEMES.find((t) => t.id === id)!.normal, b = block(sel);
    for (const [n, v] of [["surface", p.surface], ["surface-2", p.surface2], ["surface-3", p.surface3], ["border", p.border], ["border-strong", p.borderStrong], ["text-1", p.text1], ["text-2", p.text2], ["text-3", p.text3]]) expect(token(b, n), `${id} ${n}`).toBe(v.toUpperCase());
  }
});

describe.each(THEMES.flatMap((t) => [[t.label, t.normal, 4.5], [`${t.label}, high contrast`, t.high, 7]] as [string, Palette, number][]))("%s", (_, p, min) => {
  const under = [p.page, p.surface, p.surface2, p.surface3, p.tile];
  it("text is readable on everything it sits on", () => {
    for (const bg of under) for (const c of [p.text1, p.text2, p.text3, p.text4, p.accentInk, p.danger, p.success]) expect(contrast(c, bg), `${c} on ${bg}`).toBeGreaterThanOrEqual(min);
    expect(contrast(p.onAccent, p.accent)).toBeGreaterThanOrEqual(min);
  });
  if (min === 7) it("edges are easy to see", () => {
    for (const bg of under) expect(contrast(p.borderStrong, bg), bg).toBeGreaterThanOrEqual(3);
  });
});

describe.each(THEMES.flatMap((t) => [[t.label, t.id, false], [`${t.label}, high contrast`, t.id, true]] as const))("faces in %s", (_, id, high) => {
  const f = facesOf(id, high), list = [...HUES.flatMap((h) => SHADES.map((s) => [`${h} ${s}`, f[h][s]] as const)), ["ink", f.ink] as const];
  it("text is readable on every plane", () => { for (const [n, x] of list) expect(contrast(x.on, x.bg), n).toBeGreaterThanOrEqual(high ? 7 : 4.5); });
  it("the block that matters stands out", () => { for (const [n, x] of list) expect(contrast(x.key, x.bg), n).toBeGreaterThanOrEqual(1.5); });
});
