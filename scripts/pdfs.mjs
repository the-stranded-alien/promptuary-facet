// Makes the ready PDF of every edition from the built site: out/print/<day>/ becomes out/pdf/<day>.pdf (npm run pdf).
// Finished ones are kept in .pdf-cache/ and only made again when the edition or the print design changes.
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const PORT = 4340, AT_ONCE = 4;
/** Older editions still have their print page. */
const KEEP = 365;
const cache = ".pdf-cache", dest = path.join("out", "pdf"), from = path.join("content", "editions");
const design = ["components/PrintView.tsx", "components/StoryArt.tsx", "app/print.css", "app/fonts.ts", "lib/print.ts", "lib/art.ts", "lib/front.ts", "lib/rank.ts", "lib/themes.ts", "lib/taxonomy.ts"].map((f) => fs.readFileSync(f, "utf8")).join("\n");
const days = fs.readdirSync(from).filter((f) => f.endsWith(".json")).sort().map((f, n) => {
  const hash = createHash("sha256").update(design).update(String(n)).update(fs.readFileSync(path.join(from, f))).digest("hex").slice(0, 16);
  return { day: f.slice(0, -5), kept: `${f.slice(0, -5)}-${hash}.pdf` };
}).slice(-KEEP);
fs.mkdirSync(cache, { recursive: true });
fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });
for (const f of fs.readdirSync(cache)) if (!days.some((d) => d.kept === f)) fs.rmSync(path.join(cache, f));

const todo = days.filter((d) => !fs.existsSync(path.join(cache, d.kept)));
if (todo.length) {
  const server = spawn(process.execPath, ["scripts/serve-out.mjs", String(PORT), "out"], { stdio: ["ignore", "pipe", "inherit"] });
  await new Promise((ok, no) => { server.stdout.once("data", ok); server.once("exit", () => no(new Error("The local server didn't start."))); });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const queue = [...todo];
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      for (let d; (d = queue.shift());) {
        for (let tries = 1; ; tries++) {
          try { await make(browser, d); break; } catch (e) { if (tries === 3) throw new Error(`${d.day}: ${e.message}`, { cause: e }); }
        }
      }
    }));
  } finally {
    await browser.close();
    server.kill();
  }
}
for (const d of days) fs.copyFileSync(path.join(cache, d.kept), path.join(dest, `${d.day}.pdf`));
console.log(`${days.length} PDFs in ${dest}, ${todo.length} of them new.`);

const size = fs.readdirSync("out", { recursive: true, withFileTypes: true }).reduce((n, f) => n + (f.isFile() ? fs.statSync(path.join(f.parentPath, f.name)).size : 0), 0) / 1e6;
console.log(`The site is ${size.toFixed(0)} MB. GitHub Pages holds 1,000.`);
if (size > 800) console.log("::warning::The site is close to GitHub Pages' limit. Lower STORY_DAYS in lib/share.ts or KEEP in scripts/pdfs.mjs.");

async function make(browser, { day, kept }) {
  // A fresh visitor outside the US: every story, Magazine, A4, in colour.
  const page = await browser.newPage({ locale: "en-GB", colorScheme: "light", serviceWorkers: "block", viewport: { width: 1440, height: 1000 } });
  try {
    await page.goto(`http://127.0.0.1:${PORT}/print/${day}/`);
    await page.locator("[data-print-ready] .f-sheet").first().waitFor();
    const sheets = await page.locator(".f-sheet").count();
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
    // Counts the pages the file really has: an empty extra one means the layout broke.
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length;
    if (pages !== sheets) throw new Error(`the PDF has ${pages} pages, the preview has ${sheets}`);
    fs.writeFileSync(path.join(cache, kept), pdf);
  } finally {
    await page.close();
  }
}
