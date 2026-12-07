export type Role = Readonly<{
  kind: 'none' | 'child'
  master?: string
  masterRef?: string
  masterSessionId?: string
  scopeRoot?: string
  handoff?: string
  registry?: string
  raw?: string
}>

export function readRole(values: {
  role?: string
  master?: string
  masterRef?: string
  masterSessionId?: string
  scopeRoot?: string
  handoff?: string
  registry?: string
}): Role
