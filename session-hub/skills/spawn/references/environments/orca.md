# Orca

The master runs inside Orca: in an Orca chat (`ORCA_AGENT_SESSION_ID` is set) or in an Orca terminal
(`ORCA_TERMINAL_HANDLE` is set) with neither Herdr nor tmux in it. Each child becomes an Orca workspace that is a
child of the master's workspace (Orca keeps the lineage in `parentWorktreeId`): with a Claude Code chat in it, or,
when the master runs with its own account or configuration, a Claude Code in an Orca terminal that keeps them. The
sidebar lists a child under its own repository's project; a child in another project than the master's is not
nested under the master's card, and the sidebar may hide its project until one of its workspaces is activated
(*Show* below).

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

## Chat child or terminal child

Run *Launch command* step 1 in [environments.md](../environments.md) before each batch of starts. Then, without
asking:

- **`ownIdentity` is empty:** a **chat child**, Orca's own agent launch (below). The master runs in the
  configuration Orca gives every agent, so the child does too. `launch.mjs` leaves out of `ownIdentity` the
  `XDG_*` folders, which shells and hosts set for other tools, and a `CLAUDE_CONFIG_DIR` equal to
  `ORCA_CLAUDE_CONFIG_DIR`, the folder Orca gives its agents.
- **`ownIdentity` names a variable** (`CLAUDE_CONFIG_DIR` of another folder, `SHALLOW_PROFILE`, `HOME` other than
  the account's, a *Carry* variable): an **identity terminal child** (*Identity terminal child* below). Orca's agent
  launch takes no environment (spike S24): a chat child would run in Orca's default configuration, under another
  account, and could not message the master.

`launch.mjs` drops Orca's per-agent view plugin (`--plugin-dir …/orca/claude-agent-view/…`) by itself: Orca adds it
only to the agents it starts, and it is not the master's.

## What a chat child gets, and what it does not

Orca starts the agent itself, with the account and the permission setting it uses for every new agent, and takes no
environment variables or extra `claude` flags (spike S24 in the design). So:

- **Launch command.** Use `model` and `effort` (step 9 of the skill) and `master` from step 1; its `unsure` lines
  about flags don't apply, since nothing is carried. Skip steps 2 to 6.

- **No role variables.** As in the desktop app, the child has no `SESSION_HUB_*` variables: no scope line, no
  handoff hook, no routing by its master's session id. Its role comes from its first prompt and its handoff, which
  therefore go in the first prompt in full (*Start* below). Say so in the report, in one line.
- **Account and permission mode** are Orca's for new agents. In the spike they matched the master's, which Orca
  had started too. Skip the permission question of step 10. Say in the report that the children run in Orca's permission setting for new
  agents.
- **Model and effort** go on the start: `--model <id>` and `--effort <level>`. Orca refuses `--effort` without
  `--model`: when step 9 chose only an effort, pass the master's own model as `--model`.
- **No layout.** The children are workspaces in Orca's sidebar, under their repositories' projects (*Show*
  below). Skip the layout question.

## Before the start

1. **The repository is an Orca project.** `"$ORCA" repo show --repo path:<repo> --json`. When Orca does
   not know it, don't add it: tell the user that the repository needs adding to Orca (`orca repo add --path
   <repo>`, or the app's *Add project*), and offer another environment for that child meanwhile. Keep its
   `displayName` and `id` for *Show*. When it has `hiddenAt`, the user hid the project from the sidebar: say so in
   the report, with `orca repo unhide --repo id:<id>` or the app's menu to show it again; never unhide it yourself.
2. **The master's workspace.** `"$ORCA" worktree show --worktree active --json` names the workspace the
   children hang under (a worktree, or the hub's folder workspace). Keep its `id` and `repoId` for *Show*. If it
   fails, Orca does not know the folder this session runs in: start the children with `--no-parent` and say in the
   report that they have no lineage.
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

**2. The agent**, for a chat child (for an identity terminal child, see below). Write the handoff now (step 11 of the skill). Build the first prompt (*First prompt* in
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
  Such a child is an *Orca fallback terminal* (below), not an identity terminal child.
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

**Orca fallback terminal.** A child that `agent launch` started in a terminal (`--surface terminal`, or Orca's own
fall-back) has no chat to rename and refuses `agent send`; Orca started it, so it has no role variables and no
session id of its master either. Record the name it lists under in `ListAgents`, and talk to it with
`SendMessage` and `notify_when_idle`, as in Herdr. Its handle is the launch result's `outcome.handle`. If the
master is renamed, it cannot be told the new name: say so to the user, who can rename the master back or have the
child replaced.

**Read-only child**, or `Worktrees: never`: skip the first call and launch the agent in the repository's
checkout, `--worktree path:<repo>`. It has no lineage to the master, since `agent launch` takes no parent.

**Show.** Orca's sidebar may filter projects: it then lists only the projects in its filter, and a new workspace
in another project stays out of sight, whatever its lineage. Activating a workspace adds its project to the
filter and moves Orca's view to it (spike S26). Once every child of the batch has started, and been renamed when it
is a chat, activate each child whose repository is not the master's (the repository's `id` from *Before the
start* step 1 differs from the master's `repoId` from step 2), each in its own Bash call:

```bash
"$ORCA" worktree activate --worktree "id:<worktree id>" --json
```

- `<worktree id>` is the child's `result.worktree.id`; for a read-only child, the `id` of `"$ORCA" worktree show
  --worktree path:<repo> --json`.
- `result.activated` is `true` when it worked. Otherwise go on, and say in the report which project and workspace
  to open by hand.
- Then, when at least one child was activated, activate the master's workspace, `--worktree "id:<master's id>"`,
  so that Orca's view ends on this session. Orca refuses a folder workspace (`folder:<id>`, S26): then say in the
  report that Orca's view moved to the last child.
- When the master's workspace is unknown (*Before the start* step 2 failed), activate every child that has a
  workspace and say in the report that Orca's view moved to the last one.
- A child in the master's own repository needs no activation: it is listed in the master's project.
- Activation does not nest a cross-project child under the master's card: the sidebar lists it under its own
  repository's project.
- **In the report**, name each child's project (`displayName` from step 1) and workspace (`<name>`), and say
  which ones *Show* could not make visible.

**Check.** `ListAgents` lists `<name>` once the chat is renamed: then `SendMessage` reaches the master from it. If it
is not listed, the child runs under another account: tell the user, and record it `abandoned` with that reason.

**Record.** In step 13, add the Orca ids to the entry, so that status, messages and cleanup find the child by id,
whatever its name: `"orca": {"sessionId": "<sessionId>", "worktreeId": "<result.worktree.id>"}`, and for an Orca
fallback terminal `"terminalHandle": "<outcome.handle>"` instead of the session id, which it has only once it reports
to Orca.

## Identity terminal child

The workspace is made as in *Start*, step 1. A read-only child, or `Worktrees: never`, has no workspace of its own:
it runs in the repository's checkout, `--worktree path:<repo>`, with no lineage. Then the child is a Claude Code
started in an Orca terminal of that workspace, with the whole
launch command, as in Herdr: identity variables, role variables, carried flags, model, effort and permission mode
(*Launch command* steps 2 to 6 in [environments.md](../environments.md), and step 10 of the skill for the mode).

1. **Write the handoff** (step 11 of the skill) and the first prompt (*First prompt* in
   [environments.md](../environments.md)) to files outside the hub and every repository: the handoff hook reads
   the handoff, so the first prompt stays the one line that points to it. The terminal's shell knows none of this
   session's variables, so the command reads the prompt from its file.
2. **Start it**, the command given literally in single quotes, so that the start line can read it:

   ```bash
   "$ORCA" terminal create --worktree "id:<worktree id>" --title <name> \
     --command 'env <identity> <role variables> claude <flags> -n <name> --model <model> --effort <effort> <permission flags> -- "$(cat "<prompt file>")"' --json
   ```

   A read-only child: `--worktree path:<repo>` instead of the id.

   `<identity>` and `<role variables>` are `KEY="VALUE"` words: every variable of `launch.mjs`'s `env`, then
   `SESSION_HUB_ROLE=child`, `SESSION_HUB_MASTER`, `SESSION_HUB_MASTER_REF`, `SESSION_HUB_MASTER_SESSION_ID`,
   `SESSION_HUB_SCOPE_ROOT`, `SESSION_HUB_HANDOFF`, `SESSION_HUB_REGISTRY`. `<flags>` are `launch.mjs`'s `flags`.
   Orca writes the command to a temporary script and runs it in the terminal's login shell (S25), which parses it
   again: put **every value in double quotes** (`CLAUDE_CONFIG_DIR="…"`, `--settings "…"`, the prompt file in
   `$(cat "…")`), so that a space (a session name, a path under `Application Support`) stays in its value. A value
   holding `'`, `"`, `$`, a backtick or a backslash cannot go in this command: don't start that child, and tell
   the user which value.
3. **Read the result:** `result.terminal.handle` is the child's terminal handle. Then make it visible as *Show*
   says (in *Start*), with the batch.
4. **Trust.** On the first start in a new workspace the folder-trust prompt shows in the child's terminal (S25):
   tell the user which Orca tab (`<name>`) to answer it in, in which project and workspace, and record the child
   `waiting-user` with the reason `trust`; it is `running` once it lists in `ListAgents` or its first message arrives. Never answer it.
5. **Check** the identity: `ListAgents` lists `<name>` when the child runs under the master's configuration
   folder. If it is not listed once the trust prompt is answered, it runs under another identity: tell the user,
   and record it `abandoned` with that reason.
6. **Record:** `"orca": {"worktreeId": "<result.worktree.id>", "terminalHandle": "<handle>"}`; a read-only child
   has no workspace of its own, so only `"terminalHandle"`.

It is reached as a Herdr child: `SendMessage` both ways and `notify_when_idle`, never `agent send` (Orca refuses it
for a terminal agent) nor `terminal send`. It has the role variables: scope line, handoff hook, routing by its
master's session id, and it shows in the mod's children panel. Orca lists it as a `terminal` agent in
`agent list`, without its view plugin.

## Channel

For a chat child. An identity terminal child is reached as *Identity terminal child* says, an Orca fallback terminal
as its paragraph in *Start* says.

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
- **The master renamed:** chat children have no session id to find it by. Send each its new name with
  `agent send` (`[master] My session name is now <name>; send your messages there.`).
- Never type into a child's terminal with `terminal send`.

## Status and cleanup

- **Status:** `"$ORCA" agent list --json` lists each agent with `orcaSessionId`, `state`, its workspace
  and `lastAssistantMessage`; match the record's `orca.sessionId`. `worktree ps --json` adds the workspaces.
  A chat keeps its id across `/clear`; a terminal agent gets a new one and `agent list` shows no handle, so match a
  terminal child by its `worktreeId`, and one with no `worktreeId` (a read-only child) by its name in
  `ListAgents`. A read-only child's checkout is the repository's own: never removed.
- **Removing a child's workspace** deletes its checkout. Only once the child is `done` or `abandoned`, and only
  when all of these hold, checked in the workspace: no uncommitted change (`git status --porcelain` empty), no
  unpushed commit, and its branch merged into the base (`git merge-base --is-ancestor <branch> origin/<base>` after
  a fetch). If one fails, ask the user. Then:
  `"$ORCA" worktree rm --worktree "id:<worktreeId>" --json`. Never `current` or `active`, never
  `--force` without the user's word, and never rely on Orca's automatic cleanup. The branch stays: deleting it
  follows the repository's own rules.
