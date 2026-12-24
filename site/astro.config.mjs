// The agent-orchestration site on the MrBogomips site harness. The URL, base path, languages, mark
// and inks come from the site's entry ("agent-orchestration") in the governed-site registry of
// @mrbogomips/seo; the site adds its title, sidebar, edit link and its own styles. Pages read the
// plugins' versions, the diagrams and the user manual's screenshots from the repository around
// `site/`, so Vite may serve files from the whole repository.
import { fileURLToPath } from "node:url";
import { defineSiteConfig } from "@mrbogomips/theme";

const repository = fileURLToPath(new URL("..", import.meta.url));
const REPO_URL = "https://github.com/MrBogomips/agent-orchestration";

export default defineSiteConfig("agent-orchestration", {
  zoomImages: true,
  valueProposition: {
    en: "decide once, spend where it counts",
    it: "una decisione, la spesa dove conta",
  },
  starlight: {
    title: "agent-orchestration",
    customCss: ["./src/styles/site.css"],
    social: [{ icon: "github", label: "GitHub", href: REPO_URL }],
    editLink: { baseUrl: `${REPO_URL}/edit/main/site/` },
    sidebar: [
      { label: "Overview", translations: { it: "Panoramica" }, slug: "" },
      { label: "Concept", translations: { it: "Concetti" }, slug: "concept" },
      { label: "Scenarios", translations: { it: "Scenari" }, slug: "scenarios" },
      { label: "Quickstart", translations: { it: "Guida rapida" }, slug: "quickstart" },
      {
        label: "Plugins",
        translations: { it: "Plugin" },
        items: [
          { label: "session-hub", slug: "session-hub" },
          { label: "model-router", slug: "model-router" },
        ],
      },
      { label: "Architecture", translations: { it: "Architettura" }, slug: "architecture" },
      { label: "Changelog", translations: { it: "Changelog" }, slug: "changelog" },
      {
        label: "User manual (PDF)",
        translations: { it: "Manuale utente (PDF)" },
        link: "https://mrbogomips.github.io/agent-orchestration/downloads/user-manual.pdf",
      },
    ],
  },
  astro: {
    vite: {
      server: { fs: { allow: [repository] } },
      // The home runs the plugins' own modules. Their folders have a tsconfig.json that extends types the engine generates
      // on a developer's machine, so the resolver must not read it.
      resolve: { tsconfigPaths: false },
    },
  },
});
