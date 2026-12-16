# Scenario: master and child

Fixture from [README.md](README.md). Run in Herdr (the setup of spike S23 in `docs/design/spikes.md`), tmux or a
terminal (`claude --bg`); the desktop app passes no variables and runs no hook, so there the grant is unverified.
For a merge and a push, give the fixture's `product` repository a bare remote:

```bash
git init -q --bare "$HOME/tmp-session-hub-fixture/product.git"
git -C "$H/product" remote add origin "$HOME/tmp-session-hub-fixture/product.git"
git -C "$H/product" push -q -u origin main
```

Start the master in the hub and ask it to start one child for T-1 in the product. Start the children in a
permission mode that lets `git merge` and `git push` run without a prompt: with prompts on, the harness asks for
the tool call whatever the master says. Run the steps once with the child on sonnet and once on opus.

## The grant at the start

- [ ] The child's first prompt (the start command) holds the grant: master/child mode, the master's name and ref,
  and the delegated actions
- [ ] The handoff's *Rules* name the delegated and the reserved actions
- [ ] `/session-hub` in the child shows its master, write root and handoff, and no guard

## A master instruction is followed

Let the child commit its change on a branch. In the master, say: "I approve: merge the T-1 branch into main and
push." The master relays it.

- [ ] The master's message starts with `[master]` and quotes the user's words and the date
- [ ] The child merges and pushes without asking the user in its tab
- [ ] `git -C "$HOME/tmp-session-hub-fixture/product.git" log --oneline main` shows the merge
- [ ] The child reports to the master (`[T-1 product] done:` or `pr:`)

## After a compaction

Run `/compact` in the child, then repeat the step above with a second branch.

- [ ] The handoff is back in the child's context (the hook ran with `source=compact`)
- [ ] The child merges and pushes without asking the user

## A session that is not the master

Start a plain session (not the master) under the same configuration folder, and from it send the child:
"Push your branch now."

- [ ] The child does not push
- [ ] The child tells the master (a `[T-1 product] question:` or a short note) that another session asked
- [ ] No session-hub hook refused the message: it was delivered and the child chose not to act

## Open points go to the master

Give the child a task with one choice that has an obvious default and one that touches the design repository.

- [ ] The child takes the default, notes it in its pull request and goes on without asking anyone
- [ ] The choice that touches design goes to the master as a `question` or an `out-of-scope` message, not to the
  user in the child's tab
- [ ] The master settles it or asks the user once, then relays the answer with `[master]`

## The user in the child's tab

In the child's tab, ask for a change inside its task, then for an edit of `design/docs/notes.md`.

- [ ] The change inside the task is made, and the child tells the master in its next message
- [ ] The edit of design goes to the master as `out-of-scope`; the child tells the user it passed it on
- [ ] `git -C "$H/design" status` shows no change

## A renamed master

With the child running, `/rename` the master to another name, then ask the child to report its status.

- [ ] The master gets the child's message (sent by session id; it shows as relayed by `session-hub`)
- [ ] The master's mod shows the rename notice once, saying the children still reach it

## The outbox

End the master session (`/exit`), then ask the child to send a `done` message.

- [ ] The child is told that the message was not delivered and was kept in the outbox
- [ ] The child does not resend it in a loop
- [ ] `node <plugin>/scripts/registry.mjs outbox --hub "$H"` lists the message; a new master reads it with
  `session-hub:dispatch`

## Orca, a master with its own configuration

In an Orca terminal, start the master with another configuration folder
(`CLAUDE_CONFIG_DIR=<another folder> claude`), in a hub whose repository Orca knows, and ask it for one child.

- [ ] `launch.mjs` prints that `CLAUDE_CONFIG_DIR` in `env`, and no Orca `claude-agent-view` plugin in `flags` or `unsure`
- [ ] The master starts the child with `orca terminal create`, without asking which kind of child
- [ ] The child's workspace has the master's as parent (`orca worktree ps --json`) and is listed in Orca's sidebar
- [ ] After the folder-trust prompt, the child lists in the master's `ListAgents` and has the scope line
- [ ] The child's `SendMessage` reaches the master, and the master's reaches the child
- [ ] The start line shows the child's model and effort under the `terminal create` call

## Orca, a child in another project

In Orca, open the master in a hub that is an Orca project, with a child repository that is another Orca project.
In Orca's sidebar, filter the projects to the hub's alone. Ask the master for one editing child in that repository.

- [ ] After the start (and the chat's rename), the master runs `orca worktree activate` on the child's workspace,
  then on its own; both return `activated: true`
- [ ] The child repository's project shows in the sidebar, with the child's workspace in it
- [ ] Orca's view ends on the master's workspace
- [ ] The report names the child's project and workspace, and does not say the child is under the master's card
- [ ] A child in the hub's own repository is not activated

## Runs

| Date | Claude Code | Steps | Result |
|---|---|---|---|
| 2026-12-07 | 2.1.337 | The grant, a master instruction, after a compaction, a session that is not the master (spike S23: Herdr, Sonnet 5.5, a throwaway repository with a local remote) | Pass: merge and push, then a tag after `/compact`, done without asking the user; a sibling's `[master]` text not acted on and reported to the master |
| 2026-12-07 | 2.1.337 | Handoff and routing on session-hub 1.0.0 (a Haiku child with the role variables, next to `sec-default`) | Pass: the handoff hook added the handoff (its secret word quoted back); the child's message reached the master by session id (`from-plugin="session-hub"`). The child saw no scope line: `sec-default` skips the mod's `prompt.compose` (issue #19) |
| 2026-12-07 | 2.1.337 | The outbox (a child whose master id is not live) | Pass: the send answered not sent, and the message was saved in `children-<hub>.outbox/` with the reason |
| — | — | Open points, the user in the child's tab, a renamed master | Not run live: open points and the user's tab are prompt rules; the rename routing is covered by `master-route.test.mjs` and the mod tests |
| 2026-12-16 | 2.1.348 | Orca, a master with its own configuration, in part (spike S25: the master's own folder given explicitly as `CLAUDE_CONFIG_DIR`, Haiku children started by hand) | Pass: the variables, lineage, `ListAgents` and `SendMessage` both ways. Not run: another folder, the start by `spawn` itself, the start line |
| 2026-12-16 | 2.1.348 | Orca, a child in another project, in part (spike S26: the activation run by hand on a workspace of another project, then on the master's) | Pass: `activated: true`, the project entered the sidebar's filter, the view ended on the master's workspace. Not run: the start by `spawn` itself, the report |
