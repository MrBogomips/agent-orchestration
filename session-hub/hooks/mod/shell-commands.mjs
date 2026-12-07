// What the start line knows about single commands: the wrappers and reserved words that may come before the real
// command, and the options and operands of a command's arguments. Works on the words of one simple command, as
// `shell-words.mjs` gives them.

import { tokenize } from './shell-words.mjs';

// Wrappers before the real command: their options that take a value, the ones whose value is optional and only
// attached, the ones that change the folder, and how many operands come before the command. `noglob`, `nocorrect`,
// `-` and `repeat N` are zsh's.
const WRAPPERS = Object.freeze({
  sudo: {
    values: ['-u', '-g', '-h', '-p', '-C', '-U', '-r', '-t', '-D', '-T', '--user', '--group', '--host', '--prompt',
      '--close-from', '--other-user', '--role', '--type', '--chdir', '--command-timeout'],
    chdir: ['-D', '--chdir'],
  },
  env: { values: ['-u', '-C', '-S', '-P', '--unset', '--chdir', '--split-string'], chdir: ['-C', '--chdir'], split: ['-S', '--split-string'] },
  nice: { values: ['-n', '--adjustment'] },
  timeout: { values: ['-s', '-k', '--signal', '--kill-after'], operands: 1 },
  xargs: {
    values: ['-a', '-d', '-E', '-I', '-L', '-n', '-P', '-s', '-J', '-R', '-S', '--arg-file', '--delimiter',
      '--max-lines', '--max-args', '--max-procs', '--max-chars', '--process-slot-var'],
    optional: ['-e', '-i', '-l'],
  },
  command: {},
  nohup: {},
  time: { values: ['-o', '-f', '--output', '--format'] },
  builtin: {},
  exec: { values: ['-a'] },
  noglob: {},
  nocorrect: {},
  '-': {},
  repeat: { operands: 1 },
  coproc: {},
});
// Reserved words that may come before a command; `function` also takes the function's name.
const RESERVED = Object.freeze(['if', 'then', 'elif', 'else', 'while', 'until', 'do', '!', '{', '}', 'always']);
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*(\[.*\])?\+?=/;

const isOption = (word) => word.value.startsWith('-') && word.value !== '-';

const basename = (word) => word.value.slice(word.value.lastIndexOf('/') + 1);

/** The command a word names: its last path part, without zsh's `=` (`=touch` runs touch). */
export const commandName = (word) => basename(word).replace(/^=/, '');

const valueWord = (word, value) => ({ ...word, value });

// Reads one option word at args[i] (a long option, or a cluster of short ones such as `-rt DIR` or `-m644`).
// `values` take a value, attached or in the next word; `optional` take only an attached one. Returns the options
// read, each `{ name, value? }`, and how many words they used.
function readOption(args, i, values, optional) {
  const word = args[i];
  const text = word.value;
  if (text.startsWith('--')) {
    const eq = text.indexOf('=');
    if (eq > 0) return { options: [{ name: text.slice(0, eq), value: valueWord(word, text.slice(eq + 1)) }], used: 1 };
    if (values.includes(text)) return { options: [{ name: text, value: args[i + 1] }], used: 2 };
    return { options: [{ name: text }], used: 1 };
  }
  const options = [];
  for (let k = 1; k < text.length; k += 1) {
    const name = `-${text[k]}`;
    const rest = text.slice(k + 1);
    if (optional.includes(name)) return { options: [...options, { name, value: valueWord(word, rest) }], used: 1 };
    if (values.includes(name)) {
      if (rest !== '') return { options: [...options, { name, value: valueWord(word, rest) }], used: 1 };
      return { options: [...options, { name, value: args[i + 1] }], used: 2 };
    }
    options.push({ name });
  }
  return { options, used: 1 };
}

/**
 * Splits arguments into options and operands. With `stopAtOperand`, stops at the first operand and returns the
 * words from there as `rest`.
 */
export function parseArgs(args, { values = [], optional = [], stopAtOperand = false } = {}) {
  const options = [];
  const operands = [];
  let ended = false;
  let i = 0;
  while (i < args.length) {
    if (ended || !isOption(args[i])) {
      if (stopAtOperand) break;
      operands.push(args[i]);
      i += 1;
    } else if (args[i].value === '--') {
      ended = true;
      i += 1;
    } else {
      const read = readOption(args, i, values, optional);
      options.push(...read.options);
      i += read.used;
    }
  }
  return { options, operands, rest: args.slice(i) };
}

export const hasOption = (options, names) => options.some((option) => names.includes(option.name));

/**
 * Drops leading assignments, reserved words and wrappers (`if LC_ALL=C sudo -u root timeout 5 rm …`), so the
 * first word is the command. Also says whether a wrapper changes the folder (`env -C DIR`).
 */
export function stripPrefix(words) {
  let rest = words;
  let changesDirectory = false;
  while (rest.length > 0) {
    const [first, ...after] = rest;
    if (ASSIGNMENT.test(first.value) || RESERVED.includes(first.value)) {
      rest = after;
      continue;
    }
    if (first.value === 'function') {
      rest = after.slice(1);
      continue;
    }
    const name = commandName(first);
    if (!Object.hasOwn(WRAPPERS, name)) break;
    if (name === 'coproc' && after[1]?.value === '{') {
      rest = after.slice(1); // `coproc NAME { … }`: the name of the coprocess, then its body
      continue;
    }
    const wrapper = WRAPPERS[name];
    const parsed = parseArgs(after, { ...wrapper, stopAtOperand: true });
    if (hasOption(parsed.options, wrapper.chdir ?? [])) changesDirectory = true;
    rest = [...splitWords(parsed.options, wrapper.split ?? []), ...parsed.rest.slice(wrapper.operands ?? 0)];
  }
  return { words: rest, changesDirectory };
}

// `env -S 'cmd args'`: the string is split into words that come before the rest. A string that is not literal
// gives no words.
function splitWords(options, names) {
  return options
    .filter((option) => names.includes(option.name) && option.value && !option.value.dynamic)
    .flatMap((option) => tokenize(option.value.value).filter((token) => token.type === 'word'));
}
