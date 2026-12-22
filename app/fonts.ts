import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque, Inter, JetBrains_Mono, Literata, Newsreader, Source_Serif_4 } from "next/font/google";

// next/font downloads the files at build time and serves them from this site: no request to Google at runtime.
// Only the defaults are preloaded. A browser fetches the others when someone picks them in Settings.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
/** Headlines, page titles and big numbers. */
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz"], variable: "--font-bricolage", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap", preload: false });
const newsreader = Newsreader({ subsets: ["latin"], axes: ["opsz"], variable: "--font-newsreader", display: "swap" });
const sourceSerif = Source_Serif_4({ subsets: ["latin"], axes: ["opsz"], variable: "--font-source-serif", display: "swap", preload: false });
const literata = Literata({ subsets: ["latin"], axes: ["opsz"], variable: "--font-literata", display: "swap", preload: false });
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-atkinson", display: "swap", preload: false });

export const fontClasses = [inter, bricolage, mono, newsreader, sourceSerif, literata, atkinson].map((f) => f.variable).join(" ");
