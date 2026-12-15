import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "site");

const PORT = Number(process.env.PORT || process.argv.find((a, i, arr) => arr[i - 1] === "--port") || 4190);
const HOST = "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  if (clean === "/" || clean === "/index.html" || clean === "/sticker-sheet.html") {
    return path.join(SITE, "sticker-sheet.html");
  }
  if (clean === "/animated" || clean === "/animated.html" || clean === "/animated-sheet.html") {
    return path.join(SITE, "animated.html");
  }
  const rel = clean.replace(/^\/+/, "");
  const target = path.resolve(ROOT, rel);
  if (!target.startsWith(ROOT)) return null;
  return target;
}

const server = http.createServer(async (req, res) => {
  const filePath = resolveFile(req.url || "/");
  if (!filePath) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  try {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(data);
  } catch (err) {
    if (err && err.code === "ENOENT") {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Server error");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Open Icon Library local server running:`);
  console.log(`  Static sticker sheet:   http://localhost:${PORT}/`);
  console.log(`  Animated sticker sheet: http://localhost:${PORT}/animated.html`);
});
