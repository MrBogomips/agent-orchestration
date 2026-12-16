# Architecture

This document describes the two plugins in this repository as built (`session-hub` 1.0.0, `model-router` 0.7.3):
what each one is for, what it is made of, how its parts work together, what it keeps on disk and how it behaves
when something fails. Parts planned for later releases are described in [Planned releases](#planned-releases);
they may change before they ship.

| Plugin | Version | In one line |
|---|---|---|
| `session-hub` | 1.0.0 | A master session in a hub of repositories starts one child session per repository and controls it: each child gets a scope and follows the master's instructions, held by its prompt; the master routes their requests and keeps a record of them. |
| `model-router` | 0.7.3 | One written grid that decides the model and the effort level of every subagent, child session or workflow agent; a mod that routes subagent starts carrying no model and measures locally how well each choice worked. |

## Contents

- [Terms](#terms)
- [The two plugins and their independence](#the-two-plugins-and-their-independence)
- [Components](#components)
- [Roles](#roles)
- [Main flows](#main-flows)
- [The handoff hook](#the-handoff-hook)
- [The session-hub mod](#the-session-hub-mod)
- [The children record](#the-children-record)
- [The model-router grid](#the-model-router-grid)
- [The model-router mod](#the-model-router-mod)
- [Commands](#commands)
- [State on disk](#state-on-disk)
- [Failure policy](#failure-policy)
- [Compatibility](#compatibility)
- [Planned releases](#planned-releases)
- [For contributors](#for-contributors)

## Terms

| Term | Meaning |
|---|---|
| Hub | A folder that holds several git repositories, each with its own instructions, skills and agents. |
| Master | The session opened in the hub. It coordinates, controls its children and never writes in a child repository. |
| Child | A Claude Code session started by the master with a repository (or a worktree of it) as working directory, so it loads that repository's own rules. |
| Write root | The one folder where a child may create and change files, by its prompt. |
| Handoff | What the master writes for each child: role, goal, scope, references, siblings, message rules, the master's authority, first step. A file in every environment except the desktop app, where it is passed inline to the start tool. |
| Master/child mode | session-hub's one mode: a child follows its master's `[master]` messages as the user's instructions, within its task. Held by the child's first prompt and handoff, not by hooks. |
| Children record | A JSON file, kept by the master outside the hub, with one entry per child. |
| Grid | The rules `model-router` uses to choose a model tier and an effort level. |
| Task class | One of six fixed labels for the kind of work a subagent does, such as `read-search` or `review-debug`. |

## The two plugins and their independence

The plugins solve two separate problems and are installed separately.

- `session-hub` coordinates sessions across the repositories of a hub. Work inside a repository needs a session
  started in that repository: subagents, `--add-dir` and similar options run from the master's folder and miss
  the repository's own instructions.
- `model-router` chooses the model and the effort for any agent an agent starts. It works in any project, with or
  without a hub.

Each plugin works without the other. Where they meet, a skill names the other plugin's skill in full
(`<plugin>:<skill>`) and checks at run time whether it is installed:

- With `model-router` installed, `session-hub:spawn` loads `model-router:choose-model` to choose a child's model
  and effort when neither the user nor the hub configuration did.
- Without it, a child inherits the master's model and effort, and `spawn` says so in its report.

`session-hub` holds no copy of the grid. `model-router` knows nothing about hubs.

The hooks, the mods, the commands, the messages, the variables and the state folders carry the plugin's name: the
`session-hub handoff` hook, the `session-hub` and `model-router` mods, the `/session-hub` and `/model-router`
commands, the `session-hub:scope` prompt section, the `[session-hub]` prefix of the handoff hook's, the mod's and
the record script's messages, the `[model-router]` prefix of the router mod's debug log lines, the 🔀 that opens what the
router mod shows the person (the usage view's title, its one-line answers and transcript lines, the line under an `Agent` row,
the report page's title), the `SESSION_HUB_*` variables, and the `session-hub/` and `model-router/` state folders. Two other markers are short
on purpose: `mr` in the router's task-class tag (`[mr:<class>]`), and the message prefixes between sessions,
`[master]` and `[<task> <repo>]`.

## Components

```mermaid
flowchart LR
  subgraph SH["session-hub"]
    dispatch["skill<br/>session-hub:dispatch"]
    spawn["skill<br/>session-hub:spawn"]
    shsetup["skill<br/>session-hub:setup"]
    registry["script<br/>scripts/registry.mjs"]
    handoffhook["hook<br/>handoff (SessionStart)<br/>(hooks.json + handoff.mjs)"]
    shmod["mod<br/>session-hub<br/>(hooks.json + session-hub-mod.tsx)"]
  end
  subgraph MR["model-router"]
    choose["skill<br/>model-router:choose-model"]
    mrsetup["skill<br/>model-router:setup"]
    mrreport["skill<br/>model-router:report"]
    mrmod["mod<br/>model-router<br/>(hooks/model-router.tsx)"]
    compactjs["script<br/>scripts/compact.mjs"]
    reportjs["script<br/>scripts/report.mjs"]
    usagejs["script<br/>scripts/usage.mjs"]
    logjs["script<br/>scripts/log.mjs"]
    card["card<br/>(hooks/router-card.tsx)"]
    grid["data<br/>grid.json"]
    gridtest["test<br/>grid.test.mjs"]
  end
  events[("events.jsonl, quality/<br/>config dir/model-router/")]
  hubfile[("hub instruction file<br/>## Child sessions")]
  projfile[("project instruction file<br/>## Model routing")]
  record[("children record<br/>config dir/session-hub/")]
  hints[("recommendations.json<br/>config dir/model-router/quality/<br/>read only if present")]

  dispatch -->|decides a child is needed| spawn
  dispatch -->|reconcile, read, upsert, status, request| registry
  spawn -->|reconcile, upsert| registry
  spawn -.->|handoff file, SESSION_HUB_HANDOFF| handoffhook
  registry --> record
  shmod -->|reads through registry.mjs read| registry
  spawn -.->|if installed| choose
  spawn -->|reads| hubfile
  dispatch -->|reads| hubfile
  shsetup -->|writes after an explicit yes| hubfile
  spawn -->|writes Layout after an explicit yes| hubfile
  choose -->|reads| projfile
  choose -.->|hint| hints
  mrsetup -->|writes after an explicit yes| projfile
  gridtest -->|checks against| grid
  gridtest -->|checks against| choose
  gridtest -->|checks against| mrsetup
  mrmod -->|judge prompt from| grid
  mrmod -->|appends records| events
  mrmod -->|at session start| compactjs
  mrreport --> reportjs
  reportjs --> compactjs
  usagejs -->|compacts within 3 s| compactjs
  mrmod -->|usage view, card data| usagejs
  mrmod -->|Log view| logjs
  mrmod -->|desktop app| card
  logjs -->|reads, writes nothing| events
  usagejs -->|reads| events
  compactjs -->|outcomes, aggregates| events
```

### session-hub

| Component | Kind | Role |
|---|---|---|
| `session-hub:dispatch` | skill | Master side. Decides, per repository a piece of work touches, whether the master reads it, a subagent reads it, or a child works in it. Handles the children's messages, reads and clears the outbox at the start and after a compaction, relays the user's decisions to them quoting the user, routes out-of-scope requests, keeps duties reserved to the master. |
| `session-hub:spawn` | skill | Starts one child per repository in the detected environment, with a scope, a model, an effort level, the `SESSION_HUB_*` variables, a first prompt that grants the master's authority, and a handoff file. Records each child. |
| `session-hub:setup` | skill | Writes or updates the `## Child sessions` section of the hub's instruction file (`AGENTS.md`, else `CLAUDE.md`), only after the user's explicit yes. |
| Handoff hook | hook | `SessionStart` hook (`startup`, `clear`, `compact`), defined in `hooks/hooks.json` and implemented in `hooks/handoff.mjs`. In a child, adds the handoff file to the model's context, up to 9,500 characters. See [The handoff hook](#the-handoff-hook). |
| `scripts/launch.mjs` | script | Reads how the session was started: identity variables (and `ownIdentity`, those that choose an account or configuration of the user's own), carried flags, model, effort and whether it bypasses permission prompts. Used by `spawn` and `setup`; prints named variables only. |
| `scripts/registry.mjs` | script | The only writer of the children record: reads, merges and writes it atomically under a lock taken over atomically when stale. Records the master's identity, lists and clears the outbox. Refuses options a command does not take, and any path that lands inside the hub. |
| `session-hub` | mod | Loaded from the same `hooks/hooks.json` (`modules`), glue in `hooks/session-hub-mod.tsx`, pure logic in `hooks/mod/*.mjs`. In a child: the master route and the scope line. In the master: the children panel, the rename notice and the start line. Refuses nothing. Needs mods on. |
| `/session-hub` | command (mod) | The session's role and scope; in the master, the children table and panel. `help` lists what it does. See [Commands](#commands). |

The skills, the handoff hook and the record script work with mods turned off; the master route, the scope line,
the panel and the command need the mod, described in [The session-hub mod](#the-session-hub-mod).

The `spawn` skill carries its reference material under `skills/spawn/references/`: the hub configuration keys
(`hub-config.md`), the handoff template (`child-prompt.md`), the children record commands and rules, which
`dispatch` reads too (`children-record.md`), and how to start a child in each environment (`environments.md` and
one file per environment).

### model-router

| Component | Kind | Role |
|---|---|---|
| `model-router:choose-model` | skill | States the grid. Loads whenever an agent is about to start a subagent, a child session or a workflow of agents, and makes it pass a model and an effort explicitly. |
| `model-router:setup` | skill | Writes or updates a `## Model routing` section in the project's instruction file with the project's defaults and exceptions, only after the user's explicit yes. |
| `model-router:report` | skill | Runs `scripts/report.mjs` and gives the user the page's path. Computes nothing itself. |
| `model-router` | mod | `hooks/model-router.tsx`, registered as a module in `hooks/hooks.json`. Routes subagent starts that carry no model, draws under each `Agent` call's row the model and effort the subagent got, and records the quality loop's events. Thin glue over the plain modules in `lib/`. |
| `/model-router` | command | Registered by the mod: the usage view, a tabbed dialog (Overview, Models, Classes, Decisions, Savings) with a text fallback; `on` or `off` for the session; `report`; `log`; `help`. See [Commands](#commands). |
| `lib/*.mjs` | modules | Plain ES modules with no Node or engine import, loaded by both the mod and the scripts: judge prompt and answer (`judge.mjs`), routing table and thresholds (`route.mjs`), tag and similarity (`text.mjs`), model families and effort levels (`tiers.mjs`), outcomes (`outcome.mjs`), which typed prompts are stored (`prompt-gate.mjs`), aggregates (`aggregate.mjs`), project id (`project-id.mjs`), the choose-model line (`route-line.mjs`), the aggregation the report page and the usage view share (`usage-data.mjs`), the windows and weeks it cuts by (`windows.mjs`), the formatters every surface writes a figure through (`format.mjs`), Savings, what routing gained against the session's own model (`savings.mjs`, the prices of each model fitted from the logged costs `prices.mjs`, its shared words `savings-text.mjs`, its card view `card-savings.mjs` and page section `report-savings.mjs`), the usage view's rows (`usage-view.mjs`), its tiles and sparklines (`usage-tiles.mjs`) and keys (`usage-nav.mjs`), terminal text width (`width.mjs`), report page (`report-html.mjs`, its view model `report-cards.mjs` and its style sheet `report-style.mjs`); for the desktop app's card, the card as a plain value (`card-view.mjs`), its drawings as SVG and its markdown text (`card-parts.mjs`), the usage view as cards, rows and charts (`usage-cards.mjs`, `usage-svg.mjs`) and the bounds a returned tree must keep (`tree-bounds.mjs`); for the event log, the dashboard's bounded one-pass collector (`log-data.mjs`), a record as one line (`log-cards.mjs`), the file and command that open the log (`open-log.mjs`), and where the report opens, as a page in the browser from a terminal and as the card's Trend view on a graphical surface (`open-report.mjs`); `usage-fixture.mjs`, a fixed data set for the tests only. Unit-tested with `node:test`. |
| `scripts/compact.mjs`, `scripts/report.mjs`, `scripts/usage.mjs`, `scripts/log.mjs` | scripts | Node, no dependencies. Compaction closes outcomes and updates the aggregates under a lock; the report renders them into one self-contained page and opens it; `usage.mjs` compacts within a 3-second budget and prints the usage view's data as JSON; `log.mjs` makes one read-only pass over the event log, archive included, for a window, a record type and a page, and prints the Log view's data as JSON. |
| `scripts/log-io.mjs`, `scripts/rotate.mjs` | scripts | Helpers of the scripts, not run by themselves: reading and writing the event log and its neighbours without holding a log whole (`log-io.mjs`), and rotating `events.jsonl` into `archive/` without dropping a line another session appends (`rotate.mjs`, called by compaction under its lock). |
| `hooks/router-card.tsx`, `hooks/card-kit.tsx` | card | The Model routing card on the desktop app: its state, the newest card and its reads, with the render hook (`router-card.tsx`); the layout of a card from a plain value, with no logic (`card-kit.tsx`, the same file in both plugins). |
| `hooks/usage-pane.tsx`, `hooks/usage-terminal.tsx` | pane | The usage view in a terminal: the dialog's header, rows and key hints (`usage-terminal.tsx`), and the pane that always shows at least one line, or says that a proportional-type surface has the card instead (`usage-pane.tsx`). |
| `grid.json` | data | The same grid in machine-readable form, with each class's usual choice (`default`); the judge's prompt is generated from it. |
| `grid.test.mjs` | test | Fails when `grid.json` and the two skills drift apart. |
| `tests/model-router.test.tsx` | test | The mod's tests, run by `claude plugin test ./model-router`. |

The skills work with mods turned off; the router, the command and the measurement need the mod, described in
[The model-router mod](#the-model-router-mod).

## Roles

A session is a **master**, a **child**, or **neither**. The child role is fixed at launch by `SESSION_HUB_ROLE`.
A session with no role acts as master once it uses the master's tools (see
[The session-hub mod](#the-session-hub-mod)). No role is inferred from the conversation.

| Role | How a session gets it | What the plugins do in it |
|---|---|---|
| Child | Its launch command sets `SESSION_HUB_ROLE=child`. `spawn` does this. | The first prompt grants the master's authority; the handoff hook adds the handoff, with the scope, the message rules and the grant. With mods on, the mod adds the master route and the scope line. Nothing refuses its tool calls or messages. |
| Master | No variable is needed. A session in the hub that runs `dispatch` or `spawn` acts as master. `SESSION_HUB_ROLE=master` is accepted and treated like no variable. With mods on, the mod treats a session with no role as master once it runs `spawn` or `dispatch`, runs `registry.mjs`, or when the record for its folder already lists children. | The skills read the hub configuration, start children and keep the record. The handoff hook does nothing. With mods on, the mod shows the children panel and adds the scope line. |
| Neither | No `SESSION_HUB_ROLE`, or the value `none` or `master`, in a session the mod has not made a master. | The handoff hook adds nothing. The mod does nothing for it, and may promote it to master as described in the Master row. |

`SESSION_HUB_ROLE` is read without regard to case or surrounding spaces. Any value other than empty, `none`,
`master` or `child` counts as no role; the mod writes one debug log line about it.

### Role variables

`spawn` sets these on the child's launch command. The names are fixed.

| Variable | Value |
|---|---|
| `SESSION_HUB_ROLE` | `child` |
| `SESSION_HUB_MASTER` | the master's session name when the child started |
| `SESSION_HUB_MASTER_REF` | the master's ref in `ListAgents` when the child started |
| `SESSION_HUB_MASTER_SESSION_ID` | the master's session id (`master.sessionId` of `scripts/launch.mjs`); left out when unknown |
| `SESSION_HUB_SCOPE_ROOT` | the write root, absolute (a POSIX or a Windows path); shown in the scope line, checked by nothing |
| `SESSION_HUB_HANDOFF` | the handoff file, absolute |
| `SESSION_HUB_REGISTRY` | the children record, absolute; a child only reads it |

`SESSION_HUB_GUARDS`, set up to 0.8, is no longer set; a session that still has it is unaffected. The hub keys
`Scope` and `Guards` are ignored: `spawn` says so once in its report, and `setup` proposes removing them.

### Launch command

A child starts the way the master was started, so that it uses the same account and configuration folder (two
sessions with different configuration folders cannot message each other) and the same permission mode. Users often
start Claude Code through an alias or a wrapper; what the wrapper did shows from inside the session, and
`scripts/launch.mjs` reads it: it walks up the process list to the session's own `claude` process and prints, as
JSON, what a child's command is built from. This holds for every session a master starts, also outside a hub.

1. **Carried flags** that configure the session, such as `--settings`, `--mcp-config`, `--plugin-dir`,
   `--setting-sources`, `--agent`, `--append-system-prompt`. Flags that belong to the master's own session
   (`--name`, `--resume`, `--continue`, `--worktree`, `--add-dir`, a prompt and others) are left out.
2. **Identity variables**: `CLAUDE_CONFIG_DIR`, `SHALLOW_PROFILE` and the `XDG_*_HOME` folders when set, `HOME`
   when it differs from the account's home, and the variables the hub's *Carry* key names. Nothing else from the
   environment is copied, and a name that looks like a credential is refused.
3. **Child flags**: `-n <name>`, `--model <model>`, `--effort <level>`, the permission flags, then `--` and the
   one-line first prompt: the handoff's title, a sentence on the goal, the grant of the master's authority (see
   [Master/child mode](#masterchild-mode)) and `<handoff>Follow your handoff, which session-hub adds to your
   context; if it is not there, read and follow <handoff file></handoff>`. No
   `--add-dir`: nothing on the command may open a dialog of its own.
4. **Role variables**, placed as each environment allows.

What the script could not read for certain (a value with spaces in the process list, a flag it does not know) it
lists under `unsure`, and `spawn` asks the user before starting.

Children start in the master's permission mode: messages between sessions that differ on bypassing permission
prompts wait for the user's approval. When the master bypasses permission prompts, `spawn` asks at every start
which mode the children get, unless the hub says `Permissions: inherit`: then they get the master's own flags
without a question, and the report says so.

After a start, `spawn` checks that `ListAgents` lists the child: a session under another configuration folder is
not listed. With mods on, a child whose configuration folder is not the one that holds the default children record
says so in its scope line and in `/session-hub`.

### Role per environment

`spawn` takes the first environment that applies, unless the hub's *Environment* key names one.

| Environment | Detected when | How the role variables reach the child | Handoff hook and mod |
|---|---|---|---|
| Claude desktop app | a session-starting tool such as `start_session` is available | they cannot: the tool takes no environment | **inactive**; the child holds by its first prompt and the handoff alone, unverified |
| Herdr | `HERDR_ENV` is `1` and `herdr` is on `PATH` | `--env KEY=VALUE` on `herdr tab create` or `herdr pane split`, then the `parent_pane` token (`herdr pane report-metadata`), then `herdr agent start` | active |
| tmux | `TMUX` is set and `tmux` is on `PATH` | `-e` variables on the new pane, which runs the command given as arguments | active |
| Orca | `ORCA_CLI_COMMAND`, `ORCA_TERMINAL_HANDLE` or `ORCA_AGENT_SESSION_ID` is set | they cannot: `orca worktree create --parent-worktree active` makes the child's workspace under the master's, then `orca agent launch --agent claude` starts it with the first prompt and the whole handoff, and `orca chat rename` names it (spike S24); when the master has an identity of its own (`ownIdentity` of `launch.mjs`), `orca terminal create --command '<env … claude …>'` runs the whole command in a terminal of that workspace instead (spike S25) | **inactive** for a chat child, as in the desktop app, and the master writes to it with `orca agent send`; **active** for a terminal child, reached with `SendMessage` |
| Terminal | `claude --help` lists `--bg` | an `env …` prefix on `claude --bg`, run from the repository | active |
| Manual | none of the above, or a start failed | an `env …` prefix in the command block handed to the user | active only if the user runs the command as given |

The desktop app does not use the master's launch command either: it starts the child with the app's own account
and settings, and the handoff goes inline to the start tool. When the master runs with another identity
(`CLAUDE_CONFIG_DIR` or `HOME` set by its launch), the child may use another account and may not reach the master
by message; `spawn` says so in its report.

## Main flows

### Dispatch: deciding how to handle each repository

At the start of work, `dispatch` reads the hub configuration, reconciles the children record with the live
sessions, resolves which repositories the work touches (it asks when unsure and never guesses), and picks the
first row that fits for each:

| Situation | Action |
|---|---|
| A child for that repository and task is already running | Send it a `[master] …` message; do not start another |
| Any write in the repository | Start a child with `session-hub:spawn` |
| A read that needs the repository's own skills or rules to interpret | Start a read-only child |
| A broad read whose result is a conclusion | A read-only subagent of the master |
| A few known files to read | The master reads them itself |

Reading more than about five files, searching the repository or needing its build tools is no longer "a few known
files". A read that turns into a change becomes a child. `dispatch` states its decision in a short table, then
starts all the children in one `spawn` call so that their handoffs name each other as siblings.

### Spawn: starting the children

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant M as Master session
  participant R as registry.mjs
  participant CM as model-router:choose-model
  participant E as Environment<br/>(Herdr, tmux, terminal, app)
  participant C as Child session

  User->>M: work that touches repositories
  M->>M: dispatch decides a child is needed
  M->>R: reconcile with the live session names
  R-->>M: children no longer live are marked lost
  M->>M: check for a live duplicate, pick environment,<br/>name, worktree and write root, scope
  alt user or hub keys give model and effort
    M->>M: use them
  else model-router installed
    M->>CM: apply the grid to the child's task
    CM-->>M: model, effort, reason
  else
    M->>M: inherit the master's model and effort
  end
  M->>M: write the handoff outside the hub<br/>(a file, or inline for the desktop app)
  M->>E: launch command with carried flags, child flags<br/>and SESSION_HUB_* variables
  E->>C: claude in the repository, first prompt with the grant,<br/>handoff added by the hook
  M->>R: upsert entry, status running, master identity
  M-->>User: report per child: repository, write root,<br/>model and effort, environment, caveats
  C->>M: [task repo] question, out-of-scope, pr, done, abandoned
  M->>C: [master] instructions, quoting the user's decisions
```

Details that shape the flow:

- **One child per repository.** A task that touches two repositories gets two children, each told about the
  other.
- **Duplicates.** Before starting, `spawn` looks for a live child on the same repository and task, in the record
  and in what the environment lists. If there is one, it sends the request there instead.
- **Worktrees and the write root.** A worktree under the repository is made by the child, and the repository
  stays the write root. A worktree in a sibling folder is made by the master before the start
  (`git -C <repo> worktree add …`), and becomes the write root. That is the only thing the master does in a
  repository.
- **Handoff.** In Herdr, tmux, the terminal and the manual case it is a file, written in the harness's
  scratchpad folder or a new `mktemp -d` folder as `<name>-handoff.md`, never inside the hub or a repository. The
  child gets the file's text from the handoff hook, not access to its folder (see
  [The handoff hook](#the-handoff-hook)). In the desktop app it is passed inline to the start tool: there is no
  file.
- **Names.** Built from the hub's *Session name* pattern (default `<task>-<repo>`), lowercased, limited to
  `a-z0-9_-`, starting with a letter, at most 24 characters, with `-2`, `-3`… when taken.
- **First run in a repository.** Folder trust is not inherited by a repository nested in a trusted hub. The
  child may stop at the trust prompt, and `claude --bg` fails with `Workspace not trusted`. These prompts are
  the user's to answer.
- **The record never blocks a start.** If `registry.mjs` reports an error, `spawn` stops recording, tells the
  user, and starts the child anyway.

### The child at work and its messages

A child loads its repository's instruction file and, when it runs inside the hub, the hub's file too. Its
handoff says which parts of the hub's file are for the master only. A child in a sibling worktree outside the hub
loads only the repository's file; the hub's *Propagate* key lists the hub rules to quote into its handoff.

Children talk to the master only, through `SendMessage`. Every message starts with a fixed prefix:

```text
[<task> <repo>] <type>: <text>
```

| Type | Sent when | Master's duty | Record update |
|---|---|---|---|
| `question` | a decision with no reasonable default, a shared interface or a sibling's work, a reserved action, or a repository rule stricter than the master's instruction | settle it; otherwise ask the user once for all the children's questions and relay the answer | `lastMessage` |
| `out-of-scope` | a need or request outside the scope, also one the user makes directly in the child's session | route it | `lastMessage`, plus a request with its outcome |
| `pr` | a pull request was opened; the text holds its URL | record the URL; follow the hub's rules on pull requests | `lastMessage` |
| `done` | the work is finished | follow the hub's closing rules | status `done` |
| `abandoned` | the work was stopped; the text holds the reason | tell the user | status `abandoned` |

The master's messages start with `[master]`. The master hears each child with `SendMessage` and
`notify_when_idle: true`, renewed after each notice because a subscription sends one notice and ends; it works only
for sessions on this machine. The master never polls. When a child waits for a person (an approval, a merge gate),
its status becomes `waiting-user`.

A child's message is information, never the user's approval: the master does not merge, push, delete or change
settings because a child asked. The master's messages go the other way: they carry the user's instructions (see
[Master/child mode](#masterchild-mode)). A message from any other session is information only for a child, which
does not act on it and tells the master. That a child talks to the master only is a rule of its handoff; no hook
stops a child from messaging a sibling.

### Master/child mode

session-hub 1.0 has one mode: the master controls its children and the children follow it (issue #117). The
user's choice of that mode is installing the plugin and spawning children; no key or variable turns it on.

- **The grant.** The first prompt, typed on the launch command, reaches the child as the user's own input
  (`composer`, spike S9). It says that the user runs this work in master/child mode and that the master's
  `[master]` messages carry the user's instructions, including committing and pushing the child's own branches,
  opening and merging its own pull request and pushing the tags the master names, within its task, to be followed
  without asking the user in the child's tab. The handoff's *Rules* say the same, and the handoff hook adds them
  again after a compaction.
- **Reserved actions** need a master instruction that names them: deleting a remote branch or tag, rewriting
  published history, changing repository or GitHub settings.
- **Relaying.** `dispatch` sends the user's decisions as `[master]` instructions that quote the user's words and
  date, marks its own decisions as its own, settles what it can and asks the user once, in one batch, for the rest.
  It never sends the user to a child's tab to approve.
- **Open points.** A child picks the recommended option, records it in its pull request and goes on; it asks the
  master only when no reasonable default exists, a shared interface or a sibling is touched, a reserved action is
  needed, or a repository rule is stricter than the master's instruction.
- **Precedence.** What the user types in the child's tab wins over the master, inside the task; the child tells the
  master. A request outside the task goes to the master as `out-of-scope`.
- **Scope by prompt.** A child may read anywhere and changes files only under its write root. No hook enforces it:
  the scope guard hook, the shell check and the origin marking of 0.1 to 0.8 were removed in 1.0, so a child that
  ignores its prompt is not held back. With permission prompts on, the harness still asks for each tool call.

### Routing an out-of-scope request

```mermaid
flowchart TD
  A["Child sends [task repo] out-of-scope: ..."] --> B{"Is the request wanted?"}
  B -->|needs the user's decision| U["Ask the user"]
  U --> B
  B -->|no| N["Tell the asking child it will not be done"]
  B -->|yes| D{"Master-only duty?"}
  D -->|yes| K["The master does it"]
  D -->|no| O{"A live child owns that<br/>repository and task?"}
  O -->|yes| F["Send it a [master] follow-up"]
  O -->|no| S{"A read the master may do?"}
  S -->|yes| K
  S -->|no| P["Start a child with session-hub:spawn"]
  K --> T["Tell the asking child what will happen<br/>and whether to wait or go on"]
  F --> T
  P --> T
  N --> T
  T --> Rec["registry.mjs request --text ... --outcome ..."]
```

A request that changes a shared interface goes to the interface's owner, and the decision goes back to every
sibling that uses it.

### Choosing a model and an effort

**For a subagent or a workflow agent** (`model-router:choose-model`), the first rule that gives a value wins:

1. An explicit choice by the user.
2. The project's `## Model routing` section, when it names the kind of work or the task class.
3. The grid.

An agent definition that fixes its own model or effort keeps it whatever rule 2 or 3 says (only the user can name
another): the agent reads the frontmatter of a project or user agent and passes only what it leaves open, and passes
neither value to an agent it cannot check (a plugin's, a built-in type other than `general-purpose` and `Explore`).

Before the start, the agent writes one line `🔀 <model> <bar> <effort> -> <reason in under 12 words>` (the bar
four cells, `▰` filled and `▱` empty: `low` one to `xhigh` four), passes `model` and `effort` on the start call, and begins the description with the class tag, `[mr:<class>]`, or
`[mr:<class>!]` for a risky start. Before delegating at all, the skill asks whether the task is small enough to do
inline, and sends a follow-up to a subagent already started on the same topic instead of starting a new one.

**For a child session**, when `session-hub:spawn` chooses the child's model, the first rule that gives a value
wins:

1. What the user said in the conversation.
2. The hub's *Model* and *Effort* keys, per repository or per kind of work (a repository match beats a kind
   match).
3. `model-router:choose-model`, when installed, applied to the child's handoff.
4. The master's own `--model` and `--effort`, or none when the master set none. The report says the child
   inherits.

The result goes on the launch command as `--model` and `--effort`, replacing any value carried from the master's
launch, and into the handoff's *Session* part with its reason. In the desktop app, whether the start tool takes a
model and an effort is unverified; without them the child runs on the app's defaults, and the report says so.

## The handoff hook

A child's handoff lives in the master's scratchpad, a new folder for every master session. The child does not read
it from there: `hooks/handoff.mjs`, a `SessionStart` hook in `hooks/hooks.json` with the matcher
`startup|clear|compact`, reads `SESSION_HUB_HANDOFF` and returns the file's text as `additionalContext`. The child
therefore needs no `--add-dir` on that folder, whose trust dialog stopped every child at every start up to 0.6
(#101), and it has the handoff again after `/clear` and after a compaction. On `resume` the hook adds nothing: the
transcript has it.

- It acts only when `SESSION_HUB_ROLE` is `child` (trimmed, any case).
- Claude Code keeps up to 10,000 characters of a hook's context and turns a longer one into a preview and a file.
  The hook adds at most 9,500 characters, the file's path included; a longer handoff is cut at a line, and the
  context says from which line to read the rest.
- It never blocks. A handoff it cannot read (unset, not absolute, missing, empty) is named in the context, with
  the instruction to tell the user, and shown to the user as a system message; the hook exits 0 in every case.
  The first prompt still names the file, for a child whose hook did not run.
- It is a classic hook, so it works with mods off, and an organization's mod that skips the mods'
  `classic.SessionStart` handlers does not skip it (`docs/design/spikes.md`, S22).

## The session-hub mod

Release 0.2 adds a mod to `session-hub`. It loads from the `modules` entry of the same `hooks/hooks.json` as the
handoff hook, needs mods turned on and declares `engines["claude-code"]` `>=2.1.329`. With mods off, the skills,
the handoff hook and the record work without it. From 1.0 the mod refuses nothing.

```mermaid
flowchart LR
  env["SESSION_HUB_* variables"] --> role["role.mjs<br/>readRole"]
  role --> route["master-route.mjs<br/>session.send"]
  list["ListAgents tool"] --> route
  route --> outbox["outbox.mjs<br/>the outbox"]
  role --> line["scope-line.mjs<br/>prompt.compose, prompt.submit"]
  registry["registry.mjs read"] --> panel["panel.mjs<br/>ui.render Pane, /session-hub"]
  list --> panel
  registry --> rename["master-rename.mjs<br/>rename notice"]
  bash["tool.call Bash"] --> start["start-line.mjs<br/>ui.render ToolUse"]
  look["look.mjs<br/>the shared look"] --> panel
  look --> start
```

| Function | Where | Event | Behaviour |
|---|---|---|---|
| Master route | child | `session.send` | A message the model meant for the master goes to it: the master is the recipient written as its name when the child started (with or without ` [<ref>]`), its ref, or its current name (the live session in `ListAgents` that holds its ref). It goes by the master's session id (`$.session.send({ to: { sessionId } })`), then to the current name; only a child without the id falls back to the name it was given. When the id is not live the master has ended, and the name is not tried. A message neither route delivers is saved in the outbox, next to the record, and the answer says it was not delivered and where it was kept. Every other send is passed on unchanged (`master-route.mjs`, `routeSend`). |
| Scope line | child, master | `prompt.compose`, `prompt.submit` | A `session`-scoped section `session-hub:scope` with the role and the scope (child) or the record (master). In a child: its master, "whatever its current name"; its write root, with "change files only under it; you may read anywhere"; its handoff; and the rules to follow `[master]` messages within its task, to take messages from other sessions as information only, and to send a request outside its task to the master as `out-of-scope`. The same text rides the first prompt after the start, after a compaction and after `/clear` as context. |
| Rename notice | master | `$.clock.every`, `command.run` | When the name in the `ListAgents` header is not the record's `master` name while children run, one transcript notice per new name: whether the children still reach it (the record's session id is this session's), or the way back. |
| Children panel | master | `ui.render` (`Pane`), `command.run` | One row per child of the record with the live status from `ListAgents`, model and effort, last message; refreshed on `/session-hub` and every 30 seconds. `panel.mjs` gives each row as segments: the model bold in its tier's colour, the effort as a four-cell bar and a word in its level's colour, the statuses in the theme's `success`, `warning` or `error`, from the look shared with `model-router` (`look.mjs`, a copy checked by `tests/validate.sh`). Its note gives the number of messages waiting in the outbox. The `/session-hub` table is the same text without colour. |
| Start line | master | `tool.call`, `ui.render` (`ToolUse`) on `Bash` | Under a `Bash` call that starts children, one line per child, `⎿  🔀 opus   ▰▰▰▱ high   -> <child>` (`start-line.mjs`): the model, effort and name read from the launch command (`claude` after `SESSION_HUB_ROLE=child`, also in `tmux send-keys -l`, `herdr agent start`, or Orca's `worktree create`/`agent launch` with `--agent claude`). Kept by the call's `tool_use_id`; the row is always drawn, alone when there is no line or on any error. |

**Role and master.** The role is read from the `SESSION_HUB_*` variables at every use, with the same rules as the
handoff hook. A session with no role becomes a master when it runs `session-hub:spawn` or `session-hub:dispatch`, when it
runs `registry.mjs` with a literal absolute `--file` or `--hub` (a variable, `.` or `$PWD` is not read), or when the
record for its folder already lists children. The mod keeps its values in `$.state` only (`master`, `panel`,
`scopeLine`, and `starts` by tool call), which does not survive a restart, so they are rebuilt after a resume. It
writes one kind of file only: in a child, a message its master could not receive, in the outbox.

**Failures.** Nothing in the mod refuses a tool call or a message. For a child, a recipient that is not the master,
a missing `SESSION_HUB_MASTER`, an unknown role and any error in the route all hand the send on as written; the
route's `.catch` writes one debug line. A send that fails after the engine had it is answered as not sent, never
sent again. The scope line, the panel and the notices only inform; a panel that cannot read the record says so in
the panel.

**Organization mods.** A managed mod that runs first can pass an event on without the user mods' hooks. Seen on
2.1.329 with a security mod for `prompt.compose`, `session.compact` and `classic.SessionStart`. The mod therefore
also sends the scope line as context after the start, a compaction or `/clear`, and takes as a compaction a context
size that is unknown, or smaller than at the previous prompt.

**Limits.** The mod keeps no scope: a child's writes and its messages to other sessions are held by its prompt
only. A child resumed without its variables is no longer a child. In the desktop app, which passes no variables,
the mod is inactive like the handoff hook.

## The children record

### Location

The default path is:

```text
<config dir>/session-hub/children-<hub id>.json
```

- `<config dir>` is `CLAUDE_CONFIG_DIR` when set, else `~/.claude`.
- `<hub id>` is the first 16 hexadecimal digits of the SHA-256 of the hub's real path, in Unicode NFC form. The
  same hub reached through a link or spelled in another case on a case-insensitive file system gets the same id.
- The hub's *Registry* key can name another path, which the skills pass with `--file` on every call, together
  with `--hub`. The script refuses a `--file` inside the hub when `--hub` is given too, as the skills always do.

The folder is created with mode `0700`, and the record and its lock with mode `0600`.

### Format

```json
{
  "version": 1,
  "hub": "/abs/path/hub",
  "master": { "name": "hub", "ref": "8f2c1a", "sessionId": "<session id>", "updatedAt": "2026-11-20T10:00:00.000Z" },
  "children": [
    {
      "name": "t42-product",
      "repo": "/abs/path/hub/product",
      "task": "T-42",
      "scope": { "writeRoot": "/abs/path/hub/product", "external": ["/abs/path/hub/design/docs/api/export.md"] },
      "model": "sonnet",
      "effort": "medium",
      "status": "running",
      "started": "2026-11-20T10:00:00.000Z",
      "lastMessage": { "type": "pr", "at": "2026-11-20T11:30:00Z", "text": "https://example.com/pr/1" },
      "requests": [{ "at": "2026-11-20T11:00:00.000Z", "text": "update the API spec", "outcome": "sent to t42-design" }]
    }
  ]
}
```

- `version` is the format version, `1`. The script refuses to rewrite a file with a higher version and asks for
  a plugin update.
- `hub` is the hub's real path, set when the script is called with `--hub`.
- An entry is identified by `name`. The skills keep the record to names, paths, URLs and one-line request
  summaries, never project content; the script does not enforce this.

### Commands

The master writes the record only through `scripts/registry.mjs`, never by hand. Every command except `path` (which takes `--hub` only) takes `--hub <dir>`
or `--file <path>` (absolute):

| Command | Effect |
|---|---|
| `path --hub <dir>` | prints the default path |
| `read` | prints the record; a missing file reads as an empty record, with a note on stderr |
| `upsert --entry '<json>'` | creates the entry, by default with status `running`, the start time and no requests, which values in `--entry` replace; or merges the fields into the entry of the same name, where `started` and `requests` are kept |
| `status --name <child> --status <status> [--reason <why>]` | sets one entry's status, with the reason kept until the next status |
| `request --name <child> --text <text> [--outcome <text>]` | appends a request with its time |
| `reconcile (--live <name,…> \| --live-none)` | marks as `lost` every `running` or `waiting-user` entry missing from the live list, and prints which changed |
| `master --name <master> --ref <ref> --session-id <id>` | records the master's identity as given to the children (`master`: `name`, `ref`, `sessionId`, `updatedAt`), at every start of children |
| `outbox [--remove <file,…>]` | lists the messages children could not deliver, oldest first, and removes the named ones once handled |

The script exits with status 0 and its result on stdout (a plain path for `path`, JSON for the other commands),
or with status 1 and a message starting with `[session-hub] registry:` on stderr.

### Locking and atomic writes

Every change reads, changes and writes the whole file under an exclusive lock, so two writers lose no entry:

- The lock is `<record>.lock`, created exclusively and holding the writer's process id.
- A writer waits up to 5 seconds, with a back-off of at most 200 ms between tries. A lock older than 30 seconds
  is treated as stale and removed. If the lock cannot be taken, nothing is written and the command fails.
- The new content goes to a temporary file in the same folder, is flushed to disk, and replaces the record with a
  rename; the folder is then flushed too. A failed write leaves the old record and no temporary file.
- A file that is not valid JSON, or not shaped like a record, is reported and never overwritten: the user fixes or
  moves it.
- A `reconcile` with nothing to change does not write.

### Statuses

| Status | Meaning | Set by |
|---|---|---|
| `running` | started, working | `upsert` of a new entry |
| `waiting-user` | waiting for a person: an approval, a merge gate | `dispatch`, when the child says so |
| `done` | finished | `dispatch`, on a `done` message |
| `abandoned` | stopped, with a reason | `dispatch`, on an `abandoned` message, or when the user agrees to replace a failing child |
| `lost` | recorded as live, but no longer in the session list | `reconcile` |

```mermaid
stateDiagram-v2
  state "waiting-user" as waitingUser
  [*] --> running: spawn records the child
  running --> waitingUser: child waits for a person
  running --> done: done message
  running --> abandoned: abandoned message, or replaced
  waitingUser --> done: done message
  waitingUser --> abandoned: abandoned message
  running --> lost: reconcile, not live
  waitingUser --> lost: reconcile, not live
  done --> [*]
  abandoned --> [*]
  lost --> [*]
```

The `status` command accepts any of the five statuses on any entry; the diagram shows the transitions the skills
make. `waiting-user` holds until the child is `done`, `abandoned` or `lost`: no skill sets it back to `running`.

### Reconcile

`spawn` and `dispatch` reconcile the record at the start, with the names of the live sessions read from the
environment. An empty live list would mark every child `lost`, so the script refuses it: `--live-none` is passed
only when the session list was read and shows no live session. If the list cannot be read, the reconcile is
skipped and the user is told. After a compaction, `dispatch` answers questions about the children from the record
and the live list, not from the conversation.

A child the user never starts (manual environment) stays `running` until the next reconcile marks it `lost`.

## The model-router grid

### What the grid says

**Model tiers**, checked in this order; the first that fits wins:

| Tier | Fits when |
|---|---|
| `haiku` | simple, repetitive work that is easy to check, with no judgment calls |
| `sonnet` | what done looks like fits in one sentence |
| `fable` | large and open-ended work where judgment and accuracy really matter; both must hold |
| `opus` | everything else, and any time you hesitate between two tiers |

The tier names are aliases; which model sits behind each is configuration. By price, cheapest first:
`haiku` < `sonnet` < `opus` < `fable`. "One tier up" follows this order.

**Effort**, by four questions in order: a simple task or a quick exchange → `low`; long, hard, critical and
unattended, all three → `xhigh`; an unnoticed mistake would cost money, a client or a wrong decision → `high`;
otherwise `medium`. Never `max`. The `xhigh` question comes before `high`, since a critical task almost always
answers yes to the `high` one too.

**Task classes**: `read-search`, `read-analyze`, `edit-mechanical`, `edit-specified`, `review-debug`,
`design-open`. When none fits, the closest one is used; no class is invented.

**Rules around the grid**: in doubt, go up; risk belongs to the act (changing production, moving money,
altering data that cannot be restored), not the topic, and a risky start gets at least `high` effort and the `!`
marker; a session's model is chosen at start and never changed while it runs; on failure, retry with specific
feedback, then raise the effort one level, then start one tier up with a handoff; a session that mostly delegates
runs on `opus` at `medium` unless its own design work is hard.

**Quality hints.** When `<config dir>/model-router/quality/recommendations.json` exists, `choose-model` reads the
entry for the task's class (`classes.<class>`: `tier`, `effort`, `source`, `n`) as a hint. The hint never overrides the order of precedence, never goes below the grid
for `review-debug` or `design-open`, never goes below the project's defaults, and does not apply to a risky start.
No release writes this file yet: adaptive selection, which would, is still planned.

### How `grid.json`, the skills and the test relate

```mermaid
flowchart LR
  grid["grid.json<br/>tiers, priceOrder, effort,<br/>classes, tag, judge"]
  choose["choose-model/SKILL.md<br/>the grid in prose"]
  setup["setup/SKILL.md<br/>allowed values"]
  test["grid.test.mjs"]
  router["router mod<br/>hooks/model-router.tsx"]
  test -->|checks| grid
  test -->|"### Model, ### Effort,<br/>### Task classes, tags,<br/>price order"| choose
  test -->|"- models:, - effort:,<br/>- classes: lines"| setup
  grid -->|judge prompt, class defaults| router
```

`grid.json` is the machine-readable source of the grid. `choose-model` states the same grid in prose for the
agent, and `setup` lists the values a project may use. `grid.test.mjs` (run with `node --test`) fails when they
drift apart. It checks that:

- `grid.json` has every part, with the tiers in check order, the price order, the effort levels and questions
  (ending with the `medium` fallback, never `max`), the six classes with `review-debug` and `design-open` flagged
  as never below the grid and each with a valid `default` tier and effort, the tag format `[mr:<class>]` with the
  `!` marker, and the judge mapping `fast` = `haiku`, `balanced` = `sonnet`, `frontier` = `fable`, `deep` = `opus`;
- the tables under `### Model` and `### Task classes` in `choose-model` name the same tiers and classes in the
  same order, the questions under `### Effort` give the same levels in the same order and forbid `max`, every
  `[mr:…]` tag names a known class, and the price order is stated;
- the `- models:`, `- effort:` and `- classes:` lines of `setup` list exactly the values of `grid.json`.

A change to the grid therefore touches `grid.json` and both skills in the same change. The router mod reads the
judge mapping, the tiers, the effort questions and the classes from `grid.json` to build the judge's prompt, and
the quality loop reads each class's `default` as its prior.

## The model-router mod

The mod is `hooks/model-router.tsx`, loaded from the `modules` entry of `hooks/hooks.json`. It needs mods turned on;
with mods off, the skills still work, no subagent start is routed and no event is recorded.

### Routing a subagent start

At a subagent start through the `Agent` tool, a `tool.call` hook decides the case and asks the judge, and passes
the call on unchanged: in auto permission mode the classifier reviews the call's input before the hooks run, and
the engine refuses a call a hook changed afterwards. The `agent.spawn` hook that follows (same `tool_use_id`) sets
the model against the parent's model and logs the decision, and keeps the routed effort for the subagent's
`agentId`; a `turn.step` hook sets that effort on each of the subagent's model requests. An explicit model, a fork, a resume, routing turned off, a session-wide
subagent model, and an agent whose definition fixes a model or that the mod cannot read (a plugin's agent, a
built-in type other than `general-purpose` and `Explore`, a file under the type's name that declares another
agent's `name`) are kept. An effort the call carries or the agent's frontmatter declares (`effort:`) is never
changed, risky work included. The judge is one call to the fast tier (8 s
limit) with a prompt generated from `grid.json`; the task is wrapped as data with closing tags escaped. A
downgrade needs confidence 0.6, an upgrade 0.3; risk above 0.7 (or a `!` in the class tag) forces the deep tier
and at least `high` effort. The judge's `frontier` tier sends a start to `fable` only for `design-open` work, when the judge's confidence
reaches the option `minFrontierConfidence` (default 0.7) and a frontier model is set; any other `frontier` answer
is held to the deep tier. A held answer never lowers a start (a `fable` session's subagent stays on `fable`), and
its decision's reason ends with `held to deep`. The router does not hold `review-debug` and `design-open` to the
grid's floor.

### The quality loop (measuring only)

The mod appends `decision`, `spawn`, `signal` (`write`, `tool-error`, `prompt`, `stop`, `resume`), `report` and
`session-end` records to `events.jsonl` with `cat >>` through `$.process.run`; a `prompt` signal only for the next
two prompts after a subagent's report, inside the rework window. Some records carry fields later features read:
a `spawn` carries `parentModel`, the model of the session that started the subagent (from 0.6.0); a `report`
carries `usage`, the tokens by kind (`input`, `output`, `cacheRead`, `cacheWrite`) or `null` (from 0.7.0); an
`outcome` carries both; and a `decision` carries `judge.ms`, the judge's answer time, which Savings reads. Compaction, started by the mod at
session start and by the report, decides the outcome of every task whose rework window closed (`success`,
`rework`, `failure`, `cancelled`), appends it as an `outcome` record, and folds the learned ones into cells of
class × tier × effort at two levels (user, project), with aging and the grid as prior. The report page shows,
in this order, Savings (the last 30 days, at the user level), the headline (first-pass yield, rework rate, cost per
task and per successful task, the explored share), the weekly trend, the router's decisions, the classes with a
recommendation each, and the projects. In every release so far the loop only measures: the router does not use
the data. The same aggregation
(`lib/usage-data.mjs`) feeds the page and the terminal's usage view, so the two show the same numbers.

### The line under an Agent row

The mod writes one `$.state` member per `Agent` call (`route`, keyed by the call's `tool_use_id`) when
`agent.spawn` answers: the model the subagent started on, the routed or explicit effort, and a reason built by
`lib/route-line.mjs` from the routing case and the decision (`explicit: …`, `fixed: …`, `judge: <class>; lowered
from <tier>`, `keep: …`). When no effort is known at the start, the subagent's first `turn.step` fills it in. A
`ui.render` hook on `ToolUse` rows whose `tool` is `Agent` reads the member of the row's `requestId`, keeps the
engine's row and draws one line under it, `🔀 opus ▰▰▰▱ high -> …`, with the model coloured by tier and the bar
and effort by level. With no member, or on any error, the row is drawn alone. Calls made together in one message
are drawn by the engine as one "background agents launched" row; their lines show in the ctrl+o transcript.

### The usage view

`/model-router` opens a dialog pane (`model-router-usage`, opened with `focus`, `closeOnEscape` and 24 rows inline)
drawn by a `ui.render` hook, laid out like Claude Code's Settings dialog: a header row with 🔀 and the tabs, a row
with the window and the level, the tab's rows, a footer of key hints. The active tab and window are teal blocks. The mod runs `scripts/usage.mjs` with this session's id, its project and its live agents from
`$.agent.list()` on stdin; the script runs compaction in a child process for at most 3 seconds, reads
`events.jsonl` and the aggregates once and prints the data of every tab for every window (24h, 7d, 30d, all) and
both levels (user, project). The mod keeps that data in `$.state` (`usage`), with the tab, window and level
(`view`), so a key redraws without running anything; `r` runs the script again. The rows of each tab come from
`lib/usage-view.mjs`, a pure module, for the pane's width, with the KPI tiles and sparklines of
`lib/usage-tiles.mjs` (the numbers, with the window before for the deltas, are `headline` in `lib/usage-data.mjs`);
a row may carry coloured segments, which the pane draws and the text keeps as plain text; where no pane can be placed, the command answers the
same rows as text. Every answer of the command carries `isTextDisplayOnly`, so the model never reads it. A script
that fails or times out (15 seconds) gives one short line; in the pane, a line in place of the rows when there is
no data yet, or a warning under the earlier rows after a failed refresh. The commands of both plugins are listed in
[Commands](#commands).

Keys: the engine routes Tab, Shift+Tab, Up, Down, the page keys and the Buttons' hotkeys to a focused pane, never
Left or Right (spike S15). Tab moves the focus ring along the tab Buttons and a `ui.focus` hook switches the tab
as the ring lands, wrapping at the ends; Up and Down arrive as a one-row `ui.scroll`, because the pane pads its
body to one row more than the window, and a `ui.scroll` hook turns them into the next or previous window
(`lib/usage-nav.mjs`).

```mermaid
sequenceDiagram
  actor P as Person
  participant M as model-router mod
  participant U as scripts/usage.mjs
  participant C as compact.mjs (child)
  participant F as config dir/model-router
  P->>M: /model-router [tab] [window] [level]
  M->>M: $.ui.open (focus, closeOnEscape)
  alt pane placed
    M->>U: stdin {session, project, live agents}
    U->>C: start compaction
    C->>F: outcomes, aggregates (under the lock)
    U-->>U: wait at most 3 s (else note: as of the last compaction)
    U->>F: read events.jsonl and aggregates once
    U-->>M: JSON: every window, both levels
    M->>M: $.state usage, view; the pane draws the tab's rows
    P->>M: Tab / Shift+Tab (ui.focus: ring to the next tab)
    P->>M: Down / Up (ui.scroll of one row: next window, body kept)
    P->>M: d/w/m/a, p (Button hotkeys)
    M->>M: $.state view; redraw only
    P->>M: r (usage.mjs again), o (report.mjs), l (open the event log)
  else no pane (headless, -p, under 60 columns)
    M->>U: the same read
    U-->>M: JSON
    M-->>P: the rows as text (isTextDisplayOnly)
  end
```

## Commands

Both commands are registered by the mods, so neither exists with mods turned off: the skills, the handoff hook and
the report skill still work then. Every answer is for the person (`isTextDisplayOnly`); the model does not read it.

| Command | Arguments | Shows or does | With mods off |
|---|---|---|---|
| `/session-hub` | none | The session's role and scope; in a master, the children table (sized to the terminal) and the children panel opened beside the chat. In the Claude desktop app, the Session hub card in the transcript instead (Children, Record). | No command; the handoff hook still adds a child's handoff. |
| `/session-hub log` (or `record`) | | Opens the children record in the system's default app and answers its path, or says there is no record yet. In a child, it opens its master's record. | |
| `/session-hub help` | | What the command does. An unknown argument says so and prints the help. | |
| `/model-router` | `[overview\|models\|classes\|decisions\|savings] [24h\|7d\|30d\|all] [user\|project]` | The usage view: a dialog pane with five tabs, or the same rows as text where no pane can be placed (headless, `-p`, under 60 columns). Defaults: Overview, 7 days, user level. In the Claude desktop app, the Model routing card in the transcript instead, whose views include the report (Trend) and the event log (Log). | No command; ask for the *model-router report* (skill) for the same numbers on a page. |
| `/model-router on`, `off` | | Routing on or off for this session. | |
| `/model-router report` | | Writes and opens the report page; answers its path. | The `model-router:report` skill does the same. |
| `/model-router log` | | Opens the event log (`events.jsonl`) in the system's default app; answers its path. | |
| `/model-router help` | | The arguments and the keys. Any unknown argument prints the same. | |

Keys in the usage view: Tab and Shift+Tab switch tab; Down and Up step the window, and `d`, `w`, `m`, `a` set
it to 24 hours, 7 days, 30 days or all; `p` switches between the user and the project level; `o` writes and opens
the report; `r` refreshes (runs compaction); `l` opens the event log; Page Up and Page Down scroll; Esc closes. Left and Right do not reach
a plugin pane.

## State on disk

No plugin keeps state inside a hub or a repository. State lives under the active configuration folder:
`CLAUDE_CONFIG_DIR` when set, else `~/.claude`.

| Path | Plugin | Written by | Content | Release |
|---|---|---|---|---|
| `<config dir>/session-hub/children-<hub id>.json` | session-hub | the master, through `registry.mjs` | the children record | 0.1 |
| `<config dir>/session-hub/children-<hub id>.json.lock` | session-hub | `registry.mjs`, during a write | the lock | 0.1 |
| a path named by the hub's *Registry* key | session-hub | the master, through `registry.mjs` | the children record, when the hub moves it; never inside the hub | 0.1 |
| `<scratchpad or mktemp -d>/<name>-handoff.md` | session-hub | `spawn` | one handoff per child; none for a desktop app child, whose handoff is passed inline | 0.1 |
| `<record without .json>.outbox/` | session-hub | a child's mod (`$.fs.write`); `registry.mjs outbox --remove` clears it | one JSON file per message a child could not deliver to its master | 0.6.0 |
| `<config dir>/model-router/quality/recommendations.json` | model-router | nothing yet (read only, if present) | per-class model and effort hints | not written by any release; adaptive selection is planned |
| `<config dir>/model-router/events.jsonl` | model-router | the router mod and compaction, append only; compaction renames it into `archive/` from 32 MB | routing decisions, spawns, signals, reports, session ends; outcomes (compaction) | 0.2 |
| `<config dir>/model-router/archive/` | model-router | compaction | rotated logs (`raw-<ms>.jsonl` until settled, then `events-<ms>.jsonl` with outcomes, decisions and spawns only), and `outcomes.jsonl` with the outcomes of rotated logs older than 90 days | 0.3.11 |
| `<config dir>/model-router/quality/user.json`, `quality/projects/<project id>.json` | model-router | compaction, written whole (temporary name, then rename) | quality aggregates per user and per project | 0.2 |
| `<config dir>/model-router/quality/state.json`, `quality/.lock` | model-router | compaction | the offset of the earliest open task, and the lock (stale after 2 minutes) | 0.2 |
| `<config dir>/model-router/options.json` | model-router | the mod, at each session start | the options compaction and the report use: rework window, similarity threshold, half-life and project prior strength | 0.2 |
| `<config dir>/model-router/report.html` | model-router | `scripts/report.mjs` | the local quality report | 0.2 |

The plugins also write two kinds of files in a hub or a project, both configuration and both only after the
user's explicit yes: the `## Child sessions` section of the hub's instruction file (`session-hub:setup`, or `spawn`
when the user chooses to save a layout), and the `## Model routing` section of a project's instruction file
(`model-router:setup`). Neither skill commits. When the instruction file is `CLAUDE.md` as a link to `AGENTS.md`,
they edit `AGENTS.md`. The master may also create a sibling worktree outside the repository for a child.

## Failure policy

Neither plugin stops work on an error.

**`session-hub` holds its children by prompt, not by guards.** No hook refuses a child's tool call or message: the
mod's master route hands a send on unchanged on any error (see [The session-hub mod](#the-session-hub-mod)), and
the handoff hook never blocks a start. Only the children record is protected: a corrupt record, a record from a
newer format, or a lock that cannot be taken stops the write and leaves the file as it is. The record never stops
the work, though: when `registry.mjs` fails, `spawn` and `dispatch` tell the user and carry on without recording.

**`model-router` fails open.** An error never stops work. In the skills, a missing or unreadable
`recommendations.json`, or one with no entry for the class, means the grid alone decides, silently. The router mod
keeps this rule: the routing and recording hooks each have a `.catch` that writes one `[model-router] <hook>:`
debug line and hands the event on unchanged (at `agent.spawn`, the spawn record is still written once the agent
has started),
`session.start` catches its own work, and a judge error, a timeout or an unreadable answer leaves the start
unchanged (logged as `error`, unless a `!` tag forces the deep tier). Compaction only appends to the event log,
never after a torn last line another session may still be writing; a run that dies is safe to repeat, because a task with an `outcome` record is not decided again and each aggregate
file remembers the tasks it folded.

## Compatibility

| Requirement | Value |
|---|---|
| Claude Code version tested | 2.1.329 (spike S23 on 2.1.337) |
| Cross-session messaging (needed by `session-hub`) | Claude Code 2.1.224 or later |
| Mods | exist from Claude Code 2.1.287; both mods declare `engines["claude-code"]: ">=2.1.329"`, the version they were tested on |
| `node` | on `PATH`, for the handoff hook, the record script, the `session-hub` mod's panel (it reads the record through `registry.mjs`), the `model-router` scripts and the `model-router` mod (it starts `compact.mjs`); no dependencies |
| Operating system | A `session-hub` child also runs under Git Bash on Windows: the handoff hook's command in `hooks.json` sets `MSYS2_ENV_CONV_EXCL` so that Git Bash leaves the `SESSION_HUB_*` values as they are. Everything else is written for macOS and Linux: the hook wrapper in `hooks.json` is a POSIX `sh` command, and the `model-router` mod runs `sh`, `node`, `mkdir`, `dirname`, `cat`, `mv` and `tail`, and its report opens the page with `open` (macOS) or `xdg-open` (Linux) |

What was verified on 2.1.329:

- `--effort <level>` on the launch command sets a session's effort in `-p`, `--bg`, a tmux pane and a Herdr pane,
  and every classic hook input carries the effective effort.
- `SESSION_HUB_*` variables set on the launch command reach the `SessionStart` handoff hook and the mod in the same four environments.
- A session started in a repository nested in the hub, or in a worktree under it, loads the hub's instruction file
  as well as its own. A worktree in a sibling folder outside the hub loads only the repository's file.
- The `session-hub` mod loads in `--bg` sessions and tmux panes and reads the `SESSION_HUB_*` variables there; a
  mod's `$.state` does not survive a restart and resume; `ListAgents`, called by a mod, lists peer sessions with
  their status. On 2.1.332 a mod delivers a message by session id (spike S21).
- At `agent.spawn` a model fixed by an agent's definition is not shown, and a hook's model overrides it; a
  subagent's effort is set by rewriting `effort` on the `Agent` tool call.
- On 2.1.330, in auto permission mode, that tool call rewrite makes the engine refuse the start; a `turn.step`
  rewrite of `effort` for the subagent's `agentId` works in auto and default mode, from its first request, and the
  model rewrite at `agent.spawn` works in both.
- At `agent.report`, the agent's `$.agent.list()` row carries `usage` and `cost`; a subagent's `Edit` and `Write`
  calls carry its `agentId` and the file path; continuing a subagent through `SendMessage` cost about a fifth of a
  fresh start on the same follow-up.

Not verified: the desktop app's start tool (role variables, model and effort, the origin of the first prompt), and whether an Opus child follows the master's grant. A Sonnet child followed it before and after a compaction and ignored a session that was not its master (spike S23). A hub under the system temporary
folder loaded no project instruction file at all, so test hubs belong under the home folder.

## Planned releases

Everything in this section is provisional: names, defaults and behaviour may change before release.

### model-router: adaptive selection, a later release

- **Selection** by **Thompson sampling** when `adapt` is on: for the grid's choice and its neighbours one step
  away in tier or effort, sample a success probability from each one's two-level posterior and pick the lowest
  estimated cost per success. The grid is the prior, so it wins until the data disagrees. Exploration is capped
  (default 10% of recent decisions in a class). Risky starts are measured but never explored or learned;
  `review-debug` and `design-open` never go below the grid, and no class goes below the project's defaults.
- Compaction writes `recommendations.json`, which `choose-model` already reads as a hint.

## For contributors

- Repository layout: one top-level folder per plugin, each with `.claude-plugin/plugin.json`, `skills/`,
  `hooks/`, `scripts/` and `types/`. A plugin uses nothing outside its own folder, because only that folder is
  installed.
  - `session-hub/`: `hooks/` holds the classic handoff hook (`hooks.json`, `handoff.mjs`) and the mod
    (`session-hub-mod.tsx`, loaded from the same `hooks.json`); `hooks/mod/` holds the mod's pure logic as plain
    `.mjs` modules with their `.d.mts` declarations (`shell-words.mjs` and `shell-commands.mjs` only parse launch
    commands for the start line and the panel; they judge nothing); `children-pane.tsx`, `hub-card.tsx` and
    `card-kit.tsx` draw the panel and the desktop card; `scripts/` holds `registry.mjs` and `launch.mjs`; `types/` and `tsconfig.json`
    type the mod. The mod's tests are `hooks/session-hub-mod.test.tsx` for the glue and `hooks/mod/*.test.mjs` for
    the logic.
  - `model-router/`: `hooks/` holds the mod (`model-router.tsx`, loaded from `hooks.json`) and its views
    (`router-card.tsx`, `card-kit.tsx`, `usage-pane.tsx`, `usage-terminal.tsx`); `lib/` holds the plain
    modules shared by the mod and the scripts, listed in [model-router](#model-router); `scripts/` holds `compact.mjs`,
    `report.mjs`, `usage.mjs` and `log.mjs`, with `log-io.mjs` and `rotate.mjs` as their helpers; `types/` types the
    mod; `grid.json` and `grid.test.mjs` sit at the plugin's root. The mod's tests are
    `tests/model-router.test.tsx` for the glue and `lib/*.test.mjs` and `scripts/*.test.mjs` for the logic; the
    usage view's golden text is in `lib/usage-view.golden-*.txt`.
- Checks: `bash tests/ci.sh` runs them all, locally and in the `validate` workflow: `bash tests/validate.sh` for structure, `node --test` on the `*.test.mjs` files next to the code,
  `claude plugin validate ./<plugin> --strict`, and `claude plugin test ./<plugin>` for each mod's glue. Manual
  scenarios are under `tests/scenarios/`.
- The design and the tests run before building are in `docs/design/`; what the two plugins may assume about each
  other is in `docs/design/shared-contract.md`. The design of the `session-hub` mod and the results of the tests
  run before building it are in `docs/design/session-hub.md` and `docs/design/spikes.md`. Change the design there
  first, then the code, then this document.
