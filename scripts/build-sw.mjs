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
  // Not needed offline: the link preview image, and the data Next fetches when
  // navigating between pages, which this app never does
  .filter((file) => !/^og\.png$|^[a-z]{2}[\\/].*\.txt$/.test(file))
  .sort();

// The large codecs are left out of the first download (see sw-template.js)
async function packOf(file) {
  if (file.endsWith(".wasm")) {
    if (file.includes("avif")) return "avif";
    if (file.includes("webp")) return "webp";
  }
  if (file.endsWith(".js")) {
    const source = await readFile(join(out, file), "utf8");
    // libheif carries its WebAssembly inside the script
    if (source.length > 1_000_000 && source.includes("HeifDecoder")) {
      return "heic";
    }
  }
}

const template = await readFile(
  join(import.meta.dirname, "sw-template.js"),
  "utf8",
);
const hash = createHash("sha256").update(template);
for (const file of files)
  hash.update(file).update(await readFile(join(out, file)));
const version = hash.digest("hex").slice(0, 12);

// URLs are relative to the service worker, so any base path works
const toURL = (file) => {
  const url = file.split(sep).map(encodeURIComponent).join("/");
  // Pages are requested as folders
  return url === "index.html" ? "./" : url.replace(/\/index\.html$/, "/");
};

const core = [];
const packs = { avif: [], webp: [], heic: [] };
for (const file of files) {
  const pack = await packOf(file);
  (pack ? packs[pack] : core).push(toURL(file));
}
// A renamed or moved codec must not slip back into the first download unnoticed
for (const [pack, urls] of Object.entries(packs)) {
  if (!urls.length) throw new Error(`No files found for the ${pack} codec`);
}

await writeFile(
  join(out, "sw.js"),
  template
    .replace('"__VERSION__"', JSON.stringify(version))
    .replace("__FILES__", JSON.stringify(core, null, 2))
    .replace("__PACKS__", JSON.stringify(packs, null, 2)),
);
console.log(
  `Service worker ${version}: ${core.length} files, plus codecs on demand`,
);
