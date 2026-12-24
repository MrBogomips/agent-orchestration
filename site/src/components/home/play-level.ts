// The scene of the levels: the line follows what the plugin's own rules decide for the task, the session and the confidence.
import { all, one } from "@mrbogomips/components/line/dom";
import { animate } from "@mrbogomips/components/line/travel";
import { onArrival, press } from "./hand";
import { routeOf, type Options, type Task } from "./router";
import { LEVELS, levelDot, levelPath, levelY, type LevelSize } from "./scenes";

const MOVE_MS = 700;
const EFFORTS = ["low", "medium", "high", "xhigh"];
interface Place { readonly from: number; readonly to: number }

export function initLevel(): void {
  const scene = one("[data-router]")!;
  const options = JSON.parse(scene.dataset.options!) as Options;
  const state = JSON.parse(scene.dataset.start!) as { task: Task; session: string; confidence: number };
  const drawings = all<SVGSVGElement>("[data-level]", scene);
  const [tasks, sessions] = [all<HTMLButtonElement>("[data-task]", scene), all<HTMLButtonElement>("[data-session]", scene)];
  const confidence = one<HTMLInputElement>("[data-confidence]", scene)!;
  const [out, line] = [one("[data-out-confidence]", scene)!, one("[data-line-out]", scene)!];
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
    const { model, effort, line: text } = routeOf(state.task, state.session, state.confidence, options);
    const [from, to] = [drawn, placeOf(model)];
    line.textContent = text;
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
