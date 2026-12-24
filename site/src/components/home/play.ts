// The reader's hand on the home. Without scripts the drawings show the job already done; with them the reader does it.
import { all, one } from "@mrbogomips/components/line/dom";
import { travel } from "@mrbogomips/components/line/travel";
import { onArrival, press } from "./hand";
import { initLevel } from "./play-level";
import { initMeasure } from "./play-measure";
import { ROUTES, type Message } from "./scenes";

const isShown = (element: Element): boolean => element.getBoundingClientRect().width > 0;
const runOf = (svg: Element, name: string): SVGPathElement => one<SVGPathElement>(`[data-run="${name}"]`, svg)!;

/** Sends the dot of a drawing along one of its lines, `back` from the end to the start. */
function send(svg: Element, name: string, ms: number, done?: () => void, back = false): void {
  const way = runOf(svg, name);
  const length = way.getTotalLength();
  travel(one("[data-dot]", svg)!, way, back ? length : 0, back ? 0 : length, ms, done);
}

/* ---------- the opening: one answer, or one for each session ---------- */

const REPOS = ["api", "web", "docs"] as const;
const FIRST_MS = 1600;

function initOpening(): void {
  const room = one("[data-opening-room]")!;
  const drawings = all<SVGSVGElement>("[data-opening]", room);
  const ways = all<HTMLButtonElement>("[data-way-pick]", room);
  const go = one<HTMLButtonElement>("[data-approve]", room)!;
  const count = one("[data-count]", room)!;
  let answered = 0;
  let turn = 0; // what is under way belongs to a turn: a new one leaves the old behind
  let first: ReturnType<typeof setTimeout> | undefined;

  const isHub = (): boolean => room.dataset.way === "hub";
  const needed = (): number => (isHub() ? 1 : REPOS.length);
  const settle = (svg: Element, repo: string): void => all<SVGGElement>(`[data-lane="${repo}"]`, svg).forEach((part) => part.classList.add("is-done"));

  const reset = (): void => {
    turn += 1;
    answered = 0;
    room.classList.remove("is-over");
    for (const svg of drawings) {
      for (const part of all<SVGGElement>("[data-lane], [data-tail]", svg)) part.classList.remove("is-done");
      const { x, y } = runOf(svg, "master").getPointAtLength(0);
      const dot = one("[data-dot]", svg)!;
      dot.setAttribute("cx", String(x));
      dot.setAttribute("cy", String(y));
    }
    show();
  };
  const show = (): void => {
    count.textContent = String(needed() - answered);
    go.textContent = (answered === needed() ? go.dataset.again : go.dataset.first)!;
  };
  const finish = (svg: Element): void => {
    one("[data-tail]", svg)?.classList.add("is-done");
    room.classList.add("is-over");
  };

  const approve = (): void => {
    if (answered === needed()) return reset();
    const [mine, repo] = [turn, REPOS[answered]!];
    const last = ++answered === needed();
    show();
    for (const svg of drawings) {
      const still = (then: () => void) => () => { if (mine === turn) then(); };
      if (!isShown(svg)) {
        for (const each of isHub() ? REPOS : [repo]) settle(svg, each);
        if (last) one("[data-tail]", svg)?.classList.add("is-done");
      } else if (isHub()) {
        send(svg, "master", 600, still(() => {
          for (const each of REPOS) settle(svg, each);
          send(svg, "go", 2000, still(() => finish(svg)));
        }));
      } else {
        send(svg, repo, 1000, still(() => {
          settle(svg, repo);
          send(svg, repo, 800, last ? still(() => finish(svg)) : undefined, true);
        }));
      }
    }
  };
  const choose = (button: HTMLButtonElement): void => {
    clearTimeout(first);
    press(ways, button);
    room.dataset.way = button.dataset.wayPick!;
    for (const said of all("[data-said]", room)) said.hidden = said.dataset.said !== room.dataset.way;
    reset();
  };

  choose(ways[0]!);
  for (const button of ways) button.addEventListener("click", () => choose(button));
  go.addEventListener("click", () => {
    clearTimeout(first);
    approve();
  });
  onArrival(one(".open__fig", room)!, () => { first = setTimeout(() => answered === 0 && isHub() && approve(), FIRST_MS); });
}

/* ---------- where a message goes ---------- */

const STEP_MS = 620;
/** The stop at the end of each run, and the one at its start. */
const ENDS: Readonly<Record<string, readonly [to: string, from: string]>> = { up: ["master", "web"], you: ["you", "master"], record: ["record", "master"], api: ["api", "master"] };

function initMessages(): void {
  const board = one("[data-switchboard]")!;
  const svg = one<SVGSVGElement>("[data-messages]", board)!;
  const buttons = all<HTMLButtonElement>("[data-message]", board);
  let turn = 0;

  const light = (name?: string): void => {
    for (const stop of all<SVGElement>("[data-stop]", svg)) stop.classList.toggle("is-on", stop.dataset.stop === name);
  };
  const run = (steps: readonly string[], mine: number): void => {
    const [step, ...rest] = steps;
    if (!step || mine !== turn) return;
    const back = step.startsWith("-");
    const name = back ? step.slice(1) : step;
    send(svg, name, STEP_MS, () => {
      if (mine !== turn) return;
      light(ENDS[name]![back ? 1 : 0]);
      setTimeout(() => run(rest, mine), 260);
    }, back);
  };
  const play = (button: HTMLButtonElement): void => {
    press(buttons, button);
    light("web");
    run(ROUTES[button.dataset.message as Message], ++turn);
  };
  for (const button of buttons) button.addEventListener("click", () => play(button));
  onArrival(svg, () => { if (turn === 0) play(buttons[0]!); });
}

export function initHome(): void {
  initOpening();
  initMessages();
  initLevel();
  initMeasure();
}
