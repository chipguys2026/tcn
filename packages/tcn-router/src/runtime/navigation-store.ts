import { createStore } from 'zustand/vanilla'
import { normalizePath } from './matcher'
import type { CheckedHref, Href } from './types'

function location(href: string) {
  const i = href.indexOf('?')
  if (href.includes('#')) throw new Error('Hash fragments are unsupported')
  const pathname = normalizePath(i < 0 ? href : href.slice(0, i)),
    search = i < 0 ? '' : href.slice(i)
  return { pathname, search, href: pathname + search }
}
type NavigationState = {
  search: string
  revision: number
  refresh: () => void
  pathname: string
  entries: string[]
  cursor: number
  navigate: (path: string) => void
  replace: (path: string) => void
  back: () => void
  forward: () => void
}

export function createNavigationStore(initialPath = '/') {
  const initial = location(initialPath)
  return createStore<NavigationState>((set) => ({
    ...initial,
    revision: 0,
    refresh: () => set((s) => ({ revision: s.revision + 1 })),
    entries: [initial.href],
    cursor: 0,
    navigate: (path) => {
      const next = location(path)
      set((state) => {
        if (state.entries[state.cursor] === next.href) return state
        const entries = [
          ...state.entries.slice(0, state.cursor + 1),
          next.href,
        ].slice(-100)
        return { ...next, entries, cursor: entries.length - 1 }
      })
    },
    replace: (path) => {
      const next = location(path)
      set((state) => {
        if (state.entries[state.cursor] === next.href) return state
        const entries = [...state.entries]
        entries[state.cursor] = next.href
        return { ...next, entries }
      })
    },
    back: () =>
      set((state) => {
        if (state.cursor === 0) return state
        const cursor = state.cursor - 1
        return { cursor, ...location(state.entries[cursor] ?? '/') }
      }),
    forward: () =>
      set((state) => {
        if (state.cursor === state.entries.length - 1) return state
        const cursor = state.cursor + 1
        return { cursor, ...location(state.entries[cursor] ?? '/') }
      }),
  }))
}

export type NavigationStore = ReturnType<typeof createNavigationStore>
export const navigationStore = createNavigationStore()
export const navigate = (path: string) =>
  navigationStore.getState().navigate(path)
export const replace = <T extends Href>(path: CheckedHref<T>) =>
  navigationStore.getState().replace(path)
export const back = () => navigationStore.getState().back()
export const forward = () => navigationStore.getState().forward()

export const push = <T extends Href>(path: CheckedHref<T>) => navigate(path)
export const refresh = () => navigationStore.getState().refresh()
