// The scene of the measure: one more task counted with nineteen others, by the plugin's own arithmetic.
import { metrics } from "../../../../model-router/lib/aggregate.mjs";

export const EVENTS = ["stands", "fix", "edit", "stop"] as const;
export type AfterEvent = (typeof EVENTS)[number];
export type Result = "success" | "rework" | "failure";
export const RESULT: Readonly<Record<AfterEvent, Result>> = { stands: "success", fix: "rework", edit: "rework", stop: "failure" };

/** Sample data: nineteen tasks and what one of them costs, in dollars. */
const OTHERS = { success: 16, rework: 2, failure: 1 } as const;
const COST = 0.1;

export interface Figures {
  readonly fpy: string;
  readonly rework: string;
  readonly cost: string;
}

export function figuresOf(event: AfterEvent, lang: string): Figures {
  const counts = { ...OTHERS, [RESULT[event]]: OTHERS[RESULT[event]] + 1 };
  const { fpy, reworkRate, costPerSuccess } = metrics({ ...counts, n: 20, costMean: COST });
  const percent = new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 0 });
  const dollars = new Intl.NumberFormat(lang, { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", minimumFractionDigits: 3, maximumFractionDigits: 3 });
  return { fpy: percent.format(fpy!), rework: percent.format(reworkRate!), cost: dollars.format(costPerSuccess!) };
}
