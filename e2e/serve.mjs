// Minimal static server for the exported site in ./out
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = join(import.meta.dirname, "..", "out");
// GitHub Actions builds use the repository name as the base path (next.config.mjs)
const repo = process.env.GITHUB_ACTIONS
  ? process.env.GITHUB_REPOSITORY.split("/")[1]
  : "";
const base = repo ? `/${repo}` : "";

const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".wasm": "application/wasm",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
};

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  const relative = pathname.startsWith(`${base}/`)
    ? pathname.slice(base.length)
    : pathname;
  const path = normalize(decodeURIComponent(relative));
  const file = join(root, path.endsWith("/") ? `${path}index.html` : path);
  try {
    const body = await readFile(file);
    response.writeHead(200, {
      "content-type": types[extname(file)] ?? "application/octet-stream",
    });
    response.end(body);
  } catch {
    response.writeHead(404).end("Not found");
  }
}).listen(4173, "127.0.0.1");
