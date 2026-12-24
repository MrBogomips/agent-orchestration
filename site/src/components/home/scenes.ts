// The drawings of the home. Each comes in a size for a wide screen and one for a narrow one; the scripts move them through
// data attributes, and a drawing nobody plays shows the job already done.
import { GHOST } from "@mrbogomips/components/line/drawing";
import { cells, FAR, frame, label, path, ring, room, route, track, traveller, type Point } from "./svg";
import type { HomeText } from "./text";

/** The repositories of the example, from the dearest model to the cheapest, with the model and the effort of each session. */
export const LANES = [
  { repo: "api", model: "opus", effort: "high", filled: 3 },
  { repo: "web", model: "sonnet", effort: "medium", filled: 2 },
  { repo: "docs", model: "haiku", effort: "low", filled: 1 },
] as const;
export type Repo = (typeof LANES)[number]["repo"];

/** A line that is dotted until it has happened. */
const pending = (d: string): string => path(d, GHOST) + path(d, "ln done", 'pathLength="1"');

/* ---------- the opening: one answer, three lanes ---------- */

const ACROSS = {
  width: 1320, height: 372, middle: 186, lanes: [62, 186, 310],
  you: 110, master: { x: 236, size: 92 }, split: 430, room: { x: 520, width: 330, height: 92 }, ask: 900, join: 1056, end: 1168, r: 13, radius: 34,
} as const;

/** From one height to another: level, across at `turn`, level again. */
const step = (from: Point, turn: number, to: Point, radius: number): string => route(from[1] === to[1] ? [from, to] : [from, [turn, from[1]], [turn, to[1]], to], radius);

interface Parts { readonly lines: string; readonly front: string }
const joined = (parts: readonly Parts[], key: keyof Parts): string => parts.map((part) => part[key]).join("");
/** What belongs to one repository, wherever it stands in the drawing. */
const ofLane = (repo: Repo, body: string): string => `<g data-lane="${repo}">${body}</g>`;
const ofWay = (way: "hub" | "hand", body: string): string => `<g data-way-part="${way}">${body}</g>`;
/** By hand every session runs on the model it was opened with. */
const OPENED_WITH = { model: "opus", effort: "high", filled: 3 } as const;

function laneAcross(i: number, t: HomeText["opening"]): Parts {
  const { middle, lanes, split, you, master, room: at, ask, join, end, r, radius } = ACROSS;
  const lane = LANES[i]!;
  const y = lanes[i]!;
  const right = at.x + at.width - 22;
  const session = ({ model, effort, filled }: { model: string; effort: string; filled: number }) => label(right, y - 11, `${model} · ${effort}`, "end", "fig__t--strong") + cells(right - 86, y + 7, 17, filled);
  return {
    lines: ofLane(lane.repo,
      ofWay("hand", path(step([you, middle], you + 90, [at.x, y], radius))) + ofWay("hub", path(step([master.x + 50, middle], split, [at.x, y], radius))) +
      path(`M${at.x + at.width} ${y} H${ask}`) + pending(step([ask, y], join, [end, middle], radius))),
    front: ofLane(lane.repo,
      room(at.x, y - at.height / 2, at.width, at.height) + label(at.x + 22, y - 9, lane.repo, "start", "fig__t--name") + label(at.x + 22, y + 21, t.work[lane.repo], "start") +
      ofWay("hub", session(lane)) + ofWay("hand", session(OPENED_WITH)) + ring(ask, y, r) + label(ask + 2, y - 26, t.ask, "middle", "fig__t--strong ask")),
  };
}

/* The dot passes under the rooms: it goes in by one side and comes out by the other. */
export function openingAcross(t: HomeText["opening"]): string {
  const { width, height, middle, you, master, lanes, ask, end, r, radius } = ACROSS;
  const parts = LANES.map((_, i) => laneAcross(i, t));
  const heart = master.x + master.size / 2;
  const body =
    path(`M-${FAR} ${middle} H${you}`) + ofWay("hub", path(`M${you} ${middle} H${master.x + 10}`)) + joined(parts, "lines") +
    `<g data-tail>${pending(`M${end} ${middle} H${FAR}`)}</g>` +
    ring(you, middle, r) + label(you, middle - 30, t.you, "middle", "fig__t--strong") +
    ring(end, middle, r * 1.6) + label(end, middle - 40, t.end, "middle", "fig__t--strong ended") +
    traveller(end, middle, 14) + joined(parts, "front") +
    ofWay("hub", room(master.x, middle - master.size / 2, master.size, master.size) + label(heart, middle - 62, t.master, "middle", "fig__t--strong") + label(heart, middle + 74, t.masterNote)) +
    track("master", `M${you} ${middle} H${heart}`) + track("go", `M${heart} ${middle} H${end}`) +
    LANES.map(({ repo }, i) => track(repo, step([you, middle], you + 90, [ask, lanes[i]!], radius))).join("");
  return frame(body, { width, height, weight: 9, cls: "only-l", description: t.scene, data: 'data-opening="across"' });
}

