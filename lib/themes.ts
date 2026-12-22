/**
 * Every theme, in its normal and its high-contrast version. `npm run themes` writes app/themes.css from this file,
 * and the tests check that it's up to date and that every pair of colours is readable.
 * Light and Dark are the brand's own tokens (styles/promptuary.css); a test keeps them the same.
 */
export interface Palette {
  /** The page, then what sits on it. */
  page: string; surface: string; surface2: string; surface3: string; tile: string;
  border: string; borderLight: string; borderStrong: string;
  /** Text, strongest first. */
  text1: string; text2: string; text3: string; text4: string;
  /** Fills, what's written on them, and the same colour dark or light enough for text. */
  accent: string; onAccent: string; accentInk: string;
  /** The block that carries the idea in a picture, and its outline. */
  key: string; keyLine: string;
  danger: string; success: string;
}
export type ThemeId = "light" | "paper" | "ink" | "dark" | "midnight" | "dusk";
export interface Theme { id: ThemeId; label: string; note: string; dark: boolean; normal: Palette; high: Palette }

const AMBER = "#FEAA02";
const light: Palette = {
  page: "#FFFFFF", surface: "#FFFFFF", surface2: "#F8F7FD", surface3: "#EFEDF8", tile: "#EFEDF8",
  border: "#E3E1F0", borderLight: "#EEECF7", borderStrong: "#C9C5DE",
  text1: "#13111F", text2: "#35315A", text3: "#57537A", text4: "#625E80",
  accent: AMBER, onAccent: "#13111F", accentInk: "#8A5300", key: AMBER, keyLine: "#8C5E01", danger: "#C42B2E", success: "#0B7560",
};
const paper: Palette = {
  page: "#FAF5EA", surface: "#FFFCF5", surface2: "#F6EFE0", surface3: "#EFE6D3", tile: "#F1E9D8",
  border: "#DDD0B8", borderLight: "#E9DFCB", borderStrong: "#B5A480",
  text1: "#231B10", text2: "#463A2A", text3: "#63543F", text4: "#675843",
  accent: "#F0A31A", onAccent: "#231B10", accentInk: "#7E4A00", key: "#E89A12", keyLine: "#7A4E08", danger: "#AD2A1F", success: "#0D6650",
};
const ink: Palette = {
  page: "#FFFFFF", surface: "#FFFFFF", surface2: "#F7F7F7", surface3: "#EDEDED", tile: "#F3F3F3",
  border: "#D2D2D2", borderLight: "#E4E4E4", borderStrong: "#8C8C8C",
  text1: "#000000", text2: "#2E2E2E", text3: "#555555", text4: "#5C5C5C",
  accent: "#000000", onAccent: "#FFFFFF", accentInk: "#000000", key: "#1C1C1C", keyLine: "#000000", danger: "#000000", success: "#000000",
};
const dark: Palette = {
  page: "#0E0C1A", surface: "#16142A", surface2: "#1E1B36", surface3: "#262243", tile: "#16142A",
  border: "#2B2748", borderLight: "#221F3B", borderStrong: "#3E3966",
  text1: "#F3F1FF", text2: "#CAC6E6", text3: "#A6A1C9", text4: "#9893BC",
  accent: AMBER, onAccent: "#13111F", accentInk: AMBER, key: AMBER, keyLine: "#8C5E01", danger: "#FF7D7F", success: "#3DD6B3",
};
const midnight: Palette = {
  page: "#000000", surface: "#0C0C10", surface2: "#141419", surface3: "#1E1E25", tile: "#0E0E13",
  border: "#272730", borderLight: "#1D1D24", borderStrong: "#454552",
  text1: "#EFEFF3", text2: "#C4C4CD", text3: "#A0A0AC", text4: "#9696A3",
  accent: AMBER, onAccent: "#0C0C10", accentInk: AMBER, key: AMBER, keyLine: "#8C5E01", danger: "#FF8482", success: "#48D3AE",
};
const dusk: Palette = {
  page: "#24232E", surface: "#2B2A37", surface2: "#323140", surface3: "#3A3949", tile: "#2B2A37",
  border: "#403F4F", borderLight: "#353443", borderStrong: "#5E5C70",
  text1: "#DEDAE4", text2: "#C3BECD", text3: "#ADA8B9", text4: "#AAA5B6",
  accent: "#DFAB55", onAccent: "#211D16", accentInk: "#E2B263", key: "#D9A24A", keyLine: "#6F5120", danger: "#F09A98", success: "#7CC9B1",
};
/** Text is a step stronger, all lines are the strong one, and the accent's text is dark or light enough for 7:1. */
const strong = (p: Palette, line: string, text: [string, string, string], over: Partial<Palette>): Palette => ({ ...p, border: line, borderLight: line, borderStrong: line, text1: text[0], text2: text[1], text3: text[2], text4: text[2], ...over });

