// The scene of the levels says one thing in three ways: the sentence, the plugin's line and the drawing's two levels agree.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { routeOf, saidOf, TASK_IDS } from "./router.ts";
import { HOME } from "./text.ts";

const { userConfig } = JSON.parse(readFileSync(new URL("../../../../model-router/.claude-plugin/plugin.json", import.meta.url), "utf8"));
const options = Object.fromEntries(Object.entries(userConfig).map(([name, { default: value }]) => [name, value]));
const CHEAPEST_FIRST = ["haiku", "sonnet", "opus", "fable"];
// Below, on and between the two thresholds, and above both.
const CONFIDENCES = [0, 0.29, 0.3, 0.45, 0.59, 0.6, 0.86, 1];

for (const lang of ["en", "it"]) {
  test(`${lang}: the sentence and the plugin's line agree for every task, session and confidence`, () => {
    const { said } = HOME[lang].level;
    for (const task of TASK_IDS) for (const session of CHEAPEST_FIRST) for (const confidence of CONFIDENCES) {
      const at = `${task} from ${session} at ${confidence}`;
      const outcome = routeOf(task, session, confidence, options);
      const rise = CHEAPEST_FIRST.indexOf(outcome.model) - CHEAPEST_FIRST.indexOf(session);
      const move = rise < 0 ? "down" : rise > 0 ? "up" : "same";
      const sentence = saidOf(said, session, outcome);
      assert.equal(sentence, said[move].replace("{from}", session).replace("{to}", outcome.model).replace("{effort}", outcome.effort), at);
      assert.doesNotMatch(sentence, /[{}]/, at);
      assert.ok(outcome.line.includes(` ${outcome.model} `) && outcome.line.includes(` ${outcome.effort} `), `${at}: ${outcome.line}`);
      assert.equal(/lowered from/.test(outcome.line), move === "down", `${at}: ${outcome.line}`);
      assert.equal(/raised from/.test(outcome.line), move === "up", `${at}: ${outcome.line}`);
    }
  });
}
