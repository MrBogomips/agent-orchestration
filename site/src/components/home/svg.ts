// What the drawings of this home add to the shared line: labels, tracks a script can follow, the bar of an effort and the
// frame, as SVG text.
import { path, round, route } from "@mrbogomips/components/line/drawing";

export { path, round, route };
export type Point = readonly [x: number, y: number, radius?: number];

/** Further than any window is wide: a line drawn to it runs on to the edge of the page. */
export const FAR = 4000;

export const escape = (text: string): string => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export const ring = (x: number, y: number, r: number, cls = "st", extra = ""): string =>
  `<circle class="${cls}" cx="${round(x)}" cy="${round(y)}" r="${round(r)}" ${extra}/>`;

/** The one thing that travels in a drawing. */
export const traveller = (x: number, y: number, r: number): string => ring(x, y, r, "dot", "data-dot");

/** An invisible path the dot can follow, by the name a script asks for. */
export const track = (name: string, d: string): string => `<path class="run" data-run="${name}" d="${d}"/>`;

export const label = (x: number, y: number, text: string, anchor: "start" | "middle" | "end" = "middle", cls = "", extra = ""): string =>
  `<text class="fig__t ${cls}" x="${round(x)}" y="${round(y)}" text-anchor="${anchor}" ${extra}>${escape(text)}</text>`;

export const room = (x: number, y: number, width: number, height: number, cls = "rm", extra = ""): string =>
  `<rect class="${cls}" x="${x}" y="${y}" width="${width}" height="${height}" ${extra}/>`;

/** The cells of an effort, as the plugins draw them: `low` fills one of four, `xhigh` all. */
export const CELLS = 4;
export const cells = (x: number, y: number, size: number, filled: number): string =>
  Array.from({ length: CELLS }, (_, i) => room(x + i * (size + size * 0.35), y, size, size, i < filled ? "cell is-on" : "cell", `data-cell="${i}"`)).join("");

interface Frame {
  readonly width: number;
  readonly height: number;
  readonly weight: number;
  readonly cls: string;
  /** What the drawing shows, for those who do not see it; without it the drawing is hidden from them. */
  readonly description?: string;
  /** Data attributes for the script that plays it. */
  readonly data?: string;
}

export const frame = (body: string, { width, height, weight, cls, description, data = "" }: Frame): string =>
  `<svg class="fig ${cls}" viewBox="0 0 ${width} ${height}" style="--fw:${weight}" ${data} ${description ? `role="img" aria-label="${escape(description)}"` : 'aria-hidden="true"'}>${body}</svg>`;
