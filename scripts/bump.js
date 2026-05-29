/**
 * Rewrite module.json version + download URL.
 *
 * Usage: bun run scripts/bump.js 0.2.0
 */
import { readFile, writeFile } from "node:fs/promises";

const [, , version] = process.argv;
if (!version) {
  console.error("Usage: bun run scripts/bump.js <version>");
  process.exit(1);
}

const m = JSON.parse(await readFile("./module.json", "utf8"));
m.version = version;
const repo = m.url.replace(/^https:\/\/github.com\//, "").replace(/\/$/, "");
m.download = `https://github.com/${repo}/releases/download/release-${version}/${m.id}-release-${version}.zip`;
await writeFile("./module.json", `${JSON.stringify(m, null, 2)}\n`);
console.log(`Bumped to ${version}\n  download: ${m.download}`);
