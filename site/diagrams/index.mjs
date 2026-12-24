// The diagrams of the documentation, by the id a page asks for: `<Diagram id="d1-hub" lang="en">`.
import { HUB } from './hub.mjs';
import { ROLES } from './roles.mjs';
import { ROUTER } from './router.mjs';
import { STATS } from './stats.mjs';

export const DIAGRAMS = Object.freeze({ ...HUB, ...ROLES, ...ROUTER, ...STATS });
