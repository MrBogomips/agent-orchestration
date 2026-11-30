# Documentation site

The source of <https://mrbogomips.github.io/agent-orchestration/>, in English (at the root) and Italian
(under `it/`), with a dark and a light theme.

It is an Astro site on Starlight, themed and checked by the MrBogomips site harness: `@mrbogomips/theme`
gives the look, the header and footer, the language switch and the theme toggles; `@mrbogomips/seo` gives
the metadata, the sitemap, `llms.txt`, the Markdown copies and the gates. The site's URL, base path,
languages, mark and inks come from its entry, `agent-orchestration`, in the harness's registry.

## Build and preview

Requirements: Node 24 and pnpm 11.

```bash
cd site
pnpm install
pnpm build                  # writes the generated files, then astro build and the harness's build checks
pnpm preview                # http://localhost:4321/agent-orchestration/
node check.mjs              # the source check that tests/ci.sh runs, with Node alone
pnpm test                   # unit tests of the site's scripts
```

The harness packages are private on GitHub Packages: a developer reads them with a classic token that has
only `read:packages`, in the user-level `~/.npmrc`, never in the repository; the site's own `.npmrc` only
names the registry of the `@mrbogomips` scope.

## The site-kit plugin

The repository requires the `site-kit` Claude Code plugin (it draws the site's images). The declaration is
committed in `.claude/settings.json` at the repository root: the `web-platform` marketplace, the plugin enabled,
and a SessionStart hook that checks it is installed. `check:static` fails with the rule `site-kit-declaration`
while the declaration is incomplete. Each checkout installs the plugin once, from `site/`, then restarts the
session:

```bash
pnpm exec mrbogomips-seo site-kit install   # reads github.com/MrBogomips/web-platform
pnpm exec mrbogomips-seo site-kit setup     # writes or completes the declaration; a repeat run changes nothing
```

## Gates

```bash
pnpm exec mrbogomips-seo check:static dist --site agent-orchestration
pnpm exec mrbogomips-seo check:browser dist --site agent-orchestration    # needs: pnpm exec playwright install chromium
pnpm exec mrbogomips-seo check:previews dist --site agent-orchestration
```

`check.mjs` adds what the gates do not see: every page exists in both languages, Italian pages link Italian
pages, every link to an anchor finds it, every diagram text has its Italian translation, and no source
carries AI attribution.

## Layout

| Path | What it holds |
| --- | --- |
| `astro.config.mjs` | One call to the harness's `defineSiteConfig`: title, sidebar, edit link, styles |
| `src/content/docs/` | The pages in MDX, English at the root and Italian under `it/` |
| `src/components/` | `Shot` (a screenshot in a window frame), `Diagram` (an inlined diagram), `Version` |
| `src/lib/` | Reading the plugins' versions and the diagrams, with their translation |
| `src/styles/site.css` | The home page's sections, cards, steps, frames and the diagrams' classes, on the harness's tokens |
| `diagrams/<id>.svg` | Diagrams, written in English and inlined in the pages |
| `diagrams/i18n/it.json` | The diagrams' Italian text: `{ "English text": "translation" }` |
| `assets/img/`, `assets/shots/` | Illustrations and the screenshots taken for the site (`<name>.it.png` for an Italian one) |
| `glossary/` | The terms each language keeps or translates |
| `scripts/prepare.mjs` | Writes the changelog page, the PDF manual and the hero image before each build (all ignored by git) |
| `redirects.json` | The old `/en/` addresses, served as redirect stubs |

Screenshots that the user manual already has are imported from `docs/manual/images/`, so there is one copy;
the build serves every content image as WebP with a PNG or JPEG fallback. The changelog page is written from
`CHANGELOG.md` and shown to Italian readers as an untranslated page; the PDF manual is copied from
`docs/manual/user-manual.pdf`.

## Writing a page

A page is an MDX file with a `title` and a `description` (the gates want a title of 30 to 60 characters with
the site name, and a description of 70 to 160). Every page has an Italian twin with the same file name under
`it/`.

- **Headings** carry a fixed anchor before their text: `## <a id="scope" />3. Hard boundaries`. Links to a
  heading use the anchor (`/agent-orchestration/concept/#scope`), so they survive a change of wording and
  work the same in both languages.
- **Links** between pages are absolute paths with the base: `/agent-orchestration/quickstart/` in English,
  `/agent-orchestration/it/quickstart/` in Italian.
- **Screenshots**: `<Shot bar="herdr · hub">`, then a Markdown image with its alt text and a
  `<figcaption>`. **Diagrams**: `<Diagram id="d1-hub" lang="en">` with a `<figcaption>`. **Switches**
  (Herdr and tmux, terminal and desktop app): Starlight's `<Tabs syncKey="…">`, which keeps the same choice
  across the site.
- **Callouts**: `:::note`, `:::tip`, `:::warning`. Demonstration data is marked with
  `<span class="badge demo">Demo data</span>`.
- Facts go in the text, captions in the components' content. Use fenced code blocks with a language (`text`
  for plain output).

Tone: a colleague explaining the system during a knowledge transfer. Technical and exact, in full sentences,
saying why as well as what; no marketing filler, no invented facts. Every claim must match the plugins' READMEs,
`docs/architecture.md` and `docs/design/`.

## Writing a diagram

One SVG per file, hand-written: a `viewBox` and no fixed size, `role="img"`, a `<title>`, text only in `<text>`
and `<tspan>`, colours only through the classes of `src/styles/site.css` (`d-node`, `d-primary`, `d-accent`,
`d-zone`, `d-title`, `d-cap`, `d-edge` and the rest), never a colour value, so it follows the theme. Leave each
label room for an Italian text about a third longer than the English one, and add its translation to
`diagrams/i18n/it.json`: a missing one fails the build and `check.mjs`. Ids are prefixed with the file name at
build time.

## Publishing

`.github/workflows/pages.yml` checks the sources, builds the site with the harness's build checks, runs the
browser and preview gates on every push to `main` and deploys `site/dist/` to GitHub Pages (the repository's
Pages source must be "GitHub Actions").
