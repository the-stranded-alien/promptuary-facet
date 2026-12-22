import type { MetadataRoute } from "next";
import { SITE_NAME, TAGLINE } from "@/lib/taxonomy";

export const dynamic = "force-static";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME, short_name: "Newsletter", description: TAGLINE, id: "/", start_url: "/", display: "standalone", categories: ["news", "education"], background_color: "#f4f3fa", theme_color: "#feaa02",
    shortcuts: [{ name: "Reading list", url: "/reading-list/" }, { name: "Archive", url: "/archive/" }].map((s) => ({ ...s, icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }] })),
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
