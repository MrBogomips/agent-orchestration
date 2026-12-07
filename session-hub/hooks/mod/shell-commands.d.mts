import type { Token } from './shell-words.mjs'

type Word = Extract<Token, { type: 'word' }>
type Option = { name: string; value?: Word }

export function commandName(word: Word): string

export function parseArgs(
  args: Word[],
  settings?: { values?: string[]; optional?: string[]; stopAtOperand?: boolean },
): { options: Option[]; operands: Word[]; rest: Word[] }

export function hasOption(options: Option[], names: string[]): boolean

export function stripPrefix(words: Word[]): { words: Word[]; changesDirectory: boolean }