const DOWN = { width: 360, height: 486, columns: [62, 176, 290], you: 20, master: { y: 60, size: 64 }, split: 168, room: { y: 206, width: 104, height: 104 }, ask: 344, join: 400, end: 454, r: 9, radius: 18 } as const;

/** The same, going down the page. */
const fall = (from: Point, turn: number, to: Point, radius: number): string => route(from[0] === to[0] ? [from, to] : [from, [from[0], turn], [to[0], turn], to], radius);

function laneDown(i: number, t: HomeText["opening"]): Parts {
  const { columns, you, master, split, room: at, ask, join, end, r, radius } = DOWN;
  const [x, middle] = [columns[i]!, columns[1]];
  const lane = LANES[i]!;
  const session = ({ model, filled }: { model: string; filled: number }) => label(x, at.y + 62, model) + cells(x - 27.5, at.y + 77, 11, filled);
  return {
    lines: ofLane(lane.repo,
      ofWay("hand", path(fall([middle, you], you + 60, [x, at.y], radius))) + ofWay("hub", path(fall([middle, master.y + 40], split, [x, at.y], radius))) +
      path(`M${x} ${at.y + at.height} V${ask}`) + pending(fall([x, ask], join, [middle, end], radius))),
    front: ofLane(lane.repo,
      room(x - at.width / 2, at.y, at.width, at.height) + label(x, at.y + 34, lane.repo, "middle", "fig__t--name") +
      ofWay("hub", session(lane)) + ofWay("hand", session(OPENED_WITH)) + ring(x, ask, r) + label(x + 15, ask + 5, t.ask, "start", "fig__t--strong ask")),
  };
}

export function openingDown(t: HomeText["opening"]): string {
  const { width, height, columns, you, master, ask, end, r, radius } = DOWN;
  const middle = columns[1];
  const parts = LANES.map((_, i) => laneDown(i, t));
  const heart = master.y + master.size / 2;
  const body =
    ofWay("hub", path(`M${middle} ${you} V${master.y + 4}`)) + joined(parts, "lines") +
    ring(middle, you, r) + label(middle + 20, you + 5, t.you, "start", "fig__t--strong") +
    ring(middle, end, r * 1.6) + label(middle + 28, end + 5, t.end, "start", "fig__t--strong ended") +
    traveller(middle, end, 10) + joined(parts, "front") +
    ofWay("hub", room(middle - master.size / 2, master.y, master.size, master.size) + label(middle + 46, heart - 4, t.master, "start", "fig__t--strong") + label(middle + 46, heart + 16, t.masterNote, "start")) +
    track("master", `M${middle} ${you} V${heart}`) + track("go", `M${middle} ${heart} V${end}`) +
    LANES.map(({ repo }, i) => track(repo, fall([middle, you], you + 60, [columns[i]!, ask], radius))).join("");
  return frame(body, { width, height, weight: 6.5, cls: "only-sm", description: t.scene, data: 'data-opening="down"' });
}

/* ---------- where a message goes ---------- */

export const MESSAGES = ["question", "out-of-scope", "pr", "done", "abandoned"] as const;
export type Message = (typeof MESSAGES)[number];

/** The runs of each message, in order; a run that starts with "-" goes back along its line. */
export const ROUTES: Readonly<Record<Message, readonly string[]>> = {
  question: ["up", "you", "-you", "-up"],
  "out-of-scope": ["up", "api"],
  pr: ["up", "record"],
  done: ["up", "record"],
  abandoned: ["up", "record", "-record", "you"],
};

