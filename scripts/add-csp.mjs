// Adds a Content Security Policy to every exported page. GitHub Pages cannot
// send headers, so it is a <meta> tag, with a hash for each inline script.
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const out = join(import.meta.dirname, "..", "out");

function policy(hashes) {
  return [
    "default-src 'self'",
    // wasm-unsafe-eval lets the image codecs run, without allowing eval
    `script-src 'self' 'wasm-unsafe-eval' ${hashes.join(" ")}`,
    // antd writes its styles at run time
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    // Nothing can be sent to another site, which is the privacy promise
    "connect-src 'self' blob: data:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join("; ");
}

const entries = await readdir(out, { recursive: true, withFileTypes: true });
const pages = entries.filter((e) => e.isFile() && e.name.endsWith(".html"));

for (const page of pages) {
  const path = join(page.parentPath, page.name);
  const html = await readFile(path, "utf8");
  const scripts = html.matchAll(
    /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g,
  );
  const hashes = new Set(
    [...scripts].map(
      ([, code]) =>
        `'sha256-${createHash("sha256").update(code).digest("base64")}'`,
    ),
  );
  // The policy only covers what comes after it, so it goes first
  const charset = '<meta charSet="utf-8"/>';
  if (!html.includes(charset)) throw new Error(`No charset tag in ${path}`);
  await writeFile(
    path,
    html.replace(
      charset,
      `${charset}<meta http-equiv="Content-Security-Policy" content="${policy([...hashes])}"/>`,
    ),
  );
}
console.log(`Content Security Policy added to ${pages.length} pages`);
