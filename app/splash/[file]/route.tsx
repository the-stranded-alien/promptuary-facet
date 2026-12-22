import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { SCREENS, splashName } from "@/lib/splash";

/** What iPhones and iPads show while the installed app opens. Android makes its own from the manifest. */
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => SCREENS.map((s) => ({ file: splashName(s) }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const [width, height] = (await params).file.replace(".png", "").split("x").map(Number);
  const mark = `data:image/svg+xml;base64,${fs.readFileSync(path.join(process.cwd(), "public/promptuary-mark.svg")).toString("base64")}`;
  const size = Math.round(Math.min(width, height) * 0.26);
  return new ImageResponse((
    <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#f4f3fa" }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a picture, not a page */}
      <img src={mark} width={size} height={size} />
    </div>
  ), { width, height });
}
