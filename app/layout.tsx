import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/AppShell";
import { FacetProvider } from "@/components/FacetProvider";
import { getMetas } from "@/lib/content";
import { FONTS, PREFS_KEY, READING, VIEW_KEY } from "@/lib/prefs";
import { shareImage } from "@/lib/share";
import { startupImages } from "@/lib/splash";
import { SITE_NAME, SITE_URL, TAGLINE } from "@/lib/taxonomy";
import { fontClasses } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: TAGLINE,
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_GB", images: [shareImage("facet", TAGLINE)] },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Facet", statusBarStyle: "default", startupImage: startupImages },
  // Safari would turn long numbers in stories into phone links.
  formatDetection: { telephone: false },
  alternates: { types: { "application/rss+xml": [{ url: "/rss.xml", title: SITE_NAME }] } },
};
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0e0c1a" }],
};

/** Sets the theme, font and text settings before first paint, so none of them flash. `wait` hides the stories until the reader's own facet is in place. */
const BOOT = `try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||"{}"),t=p.theme==="light"||p.theme==="dark"?p.theme:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"),r=document.documentElement;if(t==="dark")r.classList.add("dark");if(p.highContrast===true)r.classList.add("high-contrast");if(${JSON.stringify(FONTS.map((f) => f.id))}.includes(p.font))r.dataset.font=p.font;var o=${JSON.stringify(Object.fromEntries(Object.entries(READING).map(([k, list]) => [k, list.map((x) => x.id)])))};for(var k in o)if(o[k].includes(p[k]))r.dataset[k]=p[k];r.style.colorScheme=t;var v=new URLSearchParams(location.search).get("facet")||sessionStorage.getItem(${JSON.stringify(VIEW_KEY)})||p.facet||"all";if(v!=="all"||(p.mute||[]).length)r.dataset.wait=""}catch(e){}
addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.facetInstall=e});
if("serviceWorker"in navigator&&location.hostname!=="localhost")addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-facet="amber" className={fontClasses} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: BOOT }} /></head>
      <body><FacetProvider editions={getMetas()}><AppShell>{children}</AppShell></FacetProvider></body>
    </html>
  );
}
