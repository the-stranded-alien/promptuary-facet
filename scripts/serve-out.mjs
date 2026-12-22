// Serves the static export in out/ the way GitHub Pages does (folder index.html, 404.html).
// Used by the browser tests: node scripts/serve-out.mjs [port] [folder]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = path.resolve(process.argv[3] ?? "out");
const port = Number(process.argv[2] ?? 4330);
const types = { ".md": "text/markdown; charset=utf-8", ".xml": "application/xml", ".png": "image/png", ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };

http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  let file = path.join(root, decodeURIComponent(url.pathname));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  if (!fs.existsSync(file)) {
    res.writeHead(404, { "Content-Type": types[".html"] });
    fs.createReadStream(path.join(root, "404.html")).pipe(res);
    return;
  }
  const head = { "Content-Type": types[path.extname(file)] ?? "application/octet-stream", "Cache-Control": "max-age=600" };
  // GitHub Pages compresses text too, so speed tests here match the real site.
  if (/\.(html|js|css|json|svg|txt|xml|md|webmanifest)$/.test(file) && /gzip/.test(req.headers["accept-encoding"] ?? "")) {
    res.writeHead(200, { ...head, "Content-Encoding": "gzip" });
    fs.createReadStream(file).pipe(zlib.createGzip()).pipe(res);
    return;
  }
  res.writeHead(200, head);
  fs.createReadStream(file).pipe(res);
}).listen(port, "127.0.0.1", () => console.log(`Serving ${root} on http://127.0.0.1:${port}`));
