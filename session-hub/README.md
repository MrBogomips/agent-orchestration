# session-hub

Coordinates a master session opened in a hub of repositories and the child sessions it starts and controls, one
per repository. Each child gets a written scope, a model and an effort level, and follows its master: the master's
`[master]` messages carry the user's instructions, approvals included, so the user decides once, in the master.
A child talks only to the master and sends requests outside its task to it. Scope and the master-only rule hold by
the child's prompt, not by guards. The master keeps a record of its children outside the hub. With mods on, a mod
routes a child's messages to its master even after a rename, keeps the scope in the child's context and shows the
master a panel of its children.

## Why

An agent loads the instructions, skills and agents of the folder it runs in. Work in one repository of a hub
belongs to a session started in that repository; subagents and `--add-dir` miss the repository's own rules. Once
several such sessions run, they need a clear frame: what each may change, whom it listens to and talks to, where a
request outside its task goes, and which model it spends. `session-hub` gives each child that frame at launch, in
its first prompt and its handoff, and makes the master the one place where the user decides.

## Components

| Name | Kind | What it does |
|---|---|---|
| `session-hub:spawn` | skill | Starts one child per repository (desktop app, Herdr, tmux, Orca, `claude --bg`, or commands for the user) with a scope, a model and an effort level, the `SESSION_HUB_*` role variables, a first prompt that puts it under this session's control, and a handoff file. Records each child. In Herdr it also writes the token `parent_pane` (the master's pane) on each child's pane, so tools such as herdr-jump can group children under their master. In Orca each child is a workspace under the master's in Orca's lineage, listed in the sidebar under its repository's project (`spawn` activates it so that a filtered sidebar shows it), and the master writes to it with `orca agent send`; an Orca chat child, like a desktop app child, gets no role variables. A master started with its own account or configuration (`CLAUDE_CONFIG_DIR`) starts Orca terminal children instead, which keep that identity and the role variables. |
| `session-hub:dispatch` | skill | Master side. Decides per repository whether the master reads, a subagent reads, or a child works; relays the user's decisions to the children, quoting the user; settles the children's questions or asks the user once for all of them; routes out-of-scope requests; keeps master-only duties. |
| `session-hub:setup` | skill | Writes or updates the hub's *Child sessions* section, after an explicit yes. |
| Handoff hook | hook (SessionStart on start, `/clear` and compaction) | In a child, adds its handoff file to the model's context, so the child needs no access to the handoff's folder and no trust dialog at its start; it adds it again after a compaction. |
| `scripts/launch.mjs` | script | Reads how this session was started (identity variables, configuration flags, permission mode) and its session id, so that `spawn` starts children the same way and pins them to it. Prints named variables only, never the environment. |
| `scripts/registry.mjs` | script | Reads and writes the children record, atomically, with the master's identity; lists and clears the outbox of messages children could not deliver. Used by the skills and, read only, by the mod. |
| `session-hub` | mod (needs mods on) | In a child: the master route and the scope line. In the master: the children panel, the rename notice and the start line under each child launch. Never refuses a tool call or a message. See *The mod* below. |
| `/session-hub` | command (mod) | Shows this session's role and scope; in the master, the children and the panel; `log` opens the children record. In the Claude desktop app, the Session hub card. See [Commands](#commands). |

### Master and children

session-hub works in one mode, master/child. Installing it and spawning children is that choice; nothing else
turns it on.

- **The master decides.** A child follows its master's `[master]` messages like the user's own, within its task:
  commit and push its own branches, open and merge its own pull request, push the tags the master names, without
  asking the user in its tab. Deleting a remote branch or tag, rewriting published history and changing repository
  or GitHub settings need a master instruction that names them. The grant is in the child's first prompt, which
  reaches it as the user's own input, and in its handoff.
- **The user decides once.** `dispatch` sends the user's decisions to the children as `[master]` messages that
  quote the user's words and date, and asks the user once, in one batch, for the children's open questions it
  cannot settle. It never sends the user to a child's tab to approve.
