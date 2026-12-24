// The scene of model-router runs the plugin's own rules: the modules it loads at every start, and the options it ships with.
import { plainLine, routeReason } from "../../../../model-router/lib/route-line.mjs";
import { decideEffort, decideModel, isRisky } from "../../../../model-router/lib/route.mjs";
import { effortOf, tierRank } from "../../../../model-router/lib/tiers.mjs";

export interface Options {
  readonly minDowngradeConfidence: number;
  readonly minUpgradeConfidence: number;
  readonly minFrontierConfidence: number;
  readonly riskThreshold: number;
}

/** The model of each tier, as the plugin sets them. */
const MODELS = { fast: "haiku", balanced: "sonnet", deep: "opus", frontier: "fable" } as const;
type Tier = keyof typeof MODELS;

/** What the judge would answer for each task of the page. */
export const TASKS = {
  "read-search": { cls: "read-search", tier: "fast", effort: 0, risky: false },
  "edit-mechanical": { cls: "edit-mechanical", tier: "fast", effort: 0, risky: false },
  "read-analyze": { cls: "read-analyze", tier: "balanced", effort: 1, risky: false },
  "edit-specified": { cls: "edit-specified", tier: "balanced", effort: 1, risky: false },
  "review-debug": { cls: "review-debug", tier: "deep", effort: 1, risky: false },
  "design-open": { cls: "design-open", tier: "frontier", effort: 2, risky: false },
  risky: { cls: "edit-mechanical", tier: "fast", effort: 0, risky: true },
} as const satisfies Record<string, { cls: string; tier: Tier; effort: number; risky: boolean }>;
export type Task = keyof typeof TASKS;
export const TASK_IDS = Object.keys(TASKS) as Task[];

/** The effort a session of the page runs at: what a start keeps when the judge is not sure enough to change it. */
const SESSION_EFFORT = "medium";

export interface Outcome {
  readonly model: string;
  readonly effort: string;
  /** The line the plugin draws under the call. */
  readonly line: string;
}

/** What the plugin does with a task, started from a session on `current`, when the judge is `confidence` sure. */
export function routeOf(task: Task, current: string, confidence: number, options: Options): Outcome {
  const { cls, tier, effort, risky: marked } = TASKS[task];
  const judge = { tier, confidence, effort, effortConfidence: confidence, risky: 0 };
  const risky = isRisky(judge, marked, options.riskThreshold);
  const { action, model = current, reason } = decideModel({ judge, cls, current, risky, options, models: MODELS });
  const set = decideEffort({ judge, risky, options });
  const level = effortOf(set ?? SESSION_EFFORT)!;
  const why = routeReason({ route: "judge", action, reason, cls, judgeTier: tier, before: current, after: model, effortSet: Boolean(set) });
  return { model, effort: level, line: plainLine({ model, effort: level, reason: why }) };
}

/** The same outcome in a plain sentence, by where the subagent goes from the session's model. */
export type Said = Readonly<Record<"down" | "up" | "same", string>>;
export function saidOf(said: Said, from: string, { model: to, effort }: Outcome): string {
  const rise = tierRank(to) - tierRank(from);
  return said[rise < 0 ? "down" : rise > 0 ? "up" : "same"].replace("{from}", from).replace("{to}", to).replace("{effort}", effort);
}

/** What the page opens on. */
export const START = { task: "edit-mechanical", session: "opus", confidence: 0.86 } as const satisfies { task: Task; session: string; confidence: number };