export const THEMES: readonly Theme[] = [
  { id: "light", label: "Light", note: "White, with violet greys", dark: false, normal: light, high: strong(light, "#625D88", ["#000000", "#1A1733", "#2A2650"], { surface3: "#E9E7F5", tile: "#F4F3FA", accentInk: "#5F3900", keyLine: "#000000", danger: "#8C1013", success: "#064D3F" }) },
  { id: "paper", label: "Paper", note: "Warm, like a printed page", dark: false, normal: paper, high: strong(paper, "#6A5A3E", ["#120C04", "#2A2013", "#3A2E1D"], { accentInk: "#573100", keyLine: "#120C04", danger: "#7F130B", success: "#05463A" }) },
  { id: "ink", label: "Ink", note: "Black and white only", dark: false, normal: ink, high: strong(ink, "#000000", ["#000000", "#000000", "#000000"], { key: "#000000" }) },
  { id: "dark", label: "Dark", note: "Deep violet", dark: true, normal: dark, high: strong(dark, "#8D88B6", ["#FFFFFF", "#F0EEFF", "#DAD6F5"], { page: "#06050D", surface: "#0E0C1A", surface2: "#16142A", surface3: "#1E1B36", tile: "#0E0C1A", accentInk: "#FFC04A", keyLine: "#000000", danger: "#FFACAD", success: "#7BEBD0" }) },
  { id: "midnight", label: "Midnight", note: "True black, for OLED screens", dark: true, normal: midnight, high: strong(midnight, "#8E8E9C", ["#FFFFFF", "#F2F2F6", "#DEDEE6"], { accentInk: "#FFC04A", keyLine: "#000000", danger: "#FFB0AE", success: "#85EBD0" }) },
  { id: "dusk", label: "Dusk", note: "Soft and low glare", dark: true, normal: dusk, high: strong(dusk, "#A09DB3", ["#F6F3FA", "#E9E5F0", "#DAD5E3"], { page: "#1A1923", surface: "#21202B", surface2: "#282733", surface3: "#302F3D", tile: "#21202B", accent: "#F0BC62", accentInk: "#F5C877", keyLine: "#1A1923", danger: "#FFBAB8", success: "#A3E6D1" }) },
];
export const themeOf = (id: ThemeId): Theme => THEMES.find((t) => t.id === id)!;

const NAMES: Record<keyof Palette, string> = {
  page: "page", surface: "surface", surface2: "surface-2", surface3: "surface-3", tile: "tile", border: "border", borderLight: "border-light", borderStrong: "border-strong",
  text1: "text-1", text2: "text-2", text3: "text-3", text4: "text-4", accent: "accent", onAccent: "on-accent", accentInk: "accent-ink", key: "key", keyLine: "key-line", danger: "danger", success: "success",
};
/** A palette as CSS variables, also used to preview a theme inside another one. */
export const cssVars = (p: Palette): Record<string, string> => Object.fromEntries(Object.entries(p).map(([k, v]) => [`--${NAMES[k as keyof Palette]}`, v]));

/* ── Faces ─────────────────────────────────────────────────────────── */
/**
 * A face is a solid plane in a topic's colour, like one side of the Promptuary cube. Stories, covers and page heads sit on them.
 * Three shades, so a day with five AI stories isn't five times the same violet. `ink` is the dark panel.
 */
export interface Face { bg: string; on: string; key: string }
export const HUES = ["violet", "magenta", "coral", "amber", "teal"] as const;
export const SHADES = ["solid", "soft", "deep"] as const;
export type Hue = (typeof HUES)[number];
export type Shade = (typeof SHADES)[number];
export type Faces = Record<Hue, Record<Shade, Face>> & { ink: Face };
const face = (bg: string, on: string, key: string): Face => ({ bg, on, key });
const W = "#FFFFFF", K = "#13111F";