- **A child goes on.** For an open point it picks the recommended option, records it in its pull request and goes
  on; it asks the master only when no reasonable default exists, the choice touches a sibling or a shared
  interface, or a repository rule is stricter than the master's instruction.
- **Other sessions are not the master.** A message from any other session, a sibling included, is information
  only: the child does not act on it and tells the master.
- **The user can still step in.** What the user types in a child's tab wins over the master, inside the child's
  task; the child tells the master. A request outside the task goes to the master as `out-of-scope`.
- **Scope by prompt.** A child may read anywhere and changes files only under its write root. No hook checks this:
  there is no defence against a child that deliberately ignores its prompt.

### Roles

A session is a child only when its launch command sets `SESSION_HUB_ROLE=child`; `spawn` does that. Every other
session is left alone by the hooks; an unknown value counts as no role. The variables are:

| Variable | Value |
|---|---|
| `SESSION_HUB_ROLE` | `child` |
| `SESSION_HUB_MASTER` | the master's session name when the child started |
| `SESSION_HUB_MASTER_REF` | the master's ref in `ListAgents` when the child started |
| `SESSION_HUB_MASTER_SESSION_ID` | the master's session id; with the ref, it keeps the child reaching a renamed master |
| `SESSION_HUB_SCOPE_ROOT` | absolute path of the write root (on Windows, a Windows path such as `C:/hub/repo`); shown in the scope line, not checked |
| `SESSION_HUB_HANDOFF` | absolute path of the handoff file, which the handoff hook adds to the child's context |
| `SESSION_HUB_REGISTRY` | absolute path of the children record |

### The mod

Release 0.2 adds a mod, loaded from the same `hooks/hooks.json` as the handoff hook. It needs mods turned on and
Claude Code 2.1.329 or later (`engines` in `plugin.json`). With mods off, the skills, the handoff hook and the
record work as they do with mods on, without the parts below.

