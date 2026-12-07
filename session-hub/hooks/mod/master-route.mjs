// The master route: in a child, a message the model meant for its master goes to the master by session id, then
// by its current name. Every other send passes through unchanged: the route never refuses a message.
// Pure: the mod passes `session.send`'s recipient and, when the child knows its master's ref, the peer sessions from
// ListAgents.
//
// `to` is what the model wrote (spike S9): the master's name, or a name followed by ` [<ref>]`. A session's name can
// change while it runs (`/rename`, a title hook, Remote Control) and its ref changes when it restarts; its session id
// changes with neither (spike S21). So the master is the recipient the model meant by any of the master's name when
// the child started, its ref, or its current name (the live session with that ref), and a message to it goes by
// session id when the child knows it, else by the current name. When the child knows the session id and that id is
// not live, the master has ended (a resume keeps the id): the name is not tried then, since another session may hold
// it now, and the mod keeps the message in the outbox.

const REF_SUFFIX = /\s*\[([0-9A-Za-z_-]+)\]$/;

const PASS = Object.freeze({ deliver: true });

/** The recipient's name without a trailing ` [ref]`. */
export function recipientName(to) {
  return String(to ?? '').trim().replace(REF_SUFFIX, '').trim();
}

/** The ref in a trailing ` [ref]`, if any. */
export function recipientRef(to) {
  return REF_SUFFIX.exec(String(to ?? '').trim())?.[1];
}

/**
 * The master as the live session list shows it now: the session that holds the master's ref. Undefined when the
 * child does not know the ref, the list was not read, or no session holds it (the master restarted or ended).
 * @param {{ masterRef?: string }} role
 * @param {ReadonlyArray<{ name?: string, ref?: string }> | undefined} live
 * @returns {{ name: string, ref: string } | undefined}
 */
export function liveMaster(role, live) {
  if (!role.masterRef || !Array.isArray(live)) return undefined;
  const row = live.find((entry) => entry?.ref === role.masterRef && typeof entry.name === 'string' && entry.name !== '');
  return row ? Object.freeze({ name: row.name, ref: row.ref }) : undefined;
}

function meansMaster(raw, name, role, current) {
  if (name === role.master) return true;
  if (current && name === current.name) return true;
  if (!role.masterRef) return false;
  return raw === role.masterRef || recipientRef(raw) === role.masterRef;
}

/**
 * @param {{ role: ReturnType<typeof import('./role.mjs').readRole>, to?: string,
 *   live?: ReadonlyArray<{ name?: string, ref?: string }> }} input
 * @returns {{ deliver: true, toMaster?: undefined } | { deliver: true, toMaster: true, to?: string, sessionId?: string }}
 *   `to` is the name to try after the session id, or none
 */
export function routeSend({ role, to, live }) {
  if (role.kind !== 'child' || !role.master) return PASS;
  const raw = String(to ?? '').trim();
  if (raw === '') return PASS;
  const current = liveMaster(role, live);
  if (!meansMaster(raw, recipientName(raw), role, current)) return PASS;
  // A ref alone never picks the session a message goes to: a stale or foreign one could pick another. The message
  // goes by session id, then to the master's current name (the live holder of its ref). Without the id, the name
  // the child was given is the last resort.
  if (role.masterSessionId) {
    const byId = { deliver: true, toMaster: true, sessionId: role.masterSessionId };
    return Object.freeze(current ? { ...byId, to: current.name } : byId);
  }
  return Object.freeze({ deliver: true, toMaster: true, to: current?.name ?? role.master });
}
