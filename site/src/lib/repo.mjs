// Facts the pages show that the repository already holds, read at build time so the site keeps no
// second copy: each plugin's version from its manifest. A missing file or field fails the build and names it.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

/** The repository root: the site is built from `site/`. */
export const REPO = resolve(process.cwd(), "..");

function read(path) {
  try {
    return readFileSync(path, "utf8");
  } catch (err) {
    throw new Error(`${path}: ${err.message}`);
  }
}

/** The version in `<plugin>/.claude-plugin/plugin.json`. */
export function version(plugin) {
  const path = join(REPO, plugin, ".claude-plugin", "plugin.json");
  const value = JSON.parse(read(path)).version;
  if (!value) throw new Error(`${path}: no version`);
  return value;
}