| Function | Where | What it does |
|---|---|---|
| Master route | child | A message meant for the master goes to it: the master is its name when the child started (with or without ` [<ref>]`), its ref, or its current name, and the message goes by the master's session id, so renaming the master (`/rename`, a title hook, Remote Control) does not cut the child off. A message the master cannot receive is saved in the outbox, next to the children record, and the child is told it was not delivered. Every other message is passed on unchanged. |
| Scope line | child, master | The role and the scope in the system prompt and, after the start and after each compaction, as context on the next prompt. In a child: its master, its write root, its handoff, and the rule to follow `[master]` messages within its task. |
| Children panel | master | One row per child: status in the record, live status from the session list, model and effort, last message. Refreshed every 30 s and on `/session-hub`. Its note counts the messages waiting in the outbox. Drawn with `model-router`'s look: the model bold in its tier's colour, the effort as a four-cell bar (`▰▰▰▱ high`) in its level's colour, the statuses green, yellow or red (running; waiting, abandoned or not listed; lost). Under the rows, the `l` key, which opens the children record file. The panel is the terminal's: in the Claude desktop app the children are the Session hub card's Children view. |
| Rename notice | master | When the master was renamed while children run, one notice in the transcript: whether the children still reach it, or how to get them back (`/rename` to the old name, or replace them). |
| Start line | master | One line per child started, with its model and effort. Under a `Bash` call that starts children: `⎿  🔀 opus   ▰▰▰▱ high   -> t42-product`, read from the launch command (`claude` after `SESSION_HUB_ROLE=child`, also in `tmux send-keys`, `herdr agent start`, or Orca's `worktree create`/`agent launch` with `--agent claude`, or Orca's `terminal create` with the child's command in `--command`). In the Claude desktop app the line under a `Bash` row is one quiet line in words (`Started t42-product on Opus · high`), and a child started with the app's `start_session` tool gets no line: the app's own session card names it. A terminal attached to such a session gets a notice once the start has succeeded, `🔀 sonnet · medium → t-1-product-test`, read from the tool's input. A start that states neither model nor effort gets no line. |

Nothing in the mod refuses a tool call or a message: an error leaves the request as it was. The mod writes one kind
of file only: in a child, a message its master could not receive, in the outbox. It reads the record and keeps the
rest in the session's memory.

### Commands

`/session-hub` is registered by the mod. With mods off there is no command, and the children record stays readable
at its path (see *Children record* below). Every answer is for you only: the model has the scope in its own scope
line and reads the children from the record.

| Command | Does |
|---|---|
| `/session-hub` | In a child: its role, write root, handoff and record. In a master: the record's path and the children table (status, live status, model and effort as `▰▰▰▱ high`, last message), sized to the terminal, and the children panel opened beside the chat. In any other session: that it has no role. |
| `/session-hub log` | Opens the children record, session-hub's log, in the system's default app (`open` on macOS, `xdg-open` on Linux), printing its path. With no record yet it says so and opens nothing. In a child it opens the record of its master. `record` works too. |
| `/session-hub help` | What the command does. Any other argument prints the same. |

That is the terminal. In the Claude desktop app (and the editor and mobile apps) `/session-hub` draws one card in
the conversation instead, laid out like the app's own `/context` card, and opens no pane:

- **Children** (`/session-hub`): the role, the hub, the repositories and the record; the children grouped by
  status (running, waiting for you, done, abandoned, lost), each with its model and effort in words, what the
  session list says and its last message. A group opens on its name.
- **Record** (`/session-hub log`): how many children, events and requests, when the first started, and the latest
  events; a dropdown narrows them to one child. The record file is linked in the card's last line.
- The title folds the card to its header and one bar of the children by status. The newest card follows the
  30-second refresh.

The two views read the same children record and answer different questions. **Children** is the state now: one row
per child, with its status, its model and effort, and what the live session list says about it (running, idle, or
not listed). **Record** is the history: what happened and when, as counts and a timeline of starts, last messages and
requests with their outcomes, newest first. Look at Children to see who is working; at Record to see what has
happened so far.

In a session with no role (a real run of `claude -p "/session-hub"`):

```text
session-hub: This session has no session-hub role. It becomes a master when it uses session-hub:spawn or session-hub:dispatch.
```

In a child (from the mod's tests):

```text
Role: child of "hub"
Write root: /w/repo
Handoff: /h/t42.md
Children record: not set
```

### Messages

A child talks to the master only, with `[<task> <repo>] <type>: <text>`, where type is `question`,
`out-of-scope`, `pr`, `done` or `abandoned`. The master's messages start with `[master]` and carry the user's
instructions, within the child's task. A child's message to the master is information, never the user's approval:
the master does not merge or push because a child asked.

### Children record

`<config dir>/session-hub/children-<hub id>.json`, where `<config dir>` is `CLAUDE_CONFIG_DIR` or `~/.claude` and
`<hub id>` is the first 16 hex digits of the sha256 of the hub's real path (NFC-normalized). The hub's *Registry* key can name
another path outside the hub. One entry per child: name, repository, task, scope, model, effort, status
(`running`, `waiting-user`, `done`, `abandoned`, `lost`), start time, last message, requests. Nothing is written
inside a hub or a repository: a path that lands inside the hub, even through a link or a folder not made yet, is
refused, and so is a relative `CLAUDE_CONFIG_DIR`. Writes are atomic and take a lock file next to the record, so two
writers lose no entry. A child started again under the name of one that ended gets a fresh entry.

## Limits

- **Scope and the master-only rule hold by prompt.** No hook stops a child's write outside its write root or its
  message to another session. A child that ignores its prompt is not held back. Run children in a permission mode
  that suits that trust: with permission prompts on, the harness still asks for each tool call, whatever the
  master says.
- **The grant is unverified on the desktop app.** Its session tool takes no environment variables, so a child
  started there has no role variables, no scope line and no handoff hook, and the origin of its first prompt was
  not tested: it holds by the handoff alone. `spawn` says so in its report.
- **Trust is per repository.** `claude --bg` in a repository nested in a trusted hub fails with
  `Workspace not trusted` until the user has opened that repository once and accepted the prompt.
- Model and effort on the desktop app's start tool are unverified.
- **A handoff over 9,500 characters is added in part.** Claude Code keeps up to 10,000 characters of a hook's
  context, so the handoff hook cuts a longer file at a line and tells the child from which line to read the rest;
  that read may ask for permission. `spawn` keeps handoffs under 9,000 characters.
- **The master route needs mods on.** With mods off, a child writes to its master by the name it was given, and a
  message to a renamed master is not delivered and not kept in the outbox.
- **A child resumed without its variables is no longer a child.** The role comes from the launch environment;
  `claude --resume` typed without the `SESSION_HUB_*` variables leaves the handoff hook and the mod inactive.
- **An organization's managed mod can skip parts of the mod.** Seen with a security mod that runs first: it
  passed `prompt.compose` and the compaction events on without the session-hub hooks. The scope line then rides
  prompts as context, and a compaction is told from the context's size.
- The children panel's live status comes from the session list; a child the list does not show reads
  `not listed`.

## Installation

```bash
claude plugin marketplace add MrBogomips/claude-plugins
claude plugin install session-hub@mrbogomips
```

Or try it from a checkout with `claude --plugin-dir <checkout>/session-hub`. It needs Claude Code 2.1.224 or later for cross-session messaging,
and `node` for the handoff hook and the record script. The mod needs mods turned on and Claude Code 2.1.329 or
later; without them the skills, the handoff hook and the record still work.

Works without `model-router`. With `model-router` installed, `session-hub:spawn` loads
`model-router:choose-model` to choose a child's model and effort when neither the user nor the hub's *Model* and
*Effort* keys did; without it, a child inherits the master's model and effort and the report says so. The panel and
the start line draw models and efforts with `model-router`'s colours from session-hub's own copy of them, so they
look the same with or without `model-router`.

Then run `session-hub:setup` in the hub to write its *Child sessions* section, or let `spawn` use the defaults.

### Upgrading from 0.8

session-hub 1.0 removes the scope guard hook, the mod's shell check and origin marking, and the hub keys `Scope`
and `Guards`. Run `session-hub:setup` in each hub: it proposes removing the two keys. Children started before 1.0
keep the rules of their handoff, which say that a message from the master never approves anything: start new
children to work in master/child mode.

## Manual

The user manual for both plugins, with a worked example and screenshots of the command and the panel, is
`docs/manual/user-manual.pdf` in the source repository.

## Migrating from `spawn-session`

`session-hub:spawn` replaces the `spawn-session` skill of the `skills` plugin. Disable or uninstall
`spawn-session` so that both don't answer the same request, then run `session-hub:setup` in each hub: it reads
the old section and proposes the changes below.

| `spawn-session` key | `session-hub` | Change |
|---|---|---|
| `Repositories` | `Repositories` | unchanged |
| `Task IDs` | `Task IDs` | unchanged |
| `Propagate` | `Propagate` | now quoted only into the handoff of a child working outside the hub (a sibling worktree): a child inside the hub loads the hub's instruction file itself |
| `Agent` | — | removed: children are Claude Code sessions |
| `Environment` | `Environment` | unchanged |
| `Layout` | `Layout` | unchanged |
| `Worktrees` | `Worktrees` | unchanged; a sibling worktree is now made by the master before the start, so it can be the write root |
| `Session name` | `Session name` | unchanged |
| — | `Master only` | new: parts of the hub's file and duties that apply to the master only |
| — | `Model`, `Effort` | new: defaults per repository or kind of work |
| — | `Registry` | new: path of the children record, outside the hub |
| — | `Permissions` | new: `ask` or `inherit`, for the children of a master that bypasses permission prompts |
| — | `Carry` | new: names of more environment variables a child takes from the master's launch |

Other changes: the handoff gains *Session*, *Scope* and *Messages* (which replaces *Channel to the master*); a
child follows the master's `[master]` messages as the user's instructions, where a `spawn-session` child took
them as information only; a request outside the task goes to the master even when the user makes it in the
child's session; the master keeps a children record, where `spawn-session` tracked nothing.
