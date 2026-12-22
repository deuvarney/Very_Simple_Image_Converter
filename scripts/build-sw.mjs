// Writes out/sw.js, listing every exported file so the app works offline
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const root = join(import.meta.dirname, "..");
const out = join(root, "out");

const entries = await readdir(out, { recursive: true, withFileTypes: true });
const files = entries
  .filter((entry) => entry.isFile())
  .map((entry) => relative(out, join(entry.parentPath, entry.name)))
  // Skip dotfiles, a previous service worker, and copied TypeScript sources
  .filter((file) => !/(^|[\\/])\.|^sw\.js$|\.ts$/.test(file))
  .sort();

const template = await readFile(join(import.meta.dirname, "sw-template.js"), "utf8");
const hash = createHash("sha256").update(template);
for (const file of files) hash.update(file).update(await readFile(join(out, file)));
const version = hash.digest("hex").slice(0, 12);

// URLs are relative to the service worker, so any base path works
const urls = files.map((file) =>
  file === "index.html"
    ? "./"
    : file.split(sep).map(encodeURIComponent).join("/"),
);

await writeFile(
  join(out, "sw.js"),
  template
    .replace('"__VERSION__"', JSON.stringify(version))
    .replace("__FILES__", JSON.stringify(urls, null, 2)),
);
console.log(`Service worker ${version}: ${files.length} files`);
