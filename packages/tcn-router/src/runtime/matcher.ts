import type { RouteDefinition } from './types'

export function normalizePath(path: string): string {
  if (!path.startsWith('/') || /[?#\\]/.test(path)) {
    throw new Error(
      'A route must be an absolute pathname without query or hash',
    )
  }

  const normalized = path.replace(/\/+$/, '') || '/'
  if (normalized.includes('//')) {
    throw new Error('A route cannot contain empty path segments')
  }
  return normalized
}

export function matchRoute(
  pathname: string,
  routes: readonly RouteDefinition[],
) {
  let parts: string[]
  try {
    const normalized = normalizePath(pathname)
    parts =
      normalized === '/'
        ? []
        : normalized.slice(1).split('/').map(decodeURIComponent)
  } catch {
    return null
  }

  if (
    parts.some((part) => /[/\\]/.test(part) || part === '.' || part === '..')
  ) {
    return null
  }

  // The generator orders routes by segment specificity: static before dynamic.
  for (const route of routes) {
    const last = route.segments.at(-1)?.kind
    const min = route.segments.length - (last === 'optional' ? 1 : 0)
    if (
      parts.length < min ||
      (parts.length > min && last !== 'catchAll' && last !== 'optional')
    )
      continue
    const params: Record<string, string | string[]> = Object.create(null)
    const matched = route.segments.every((segment, index) => {
      const part = parts[index]
      if (segment.kind === 'catchAll' || segment.kind === 'optional') {
        if (part !== undefined) params[segment.value] = parts.slice(index)
        return true
      }
      if (part === undefined) return false
      if (segment.kind === 'static') return part === segment.value
      params[segment.value] = part
      return true
    })
    if (matched) return { route, params }
  }

  return null
}
