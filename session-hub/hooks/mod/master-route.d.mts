import type { Role } from './role.mjs'

export function recipientName(to: string | undefined): string

export function recipientRef(to: string | undefined): string | undefined

export function liveMaster(
  role: Role,
  live: ReadonlyArray<{ name?: string; ref?: string }> | undefined,
): { name: string; ref: string } | undefined

export function routeSend(input: {
  role: Role
  to?: string
  live?: ReadonlyArray<{ name?: string; ref?: string }>
}):
  | { deliver: true; toMaster?: undefined }
  | { deliver: true; toMaster: true; to?: string; sessionId?: string }
