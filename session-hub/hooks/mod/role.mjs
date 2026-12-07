// The session's role, read from the SESSION_HUB_* variables set on the launch command.
// Pure: the mod passes the values it read with $.env.get. The role value is read without regard to case or
// surrounding spaces. `child` is a child; anything else is no role: `none`, `master` and an empty value plainly, an
// unknown value keeping it in `raw` so that the mod can log it.

const INACTIVE_ROLES = Object.freeze(['', 'none', 'master']);

const normalize = (value) => String(value ?? '').trim().toLowerCase();
const trimmed = (value) => {
  const text = String(value ?? '').trim();
  return text === '' ? undefined : text;
};

/**
 * @param {{ role?: string, master?: string, masterRef?: string, masterSessionId?: string, scopeRoot?: string,
 *   handoff?: string, registry?: string }} values
 * @returns {Readonly<{ kind: 'none' | 'child', master?: string, masterRef?: string, masterSessionId?: string,
 *   scopeRoot?: string, handoff?: string, registry?: string, raw?: string }>}
 */
export function readRole(values) {
  const role = normalize(values.role);
  if (INACTIVE_ROLES.includes(role)) return Object.freeze({ kind: 'none' });
  if (role !== 'child') return Object.freeze({ kind: 'none', raw: String(values.role) });
  return Object.freeze({
    kind: 'child',
    master: trimmed(values.master),
    masterRef: trimmed(values.masterRef),
    masterSessionId: trimmed(values.masterSessionId),
    scopeRoot: trimmed(values.scopeRoot),
    handoff: trimmed(values.handoff),
    registry: trimmed(values.registry),
    raw: values.role,
  });
}
