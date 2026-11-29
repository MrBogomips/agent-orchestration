// Facts the pages show that the repository already holds, read at build time so the site keeps no
// second copy: each plugin's version from its manifest, and the diagrams with their Italian text.
// A missing file, field or translation fails the build and names it.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { scopeIds, stripXmlProlog, translateSvg } from "./diagrams.mjs";

/** The repository root: the site is built from `site/`. */
export const REPO = resolve(process.cwd(), "..");
const SITE = join(REPO, "site");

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

const dictionaries = new Map();
function dictionary(lang) {
  if (!dictionaries.has(lang)) dictionaries.set(lang, JSON.parse(read(join(SITE, "diagrams", "i18n", `${lang}.json`))));
  return dictionaries.get(lang);
}

/** The diagram `diagrams/<id>.svg`, its text in `lang`, its ids scoped to the diagram. */
export function diagram(id, lang) {
  let svg = stripXmlProlog(read(join(SITE, "diagrams", `${id}.svg`)));
  if (lang !== "en") {
    const { svg: translated, missing } = translateSvg(svg, dictionary(lang));
    if (missing.length) throw new Error(`diagrams/${id}.svg: no ${lang} text for ${missing.map((m) => JSON.stringify(m)).join(", ")}`);
    svg = translated;
  }
  return scopeIds(svg, id);
}
