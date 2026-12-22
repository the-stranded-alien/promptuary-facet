import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { FacetProvider } from "@/components/FacetProvider";
import { getMetas } from "@/lib/content";
import { PREFS_KEY } from "@/lib/prefs";
import { SITE_NAME, SITE_URL, TAGLINE } from "@/lib/taxonomy";
import "./globals.css";

// next/font downloads the files at build time and serves them from this site: no request to Google at runtime.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: TAGLINE,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_GB" },
  alternates: { types: { "application/rss+xml": [{ url: "/rss.xml", title: SITE_NAME }] } },
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f4f3fa" }, { media: "(prefers-color-scheme: dark)", color: "#0e0c1a" }],
};

/** Sets theme classes before first paint so there's no flash of the wrong theme. */
const BOOT = `try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||"{}"),t=p.theme==="light"||p.theme==="dark"?p.theme:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"),r=document.documentElement;if(t==="dark")r.classList.add("dark");if(p.highContrast===true)r.classList.add("high-contrast");r.style.colorScheme=t}catch(e){}
if("serviceWorker"in navigator&&location.hostname!=="localhost")addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-facet="amber" className={`${inter.variable} ${mono.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: BOOT }} /></head>
      <body><FacetProvider editions={getMetas()}><AppShell>{children}</AppShell></FacetProvider></body>
    </html>
  );
}