const bright: Record<Hue, Face> = { violet: face("#581CF9", W, AMBER), magenta: face("#D31B75", W, "#FFC23D"), coral: face("#FF6A5E", K, "#581CF9"), amber: face("#FFB31F", K, "#581CF9"), teal: face("#22C7A0", K, "#D31B75") };
const deep: Record<Hue, Face> = { violet: face("#250B73", W, "#A98BFF"), magenta: face("#5A0A35", W, "#FF7DB8"), coral: face("#641714", W, "#FF8A80"), amber: face("#4B2F00", W, "#FFC23D"), teal: face("#063D33", W, "#3DE0BA") };
const all = (solid: Record<Hue, Face>, soft: Record<Hue, Face>, low: Record<Hue, Face>, ink: Face): Faces => ({ ...(Object.fromEntries(HUES.map((h) => [h, { solid: solid[h], soft: soft[h], deep: low[h] }])) as Record<Hue, Record<Shade, Face>>), ink });

const lightFaces = all(bright, { violet: face("#E4DBFF", K, "#581CF9"), magenta: face("#FFD6E8", K, "#D31B75"), coral: face("#FFDCD8", K, "#F04438"), amber: face("#FFE6AE", K, "#E08A00"), teal: face("#C2F2E4", K, "#0B9C7B") }, deep, face(K, W, AMBER));
const darkFaces = all(bright, { violet: face("#2C2163", "#F3F1FF", "#9C7BFF"), magenta: face("#471F3B", "#F3F1FF", "#FF5FA6"), coral: face("#4A2329", "#F3F1FF", "#FF7A70"), amber: face("#44331A", "#F3F1FF", AMBER), teal: face("#163F42", "#F3F1FF", "#2FD8B1") }, deep, face("#262243", "#F3F1FF", AMBER));
/** Softer, like ink on warm paper. */
const paperFaces = all(
  { violet: face("#5336B8", "#FFFCF5", "#F0A31A"), magenta: face("#B4275F", "#FFFCF5", "#F5BC55"), coral: face("#E9735B", "#231B10", "#4A2FA8"), amber: face("#F0A31A", "#231B10", "#5336B8"), teal: face("#3FAE92", "#231B10", "#8E1B4A") },
  { violet: face("#DFD6EE", "#231B10", "#5336B8"), magenta: face("#F3D3D9", "#231B10", "#B4275F"), coral: face("#F6D6C8", "#231B10", "#CF4F36"), amber: face("#F6DFAE", "#231B10", "#C67F0A"), teal: face("#CBE5D7", "#231B10", "#1F7F68") },
  { violet: face("#2B1C66", "#FFFCF5", "#B9A3F2"), magenta: face("#561230", "#FFFCF5", "#F08CB0"), coral: face("#5E2015", "#FFFCF5", "#F09A84"), amber: face("#4A3006", "#FFFCF5", "#F0B84E"), teal: face("#123F35", "#FFFCF5", "#6FCDB2") }, face("#231B10", "#FFFCF5", "#F0A31A"));
/** Lower contrast between plane and page, so nothing glares in a dark room. */
const duskFaces = all(
  { violet: face("#5546A6", "#F6F3FA", "#DFAB55"), magenta: face("#934069", "#F6F3FA", "#E2B263"), coral: face("#CC7A70", "#211D16", "#4B3C97"), amber: face("#CF9E4F", "#211D16", "#4B3C97"), teal: face("#5DA592", "#211D16", "#7E2F57") },
  { violet: face("#3B3660", "#EAE6F0", "#A797E8"), magenta: face("#4B3347", "#EAE6F0", "#D585AC"), coral: face("#4C3739", "#EAE6F0", "#E0958C"), amber: face("#473D31", "#EAE6F0", "#DFAB55"), teal: face("#30454A", "#EAE6F0", "#7CC9B1") },
  { violet: face("#2C2650", "#EAE6F0", "#A797E8"), magenta: face("#3D2536", "#EAE6F0", "#D585AC"), coral: face("#40282A", "#EAE6F0", "#E0958C"), amber: face("#3A3022", "#EAE6F0", "#DFAB55"), teal: face("#22383B", "#EAE6F0", "#7CC9B1") }, face("#3A3949", "#EAE6F0", "#DFAB55"));
