// The scene of the measure: the reader says what happened to the work, the line bends or breaks and the figures follow.
import { all, one } from "@mrbogomips/components/line/dom";
import { animate, travel } from "@mrbogomips/components/line/travel";
import { onArrival, press } from "./hand";
import { RESULT, type AfterEvent, type Figures } from "./measure";
import { afterPath, afterX, afterY, breakAt, type AfterSize } from "./scenes";

const BEND_MS = 700;
const RUN_MS = 1700;
const FAR_LEFT = 4000;

export function initMeasure(): void {
  const scene = one("[data-after-scene]")!;
  const figures = JSON.parse(scene.dataset.figures!) as Record<AfterEvent, Figures>;
  const buttons = all<HTMLButtonElement>("[data-after-event]", scene);
  const drawings = all<SVGSVGElement>("[data-after]", scene);
  let bend = 0;
  let stop = (): void => {};

  const draw = (now: number, isBroken: boolean): void => {
    bend = now;
    for (const svg of drawings) {
      const size = svg.dataset.after as AfterSize;
      const { report, end } = afterY(size, now);
      one("[data-line]", svg)!.setAttribute("d", isBroken ? afterPath(size, 0, breakAt(size)) : afterPath(size, now));
      one("[data-ghost]", svg)!.setAttribute("d", afterPath(size, now));
      one("[data-break]", svg)!.setAttribute("d", isBroken ? `M${breakAt(size)} ${end - 16} v32` : "M0 0");
      one("[data-report]", svg)!.setAttribute("transform", `translate(0 ${report})`);
      one("[data-outcome]", svg)!.setAttribute("transform", `translate(0 ${end})`);
    }
  };

  /** The dot follows the line from the report to where the work ends. */
  const run = (isBroken: boolean): void => {
    for (const svg of drawings) {
      const size = svg.dataset.after as AfterSize;
      const line = one<SVGPathElement>("[data-line]", svg)!;
      const x = afterX(size);
      const past = isBroken ? 0 : FAR_LEFT - x.end;
      travel(one("[data-dot]", svg)!, line, FAR_LEFT + x.report, line.getTotalLength() - past, RUN_MS);
    }
  };

  const play = (event: AfterEvent): void => {
    const isBroken = RESULT[event] === "failure";
    const [from, to] = [bend, RESULT[event] === "rework" ? 1 : 0];
    for (const [name, value] of Object.entries(figures[event])) one(`[data-fig="${name}"]`, scene)!.textContent = value;
    stop();
    stop = animate(from === to ? 1 : BEND_MS, (share) => draw(from + (to - from) * share, isBroken && share === 1), () => run(isBroken));
  };
  for (const button of buttons) button.addEventListener("click", () => {
    press(buttons, button);
    play(button.dataset.afterEvent as AfterEvent);
  });
  onArrival(one(".after__draw", scene)!, () => run(false));
}