export function messagesScene(t: HomeText["where"]): string {
  const [api, web, docs] = [66, 210, 354];
  const master = { x: 146, y: 116, width: 128, height: 72 };
  const [middle, foot, top, height] = [master.y + master.height / 2, master.y + master.height, 312, 72];
  /** Where a message stops to be read: just under the master. */
  const door = foot + 14;
  const toLane = (x: number): string => fall([web, foot], 250, [x, top], 26);
  const lane = (x: number, repo: string) => room(x - 56, top, 112, height, "rm", `data-stop="${repo}"`) + label(x, top + 43, repo, "middle", "fig__t--name");
  const body =
    path(`M${web} 34 V${master.y}`) + [api, web, docs].map((x) => path(toLane(x))).join("") + path(`M${master.x + master.width} ${middle} H330`) +
    path(route([[api, top + height], [api, 420], [web, 420], [web, top + height]], 20), GHOST) + label((api + web) / 2, 448, t.never) +
    ring(web, 34, 13, "st", 'data-stop="you"') + label(web + 28, 39, t.you, "start", "fig__t--strong") +
    room(330, middle - 24, 80, 48, "rm", 'data-stop="record"') + label(370, middle + 5, t.record, "middle", "fig__t--strong") +
    lane(api, "api") + lane(web, "web") + lane(docs, "docs") +
    track("up", `M${web} ${top} V${door}`) + track("you", `M${web} ${door} V34`) + track("record", `M${web} ${door} V${middle} H318`) + track("api", fall([web, door], 250, [api, top], 26)) +
    traveller(web, top, 12) +
    // The message goes in at the door and comes out on the other side: it passes behind the room, never over its name.
    room(master.x, master.y, master.width, master.height, "rm", 'data-stop="master"') + label(web, middle + 6, t.master, "middle", "fig__t--name");
  return frame(body, { width: 420, height: 460, weight: 8, cls: "where__fig", description: t.scene, data: "data-messages" });
}

/* ---------- the level a task runs on ---------- */

/** From the dearest to the cheapest, as they stand in the drawing. */
export const LEVELS = ["fable", "opus", "sonnet", "haiku"] as const;
const LEVEL = {
  wide: { width: 720, height: 372, top: 56, step: 88, start: 26, judge: 236, turn: 350, room: { x: 450, width: 132, height: 56, cell: 18 }, r: 13, weight: 9, radius: 30, name: 26, cls: "only-ml" },
  narrow: { width: 340, height: 262, top: 40, step: 62, start: 12, judge: 100, turn: 164, room: { x: 212, width: 88, height: 42, cell: 12 }, r: 9, weight: 6.5, radius: 18, name: 8, cls: "only-s" },
} as const;
export type LevelSize = keyof typeof LEVEL;

export const levelY = (size: LevelSize, model: number): number => LEVEL[size].top + LEVEL[size].step * model;

/** The line of the start: it comes in on the session's level, meets the judge and goes on at the chosen one. */
export function levelPath(size: LevelSize, from: number, to: number): string {
  const { start, turn, radius } = LEVEL[size];
  const [a, b] = [levelY(size, from), levelY(size, to)];
  return Math.abs(a - b) < 1 ? route([[start, a], [FAR, a]]) : route([[start, a], [turn, a], [turn, b], [FAR, b]], Math.min(radius, Math.abs(a - b) / 2));
}

export function levelScene(t: HomeText["level"], size: LevelSize, from: number, to: number, filled: number): string {
  const { width, height, start, judge, room: at, r, weight, name, cls } = LEVEL[size];
  const [a, b] = [levelY(size, from), levelY(size, to)];
  const body =
    LEVELS.map((model, i) => path(`M${start} ${levelY(size, i)} H${FAR}`, GHOST) + label(name, levelY(size, i) - (size === "wide" ? 22 : 15), model, "start", "fig__t--strong")).join("") +
    // On a phone the room of a start on the dearest level stands at the right: the note goes beside the name.
    (size === "wide" ? label(width - 8, levelY(size, 0) - 22, t.dear, "end") : label(name + 46, levelY(size, 0) - 15, t.dear, "start")) +
    path(levelPath(size, from, to), "ln", "data-line") +
    `<g data-from transform="translate(0 ${a})">${ring(start, 0, r)}${ring(judge, 0, r)}${label(judge, r + 24, t.judge, "middle", "fig__t--strong")}</g>` +
    `<g data-to transform="translate(0 ${b})">${room(at.x, -at.height / 2, at.width, at.height)}${cells(at.x + (at.width - at.cell * 5.05) / 2, -at.cell / 2, at.cell, filled)}</g>` +
    traveller(at.x + at.width + r * 2.4, b, r * 1.1);
  return frame(body, { width, height, weight, cls: `level__fig ${cls}`, description: t.scene, data: `data-level="${size}"` });
}
export const levelDot = (size: LevelSize): number => LEVEL[size].room.x + LEVEL[size].room.width + LEVEL[size].r * 2.4;

