// The parts of a diagram as data: src/components/Drawing.astro draws them with the shared diagram components. A text is
// a string when it is the same in both languages (a name, a command), else a pair [English, Italian].
//
// A diagram has a title, a description for those who do not see it, and two drawings: `across`, for a wide screen, and
// `down`, 340 units wide, which a phone shows at its own size.

/** The width of every `down` drawing: a phone's column, so that its labels keep their size. */
export const DOWN_WIDTH = 340;

/** A box: `[x, y, width, height]`, its title, up to three lines of detail; options: `main` (one per drawing), `ink`, `quiet`. */
export const box = (at, title, detail = [], options = {}) => ({ part: 'box', at, title, detail, ...options });

/** An arrow through `points`; `label` is `[x, y, text, anchor]`; options: `dashed`, `hot` (one per drawing), `both` (a head at each end). */
export const arrow = (points, label, options = {}) => ({ part: 'arrow', points, label, ...options });

/** A line without a head, `dotted` for what is not taken. */
export const line = (points, options = {}) => ({ part: 'line', points, ...options });

/** Words in the drawing; options: `anchor`, `strong` (a name), `tag` (quiet), `code`. */
export const words = (x, y, text, options = {}) => ({ part: 'words', x, y, text, ...options });

/** A dotted frame around a group. */
export const group = (at) => ({ part: 'group', at });

/** A person or a step: a ring. */
export const ring = (x, y, r = 11) => ({ part: 'ring', x, y, r });

/** The bar of an effort: four cells, the first `filled` of them full. */
export const cells = (x, y, filled) => ({ part: 'cells', x, y, filled });

/** The words of a text in a language. */
export const say = (text, lang) => (Array.isArray(text) ? text[lang === 'it' ? 1 : 0] : text);
