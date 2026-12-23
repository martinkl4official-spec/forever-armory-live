import { readdir, stat, writeFile } from "node:fs/promises";

const root = new URL("../public/artwork/heroes/", import.meta.url);
const output = new URL("../src/lib/hero-art-manifest.json", import.meta.url);
const files = (await readdir(root, { recursive: true }))
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => path.endsWith(".webp"))
  .sort();
const paths = new Set(files);
const variants = [];

for (const faction of ["alliance", "horde"]) {
  if (!paths.has(`${faction}-background.webp`)) {
    throw new Error(`Missing shared backdrop for ${faction}`);
  }
}

for (const path of files) {
  if (/^(alliance|horde)-background\.webp$/.test(path)) continue;

  const match = /^(alliance|horde)\/[a-z-]+\/[a-z-]+-(male|female)(-avatar)?\.webp$/.exec(path);
  if (!match) throw new Error(`Unexpected Hero Art Library file: ${path}`);

  const isAvatar = Boolean(match[3]);
  const stem = path.replace(/(-avatar)?\.webp$/, "");
  const pair = `${stem}${isAvatar ? "" : "-avatar"}.webp`;
  if (!paths.has(pair)) throw new Error(`Missing matching WebP for ${path}: ${pair}`);

  const { size } = await stat(new URL(path, root));
  if (size > (isAvatar ? 24 : 300) * 1024) throw new Error(`File exceeds its size budget: ${path}`);
  if (!isAvatar) variants.push(stem);
}

await writeFile(output, JSON.stringify(variants, null, 2) + "\n");
console.log(`Indexed ${variants.length} full-size WebPs and ${variants.length} roster avatars.`);
