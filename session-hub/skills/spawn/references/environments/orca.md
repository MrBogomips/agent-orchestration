# Orca

The master runs inside Orca: in an Orca chat (`ORCA_AGENT_SESSION_ID` is set) or in an Orca terminal
(`ORCA_TERMINAL_HANDLE` is set) with neither Herdr nor tmux in it. Each child becomes an Orca workspace that is a
child of the master's workspace, with a Claude Code chat in it, so it shows in Orca's sidebar under the master.

**The CLI.** Orca sets `ORCA_CLI_COMMAND` in its chats, and only `ORCA_CLI_BIN_DIR` in its terminals on macOS.
Start every Bash call that runs Orca's CLI with

```bash
ORCA="${ORCA_CLI_COMMAND:-${ORCA_CLI_BIN_DIR:+$ORCA_CLI_BIN_DIR/orca}}"; ORCA="${ORCA:-orca}"
```

and run it as `"$ORCA"`. A bare `orca` is the last resort, inside Orca only: on Linux outside Orca it can be the
GNOME screen reader. If the CLI cannot run, report its error and stop. Before the first start of a session, read the
guide that matches the installed version, `"$ORCA" skills get orca-cli`, for command syntax and flags; the steps
and the channel in this file stand where the guide differs (it would send to terminal agents by Orca mail). Read IDs from the JSON each command returns (`--json`); never derive them. Never use
`orchestration task-create`, `dispatch --inject` or `check --wait` for a child: they are Orca's supervised mode.

## What the child gets, and what it does not

Orca starts the agent itself, with the account and the permission setting it uses for every new agent, and takes no
environment variables or extra `claude` flags (spike S24 in the design). So:

- **Launch command.** Run *Launch command* step 1 for `model` and `effort` (step 9 of the skill) and `master`; its
  `unsure` lines about flags don't apply, since nothing is carried. Skip steps 2 to 6.

- **No role variables.** As in the desktop app, the child has no `SESSION_HUB_*` variables: no scope line, no
  handoff hook, no routing by its master's session id. Its role comes from its first prompt and its handoff, which
  therefore go in the first prompt in full (*Start* below). Say so in the report, in one line.
- **Account and permission mode** are Orca's for new agents. In the spike they matched the master's, which Orca
  had started too. Skip the permission question of step 10. Say in the report that the children run in Orca's permission setting for new
  agents.
- **Model and effort** go on the start: `--model <id>` and `--effort <level>`. Orca refuses `--effort` without
  `--model`: when step 9 chose only an effort, pass the master's own model as `--model`.
- **No layout.** The children are in Orca's sidebar, under the master's workspace. Skip the layout question.

## Before the start

1. **The repository is an Orca project.** `"$ORCA" repo show --repo path:<repo> --json`. When Orca does
   not know it, don't add it: tell the user that the repository needs adding to Orca (`orca repo add --path
   <repo>`, or the app's *Add project*), and offer another environment for that child meanwhile.
2. **The master's workspace.** `"$ORCA" worktree show --worktree active --json` names the workspace the
   children hang under (a worktree, or the hub's folder workspace). If it fails, Orca does not know the folder this
   session runs in: start the children with `--no-parent` and say in the report that they have no lineage.
3. **Working mode.** An editing child gets its own Orca workspace, which is its worktree. A read-only child, or an
   editing child with `Worktrees: never`, works in the repository's checkout: it is started with `agent launch`
   (*Read-only child* below).

## Start

Two calls: the workspace first, so that its path is known when the handoff is written, then the agent in it.

**1. The workspace**, for an editing child:

```bash
"$ORCA" worktree create --repo path:<repo> --name <name> --branch <branch> \
  --base-branch origin/<base> --parent-worktree active --json
```

- `<branch>` follows the repository's own branch naming (`feature/<slug>`, say), else `<name>`; `<base>` is the
  base branch of step 1.
- `result.worktree.id` and `result.worktree.path` are the child's workspace and `<dir>`.
- **Write root.** Orca places the workspace by its own *Worktree location* setting, which the CLI cannot read
  beforehand (by default `~/orca/workspaces/<repo>/<name>`). Apply *Worktrees and the write root* in
  [hub-config.md](../hub-config.md) to the path it returned: under the repository, the write root is the
  repository; elsewhere it is the workspace, and the child is outside the hub, so its handoff quotes the
  *Propagate* rules. The workspace replaces the worktree the repository's own policy would make: the handoff says
  the child is already in its worktree, on its branch, and must not make another. When the repository's policy
  names a location the workspace is not in, say so in the report.

**2. The agent.** Write the handoff now (step 11 of the skill). Build the first prompt (*First prompt* in
[environments.md](../environments.md)) and append the whole handoff to it, after a blank line, in the same Bash
call. The child has no hook to read the handoff, and Orca passes a multi-line prompt as one argument. Keep the
handoff file too: the child reads it again after a compaction, as its handoff says.

```bash
P=$(cat <<'EOF'
<first prompt>
EOF
)
P="$P

