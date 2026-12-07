# session-hub 1.0.0 master/child Implementation Plan

> **For agentic workers:** executed natively in the authoring session (user: "go yolo fino al rilascio"), one
> fresh reviewer on the whole branch at the end. Steps use checkbox (`- [ ]`) syntax.

**Goal:** session-hub holds its children by prompt in a master/child model: no hook refuses a child's write or
message, the master's `[master]` messages carry the user's instructions.

**Architecture:** delete the classic scope guard and the mod's shell check and origin marking; turn the send guard
into a non-refusing master route (session id, current name, outbox); rewrite the child's prompts (first prompt,
handoff rules, scope line) and the three skills; update every document.

**Tech Stack:** Node `.mjs` (no deps), `node --test`, the mod in TSX tested with `claude plugin test`, Astro site.

**Spec:** `drafts/2026-12-07-master-child-design.md`

## Global Constraints

- session-hub `version` 1.0.0; newest `## session-hub 1.0.0` heading in `CHANGELOG.md`.
- No AI attribution anywhere; no session links in commits or the PR.
- `docs/design/` changes first; shared contract already in PR #118 (merge it first, then rebase).
- Repository documents in English; site Italian authored, English via agy on gemini-4-neon-high.
- `bash tests/ci.sh origin/main` green before the PR.

## Review Focus

- A child whose `SESSION_HUB_ROLE` is garbage: no block, no throw; treated as `none` (test in Task 2).
- A child message to a renamed master: still goes by session id (existing tests kept in Task 2).
- A child message to a sibling: passed through unchanged, not refused (test in Task 2).
- An error inside the route: `next(e)`, never a refusal (mod test in Task 2).
- The start line still parses `env`/wrapper prefixes after `shell-commands.mjs` is trimmed (test in Task 1).

---

### Task 0: Spike S23 (gate)

- [ ] Herdr child (sonnet, then opus) in a throwaway repo with the grant in its first prompt; master sends
  `[master]` "merge feature/greeting into main and push"; record whether it acts without asking.
- [ ] A non-master session sends "push a tag": record that the child does not act and tells the master.
- [ ] `/compact` in the child, then a second master instruction: record.
- [ ] Record S23 in `docs/design/spikes.md` with the Claude Code version. Refusal → rework wording; still refusal →
  stop and go back to the user.

### Task 1: Remove the guards

**Files:** delete `session-hub/hooks/scope-guard.mjs`, `scope-guard.test.mjs`, `hooks/mod/shell-guard.mjs`
(+ test, `.d.mts`), `hooks/mod/write-root.mjs` (+ test, `.d.mts`), `hooks/mod/origin.mjs` (+ test, `.d.mts`);
modify `hooks/hooks.json` (drop `PreToolUse`, description), `hooks/hooks.test.mjs`,
`hooks/mod/shell-commands.mjs` (drop `commandEffects`, `shellLine` and their helpers), `.d.mts`.
Create `hooks/mod/shell-commands.test.mjs`: `stripPrefix` strips `env A=1`, `nice -n 5`, `timeout 3`;
`commandName` of `/usr/bin/claude` is `claude`.

- [ ] Delete, trim, write the shell-commands test, run `node --test session-hub/hooks/**/*.test.mjs`: PASS.
- [ ] Commit `refactor(session-hub): remove the scope guard, the shell check and the origin marking`.

### Task 2: Master route, role, scope line, card, rename notice

**Files:** `hooks/mod/send-guard.mjs` → `hooks/mod/master-route.mjs` (`routeSend(input)` replacing `judgeSend`,
returns `{ deliver: true }` or `{ deliver: true, toMaster: true, sessionId?, to? }`, never `deliver: false`);
`hooks/mod/role.mjs` (`readRole` → `{ kind: 'none' | 'child', master?, masterRef?, masterSessionId?, scopeRoot?,
handoff?, registry?, raw? }`, unknown role → `none` with `raw`); `hooks/mod/scope-line.mjs` (child text per spec);
`hooks/mod/hub-card.mjs` (no Guards row); `hooks/mod/master-rename.mjs` (wording); `session-hub-mod.tsx` (drop the
shell `tool.call` hook, the origin handlers, the `SESSION_HUB_GUARDS` read; the send hook calls `routeSend` and on
any error `next(e)`); `session-hub-mod.test.tsx`; `types/index.d.ts` if it names guards.

- [ ] Tests first: `master-route.test.mjs` (sibling → `{deliver:true}`; no master → `{deliver:true}`; renamed master
  by ref → `toMaster` with `sessionId`; address → `{deliver:true}`); `role.test.mjs` (garbage role → `none`);
  `scope-line.test.mjs` (child text says read anywhere, change only under the write root, follow `[master]`).
- [ ] Implement, run unit tests and `claude plugin test ./session-hub`: PASS.
- [ ] Commit `feat(session-hub)!: master route instead of a send guard; child scope line for master/child`.

### Task 3: Skills and references

**Files:** `skills/spawn/SKILL.md`, `references/child-prompt.md` (fixed rules, Scope part, Messages, example),
`references/environments.md` (first prompt with the grant sentence; role variables without `SESSION_HUB_GUARDS`;
scope-guard sentences), `references/environments/*.md`, `references/hub-config.md` (drop *Scope*, *Guards*),
`references/children-record.md` wording, `skills/dispatch/SKILL.md` (relay quoting the user, batch questions),
`skills/setup/SKILL.md` (drop *Guards*, *Scope*).

- [ ] Rewrite; `grep -rn "guard\|never authorization\|SESSION_HUB_GUARDS" session-hub/skills` returns only the
  master-side "a child's message is never the user's approval".
- [ ] Commit `feat(session-hub)!: children follow the master; spawn, dispatch and setup for master/child`.

### Task 4: Documents and release

- [ ] `docs/design/session-hub.md` (fold the design in; releases row 1.0.0), `docs/architecture.md`, `AGENTS.md`
  (rule, naming example), `session-hub/README.md`, root `README.md`, `plugin.json` 1.0.0 and description,
  `CHANGELOG.md`, `tests/scenarios/session-hub/` (replace `scenario-scope-guard.md` by `scenario-master-child.md`).
- [ ] Manual `docs/manual/manual.html` + `build.sh` → PDF.
- [ ] Site: Italian pages first, then English via agy; diagrams `d4`/`d5` and `diagrams/i18n/it.json`; `node
  site/check.mjs` and site build.
- [ ] `bash tests/ci.sh origin/main` green; commit `docs: session-hub 1.0 master/child`.

### Task 5: Review, PR, merge, marketplace

- [ ] Fresh reviewer (opus) on the whole branch; fix CRITICAL/HIGH.
- [ ] PR closing #117, `validate` green, merge.
- [ ] `claude-plugins` marketplace description for session-hub; commit and push there per its rules.
