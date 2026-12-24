// The scene of the levels: the line follows what the plugin's own rules decide for the task, the session and the confidence.
import { all, one } from "@mrbogomips/components/line/dom";
import { animate } from "@mrbogomips/components/line/travel";
import { onArrival, press } from "./hand";
import { routeOf, saidOf, type Options, type Said, type Task } from "./router";
import { LEVELS, levelDot, levelPath, levelY, type LevelSize } from "./scenes";

const MOVE_MS = 700;
const EFFORTS = ["low", "medium", "high", "xhigh"];
/** Writes a text and marks the words that differ from the one before: a change at the end of a line is easily missed. */
function rewrite(place: HTMLElement, text: string): void {
  const [before, after] = [place.textContent!.split(" "), text.split(" ")];
  if (place.textContent === text) return;
  let [head, tail] = [0, 0];
  while (head < after.length && before[head] === after[head]) head++;
  while (tail < after.length - head && tail < before.length - head && before.at(-1 - tail) === after.at(-1 - tail)) tail++;
  const end = after.length - tail;
  const changed = document.createElement("span");
  changed.className = "is-new";
  changed.textContent = after.slice(head, end).join(" ");
  place.replaceChildren(after.slice(0, head).map((word) => `${word} `).join(""), changed, after.slice(end).map((word) => ` ${word}`).join(""));
}

interface Place { readonly from: number; readonly to: number }

export function initLevel(): void {
  const scene = one("[data-router]")!;
  const options = JSON.parse(scene.dataset.options!) as Options;
  const state = JSON.parse(scene.dataset.start!) as { task: Task; session: string; confidence: number };
  const said = JSON.parse(scene.dataset.said!) as Said;
  const drawings = all<SVGSVGElement>("[data-level]", scene);
  const [tasks, sessions] = [all<HTMLButtonElement>("[data-task]", scene), all<HTMLButtonElement>("[data-session]", scene)];
  const confidence = one<HTMLInputElement>("[data-confidence]", scene)!;
  const [out, line, sentence] = [one("[data-out-confidence]", scene)!, one("[data-line-out]", scene)!, one("[data-said-out]", scene)!];
  const percent = new Intl.NumberFormat(document.documentElement.lang, { style: "percent" });
  const placeOf = (model: string): Place => ({ from: LEVELS.indexOf(state.session as (typeof LEVELS)[number]), to: LEVELS.indexOf(model as (typeof LEVELS)[number]) });
  let drawn = placeOf(routeOf(state.task, state.session, state.confidence, options).model);
  let stop = (): void => {};

  const draw = (place: Place): void => {
    drawn = place;
    for (const svg of drawings) {
      const size = svg.dataset.level as LevelSize;
      const y = levelY(size, place.to);
      one("[data-line]", svg)!.setAttribute("d", levelPath(size, place.from, place.to));
      one("[data-from]", svg)!.setAttribute("transform", `translate(0 ${levelY(size, place.from)})`);
      one("[data-to]", svg)!.setAttribute("transform", `translate(0 ${y})`);
      const dot = one("[data-dot]", svg)!;
      dot.setAttribute("cx", String(levelDot(size)));
      dot.setAttribute("cy", String(y));
    }
  };

  const show = (ms = MOVE_MS): void => {
    const outcome = routeOf(state.task, state.session, state.confidence, options);
    const { model, effort } = outcome;
    const [from, to] = [drawn, placeOf(model)];
    rewrite(line, outcome.line);
    rewrite(sentence, saidOf(said, state.session, outcome));
    out.textContent = percent.format(state.confidence);
    for (const svg of drawings) all<SVGElement>("[data-cell]", svg).forEach((cell, i) => cell.classList.toggle("is-on", i <= EFFORTS.indexOf(effort)));
    if (from.from === to.from && from.to === to.to) return;
    stop();
    stop = animate(ms, (share) => draw({ from: from.from + (to.from - from.from) * share, to: from.to + (to.to - from.to) * share }));
  };

  for (const button of tasks) button.addEventListener("click", () => {
    press(tasks, button);
    state.task = button.dataset.task as Task;
    show();
  });
  for (const button of sessions) button.addEventListener("click", () => {
    press(sessions, button);
    state.session = button.dataset.session!;
    show();
  });
  confidence.addEventListener("input", () => {
    state.confidence = Number(confidence.value) / 100;
    show();
  });
  // On arrival the line starts level with the session, as a start without the plugin would, and then goes down.
  onArrival(one(".level__draw", scene)!, () => {
    const rest = drawn;
    stop();
    draw({ from: rest.from, to: rest.from });
    stop = animate(1100, (share) => draw({ from: rest.from, to: rest.from + (rest.to - rest.from) * share }));
  });
}