$(cat <file>)"
"$ORCA" agent launch --agent claude --worktree "id:<worktree id>" --surface chat --model <model> \
  --effort <effort> --prompt "$P" --json
```

- Leave out `--model` and `--effort` when the child inherits and the master set none.
- `--surface chat`, always: the channel below needs a chat, and S24 tested one. When the user asks for a terminal,
  pass `--surface terminal`; Orca may also fall back to a terminal by itself (`outcome.kind` is `terminal`).
  A terminal child is reached like a Herdr child (*Terminal child* below).
- **Read the result.** `outcome.kind` is `structured` (a chat) or `terminal`, `outcome.sessionId` the chat's Orca
  session id, and `prompt.outcome` is `journaled` or `handed-to-terminal` when the prompt arrived. Anything else:
  tell the user and record the child `waiting-user`.
- **A lost reply.** Run the exact same command again with `--retry-launch <operationId>` from the error. Never as a
  fresh start: that makes a second child.
- **A failure between the two calls** leaves an empty workspace: tell the user, and remove it only as *Status and
  cleanup* says.

**Name.** Orca names the chat from its first prompt. Give it the child's name right after the start, so that it
lists under `<name>` in `ListAgents`:

```bash
"$ORCA" chat rename --session <sessionId> --name <name> --json
```

**Terminal child.** It has no chat to rename and refuses `agent send`: record the name it lists under in
`ListAgents`, and talk to it with `SendMessage` and `notify_when_idle`, as in Herdr. Its handle is the launch
result's `outcome.handle`.

**Read-only child**, or `Worktrees: never`: skip the first call and launch the agent in the repository's
checkout, `--worktree path:<repo>`. It has no lineage to the master, since `agent launch` takes no parent.

**Check.** `ListAgents` lists `<name>` once the chat is renamed: then `SendMessage` reaches the master from it. If it
is not listed, the child runs under another account: tell the user, and record it `abandoned` with that reason.

**Record.** In step 13, add the Orca ids to the entry, so that status, messages and cleanup find the child by id,
whatever its name: `"orca": {"sessionId": "<sessionId>", "worktreeId": "<result.worktree.id>"}`, and for a terminal
child `"terminalHandle": "<outcome.handle>"` instead of the session id, which it has only once it reports to Orca.

## Channel

- **Master to child:** `"$ORCA" agent send <sessionId> "[master] …" --json`. It reaches the child as
  its user's input, finds it by id after any rename, and queues behind a running turn; `--now` interrupts that
  turn, only when the user asks to. A lost reply: rerun the exact command with `--retry-request <requestId>`.
- **Hearing the turn end:** instead of `notify_when_idle`, run `"$ORCA" agent wait <requestId> --timeout 600
  --json` in the background after each send (600 seconds is Orca's limit); `timed_out` means the turn is still
  running: run the same wait again. `done` with `outcome: success` means the child
  answered; read its reply in its message, or with `agent read <sessionId> --json`. Never loop on `agent read`.
- **Child to master:** `SendMessage` to the master's name, as in every environment, so the master's mod keeps
  routing and the outbox. Orca mail (`orchestration send`) is not used: it reaches a chat as its user's input, and
  the master would take a child's report for the user's words.
- **The master renamed:** the children have no session id to find it by. Send each Orca child its new name with
  `agent send` (`[master] My session name is now <name>; send your messages there.`).
- Never type into a child's terminal with `terminal send`.

## Status and cleanup

- **Status:** `"$ORCA" agent list --json` lists each agent with `orcaSessionId`, `state`, its workspace
  and `lastAssistantMessage`; match the record's `orca.sessionId`. `worktree ps --json` adds the workspaces.
  A chat keeps its id across `/clear`; a terminal agent gets a new one and `agent list` shows no handle, so match a
  terminal child by its `worktreeId`.
- **Removing a child's workspace** deletes its checkout. Only once the child is `done` or `abandoned`, and only
  when all of these hold, checked in the workspace: no uncommitted change (`git status --porcelain` empty), no
  unpushed commit, and its branch merged into the base (`git merge-base --is-ancestor <branch> origin/<base>` after
  a fetch). If one fails, ask the user. Then:
  `"$ORCA" worktree rm --worktree "id:<worktreeId>" --json`. Never `current` or `active`, never
  `--force` without the user's word, and never rely on Orca's automatic cleanup. The branch stays: deleting it
  follows the repository's own rules.
