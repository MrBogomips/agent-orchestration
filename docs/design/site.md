# Documentation site

A public site on GitHub Pages that sells and explains both plugins, in English and Italian, with a dark and a light
theme. The how-to of building it is in `site/README.md`; this page records what was decided
and why.

## Goals

- Show the value of the plugins at a glance, with real screenshots, and explain them well enough that a reader who
  is not technical understands what model-router does and why.
- Cover the concept, a quickstart, the architecture with diagrams, the ways of working that session-hub makes
  possible, model-router's algorithm, judge and statistics, the PDF manual and the changelog.
- Stay true: every claim matches the plugins' READMEs, `docs/architecture.md` and this folder.

Not a goal: replacing the user manual (the site links to it) or documenting other agents.

## Decisions

| Topic | Decision | Why |
|---|---|---|
| Style | The MrBogomips design system, through the site harness (`@mrbogomips/theme`): the house violet and the project's two inks, dark by default with a light theme and a reading mode | One look shared by every governed site; replaces the site's own "Quantum" style |
| Pages | Home, Concept, Scenarios, Quickstart, session-hub, model-router, Architecture, Changelog; English at the root, Italian under `/it/` with the same slugs; the old `/en/` addresses are redirect stubs | Covers what readers ask in the order they ask it; the harness puts the default language at the root |
| Build | Astro and Starlight on the harness (`site/`, pnpm); `site/check.mjs`, with Node alone, checks the sources in `tests/ci.sh` | The harness brings the gates (SEO, accessibility, previews) every governed site passes |
| Content | MDX pages, with three site components (`Shot`, `Diagram`, `Version`) and Starlight's tabs | Markdown copies and `llms.txt` come from the sources; layout blocks stay as small components |
| Diagrams | Hand-written SVG in English, inlined, coloured through the harness's tokens in `site/src/styles/site.css`, translated by a string table | One drawing per diagram that follows the theme and both languages |
| Translation | Each page has an English and an Italian file, both revised by an external editor; interface strings come from the harness; the diagrams' text from `diagrams/i18n/it.json` | Both languages are first-class pages; `check.mjs` fails on a page or a diagram text missing in one language |
| Screenshots | Real captures from demo hubs (Herdr and tmux), rendered from the terminal with `docs/manual/tools/shot.sh`; never the author's own Herdr session | Real interface, no client names on screen |
| Statistics | The first day is real data; seven days and a month are demonstration data, marked as such | model-router's measurements on the author's machine start on 21 November 2026 |
| Illustrations | Generated images in the site's palette, for scenarios and concepts only; never in place of a screenshot | They explain ideas; screenshots prove the product |
| Publishing | `.github/workflows/pages.yml` on every push to `main`: source check, build with the build checks, browser and preview gates, deploy; `validate` runs `site/check.mjs` on pull requests | The site cannot drift from the repository unnoticed |
| Review | The Definition of Done asks for a review of the site at the end of every work cycle | Text, diagrams and screenshots go stale with the plugins |

## Scenarios the site tells

1. One person with two hats: analyst and UI/UX designer, working in the analysis session while the master keeps the
   prototype session in step.
2. Developer, analyst and UI/UX designer across `product`, `design` and `prototype`.
3. AI pair programming, evolved: two colleagues, each paired with their own agent session, and a master that
   coordinates between them. Today this runs on one shared host (both attached to the same tmux or Herdr session),
   because session-hub's messages reach only sessions on the master's machine.
4. An AI-assisted, AI-mediated team: the Product Manager in the master; analyst, architect and designer on
   `design` and `prototype`; the fullstack developer on `product`. The prototype replaces costly hand-made mock-ups;
   the UI/UX designer provides the starting design system and the principles and patterns that the prototype and the
   product follow; the developer consults the prototype and the documentation while building.