/** Black, white and three greys. */
const greys = { solid: face("#000000", W, W), soft: face("#EDEDED", "#000000", "#000000"), deep: face("#3A3A3A", W, W) };
const inkFaces: Faces = { violet: greys, magenta: { solid: greys.deep, soft: greys.soft, deep: greys.solid }, coral: { solid: face("#CFCFCF", "#000000", "#000000"), soft: greys.soft, deep: greys.deep }, amber: greys, teal: { solid: greys.deep, soft: greys.soft, deep: greys.solid }, ink: greys.solid };
/** 7:1 or more everywhere, and still in colour. */
const strongHues: Record<Hue, Face> = { violet: face("#3A0FB0", W, "#FFC04A"), magenta: face("#8C0F4B", W, "#FFC04A"), coral: face("#FF9A92", "#000000", "#2A0A86"), amber: face(AMBER, "#000000", "#2A0A86"), teal: face("#4FE0BD", "#000000", "#6B0638") };
const strongLight = all(strongHues, Object.fromEntries(HUES.map((h) => [h, { ...lightFaces[h].soft, on: "#000000" }])) as Record<Hue, Face>, deep, face("#000000", W, "#FFC04A"));
const strongDark = all(strongHues, deep, deep, face("#000000", W, "#FFC04A"));

const FACES: { on: ThemeId[]; high: boolean; faces: Faces }[] = [
  { on: ["light"], high: false, faces: lightFaces }, { on: ["paper"], high: false, faces: paperFaces }, { on: ["dark", "midnight"], high: false, faces: darkFaces }, { on: ["dusk"], high: false, faces: duskFaces },
  { on: ["ink"], high: false, faces: inkFaces }, { on: ["ink"], high: true, faces: inkFaces }, { on: ["light", "paper"], high: true, faces: strongLight }, { on: ["dark", "midnight", "dusk"], high: true, faces: strongDark },
];
export const facesOf = (id: ThemeId, high: boolean): Faces => FACES.find((f) => f.on.includes(id) && f.high === high)!.faces;
const faceVars = (name: string, f: Face) => `--f-${name}: ${f.bg}; --f-${name}-on: ${f.on}; --f-${name}-key: ${f.key};`;
const facesCss = (): string[] => [
  ...FACES.map(({ on, high, faces }) => `${on.map((id) => `html.theme-${id}${high ? ".high-contrast" : ""}:root`).join(", ")} { ${HUES.flatMap((h) => SHADES.map((s) => faceVars(`${h}-${s}`, faces[h][s]))).join(" ")} ${faceVars("ink", faces.ink)} }`),
  ...HUES.flatMap((h) => SHADES.map((s) => `.f-face${s === "solid" ? "" : `[data-shade="${s}"]`}[data-facet="${h}"] { --c: var(--f-${h}-${s}); --on: var(--f-${h}-${s}-on); --lift: var(--f-${h}-${s}-key); }`)),
  ".f-face[data-facet=\"ink\"] { --c: var(--f-ink); --on: var(--f-ink-on); --lift: var(--f-ink-key); }",
];

/** The whole of app/themes.css. */
export function themesCss(): string {
  // :root makes these win over the brand's own .dark[data-facet] rules.
  const block = (selector: string, t: Theme, p: Palette) => `${selector} { ${Object.entries(cssVars(p)).map(([k, v]) => `${k}: ${v};`).join(" ")} --bg-app: ${t.dark ? p.page : p.surface2}; }`;
  return ["/* Written by `npm run themes` from lib/themes.ts. Change that file instead. */", ...THEMES.flatMap((t) => [block(`html.theme-${t.id}:root`, t, t.normal), block(`html.theme-${t.id}.high-contrast:root`, t, t.high)]), ...facesCss()].join("\n") + "\n";
}

const channel = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * channel((n >> 16) / 255) + 0.7152 * channel(((n >> 8) & 255) / 255) + 0.0722 * channel((n & 255) / 255); };
/** WCAG contrast ratio, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