/* ---------- what happens to the work afterwards ---------- */

const AFTER = {
  wide: { width: 1320, height: 236, middle: 122, report: 180, back: 430, turn: 760, end: 1120, high: 58, radius: 28, r: 13, weight: 9, cls: "only-ml" },
  narrow: { width: 340, height: 216, middle: 112, report: 40, back: 92, turn: 236, end: 292, high: 48, radius: 22, r: 9, weight: 6.5, cls: "only-s" },
} as const;
export type AfterSize = keyof typeof AFTER;

/** `bend` 0 is a straight line; 1 is the work done again: the line turns back on itself before it goes on. */
export function afterPath(size: AfterSize, bend: number, upTo = FAR): string {
  const { middle, back, turn, high, radius } = AFTER[size];
  const h = high * bend;
  const points: Point[] = bend < 0.02 ? [[-FAR, middle], [upTo, middle]] : [[-FAR, middle - h], [turn, middle - h], [turn, middle], [back, middle], [back, middle + h], [upTo, middle + h]];
  return route(points, Math.min(radius, h / 2));
}
/** Where the work leaves the line for good when it fails. */
export const breakAt = (size: AfterSize): number => (AFTER[size].back + AFTER[size].turn) / 2;
export const afterY = (size: AfterSize, bend: number): { report: number; end: number } => ({ report: AFTER[size].middle - AFTER[size].high * bend, end: AFTER[size].middle + AFTER[size].high * bend });
export const afterX = (size: AfterSize): { report: number; end: number } => ({ report: AFTER[size].report, end: AFTER[size].end });

export function afterScene(t: HomeText["measure"], size: AfterSize): string {
  const { width, height, middle, report, end, r, weight, cls } = AFTER[size];
  const wide = size === "wide";
  const body =
    path(afterPath(size, 0), GHOST, "data-ghost") + path(afterPath(size, 0), "ln", "data-line") + path("M0 0", "ln", "data-break") +
    `<g data-report transform="translate(0 ${middle})">${ring(report, 0, r)}${label(wide ? report : 8, -r - 16, t.report, wide ? "middle" : "start", "fig__t--strong")}</g>` +
    `<g data-outcome transform="translate(0 ${middle})">${ring(end, 0, r * 1.5)}${label(wide ? end : width - 4, r * 1.5 + 26, t.closes, wide ? "middle" : "end")}</g>` +
    traveller(end, middle, r * 1.1);
  return frame(body, { width, height, weight, cls: `after__fig ${cls}`, description: t.scene, data: `data-after="${size}"` });
}

/* ---------- the four ways of working ---------- */

/** People are rings, sessions are rooms: who decides, on the left, and the rooms that work, some with a colleague inside. */
const WAYS: readonly { rooms: number; master: boolean; inside: boolean; lead: boolean }[] = [
  { rooms: 2, master: false, inside: false, lead: true },
  { rooms: 3, master: true, inside: false, lead: true },
  { rooms: 2, master: true, inside: true, lead: false },
  { rooms: 3, master: true, inside: true, lead: true },
];

export function wayScene(index: number): string {
  const { rooms, master, inside, lead } = WAYS[index]!;
  const [width, height, middle] = [220, 120, 60];
  const ys = rooms === 2 ? [32, 88] : [20, 60, 100];
  const from = lead ? 18 : 84;
  const body = ys.map((y) => path(step([from, middle], 132, [172, y], 14)) + room(172, y - 15, 30, 30) + (inside ? ring(187, y, 6.5) : "")).join("") +
    (master ? room(68, middle - 16, 32, 32) : "") + (lead ? ring(18, middle, 9) : "");
  return frame(body, { width, height, weight: 6, cls: "way__fig" });
}
