import { createContext, useContext } from 'react'
import type { NavigationStore } from './navigation-store'
import type { CheckedHref, Href, Params } from './types'

type RouteContextValue = {
  pathname: string
  params: Params
  search?: string
  store: NavigationStore
}

export const RouteContext = createContext<RouteContextValue | null>(null)

function useRouteContext() {
  const context = useContext(RouteContext)
  if (!context) throw new Error('Router hooks must be used inside RouterView')
  return context
}

export const usePathname = () => useRouteContext().pathname
export function useParams<T extends Params = Params>() {
  return useRouteContext().params as T
}
export const useSearchParams = () =>
  new URLSearchParams(useRouteContext().search)
export class RouteSignal extends Error {
  constructor(readonly href?: string) {
    super(href ? 'Redirect' : 'Not found')
  }
}
export function redirect<T extends Href>(href: CheckedHref<T>): never {
  throw new RouteSignal(href)
}
export function notFound(): never {
  throw new RouteSignal()
}

export function useRouter() {
  const { store } = useRouteContext()
  const { navigate, replace, back, forward } = store.getState()
  return {
    navigate,
    push: <T extends Href>(path: CheckedHref<T>) => navigate(path),
    replace: <T extends Href>(path: CheckedHref<T>) => replace(path),
    back,
    forward,
    refresh: store.getState().refresh,
  }
}

export { back, forward, push, refresh, replace } from './navigation-store'
