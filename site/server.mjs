import http from "node:http";
import { existsSync, realpathSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json",
};

const REDIRECTS = new Map([
  ["/sticker-sheet", "/#browse"],
  ["/sticker-sheet.html", "/#browse"],
  ["/animated", "/site/animated.html"],
  ["/animated.html", "/site/animated.html"],
  ["/animated-sheet.html", "/site/animated.html"],
  ["/directions", "/site/directions.html"],
  ["/directions.html", "/site/directions.html"],
]);

function readArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx < 0) return fallback;
  return process.argv[idx + 1] ?? fallback;
}

async function resolveSafeFile(realRoot, urlPath) {
  let clean;
  try {
    clean = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return { status: 400 };
  }
  const redirect = REDIRECTS.get(clean);
  if (redirect) return { redirect };

  if (clean.endsWith("/")) clean += "index.html";
  const segs = clean.split("/").filter(Boolean);
  if (segs.some((s) => s === ".." || s === "." || (s.startsWith(".") && s !== ".nojekyll"))) {
    return { status: 403 };
  }

  let candidate = path.resolve(realRoot, ...segs);
  if (candidate !== realRoot && !candidate.startsWith(realRoot + path.sep)) {
    return { status: 403 };
  }

  try {
    const stat = await fs.stat(candidate);
    if (stat.isDirectory()) {
      candidate = path.join(candidate, "index.html");
    }
    const real = await fs.realpath(candidate);
    if (real !== realRoot && !real.startsWith(realRoot + path.sep)) {
      return { status: 403 };
    }
    return { file: real };
  } catch (err) {
    if (err && err.code === "ENOENT") return { status: 404 };
    return { status: 500 };
  }
}

export async function startServer({
  root = DEFAULT_ROOT,
  port = 4190,
  host = "127.0.0.1",
} = {}) {
  const realRoot = await fs.realpath(path.resolve(root));
  const server = http.createServer(async (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Method not allowed");
      return;
    }

    const result = await resolveSafeFile(realRoot, req.url || "/");
    if (result.redirect) {
      res.writeHead(302, { Location: result.redirect, "Cache-Control": "no-store" });
      res.end();
      return;
    }
    if (!result.file) {
      res.writeHead(result.status || 404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(result.status === 403 ? "Forbidden" : result.status === 400 ? "Bad request" : "Not found");
      return;
    }

    try {
      const data = await fs.readFile(result.file);
      const ext = path.extname(result.file).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME[ext] || "application/octet-stream",
        "Content-Length": String(data.length),
        "Cache-Control": "no-store",
      });
      if (req.method === "HEAD") res.end();
      else res.end(data);
    } catch {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Server error");
    }
  });

  await new Promise((resolve) => server.listen(port, host, resolve));
  const addr = server.address();
  return { server, host, port: addr.port, url: `http://${host}:${addr.port}` };
}

const isMain = existsSync(process.argv[1] ?? "") && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || readArg("--port", 4190));
  const host = readArg("--host", "127.0.0.1");
  const root = readArg("--root", DEFAULT_ROOT);
  const { port: actualPort } = await startServer({ root, port, host });
  console.log("Open Icon Library local server running:");
  console.log(`  Landing & catalog: http://localhost:${actualPort}/`);
  console.log(`  Animated lab:      http://localhost:${actualPort}/site/animated.html`);
  console.log(`  Icon contrasts:    http://localhost:${actualPort}/site/confusions.html`);
  console.log(`  Design directions: http://localhost:${actualPort}/site/directions.html`);
}
