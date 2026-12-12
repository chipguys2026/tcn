import { useRenderer } from '@opentui/react'
import type { JSX } from '@opentui/react/jsx-runtime'
import {
  type PropsWithChildren,
  Suspense,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react'
import { useStore } from 'zustand'

import { RouteContext } from './context'
import { matchRoute } from './matcher'
import { type NavigationStore, navigationStore } from './navigation-store'
import { RouteErrorBoundary } from './route-error-boundary'

import type { RouteLayer, RouteManifest } from './types'

function Layer({
  layer,
  pathname,
  children,
}: PropsWithChildren<{
  layer: RouteLayer
  pathname: string
}>) {
  const Loading = layer.loading
  let content = Loading ? (
    <Suspense fallback={<Loading />}>{children}</Suspense>
  ) : (
    children
  )
  const Template = layer.template
  if (Template) content = <Template key={pathname}>{content}</Template>
  if (layer.error || layer.notFound) {
    content = (
      <RouteErrorBoundary
        notFound={layer.notFound}
        fallback={layer.error}
        resetKey={pathname}
      >
        {content}
      </RouteErrorBoundary>
    )
  }
  const Layout = layer.layout
  return Layout ? <Layout>{content}</Layout> : content
}

function NotFound() {
  return <text>Page not found</text>
}

type RouterViewProps = { manifest: RouteManifest; store?: NavigationStore }
const restoreKey = Symbol.for('tcn.restore-focus.v1')

function useHistoryFocus(store: NavigationStore) {
  const renderer = useRenderer()
  const pending = useRef<string | undefined>(undefined)
  const cursor = useStore(store, (s) => s.cursor)
  useLayoutEffect(() => {
    // Capture the outgoing node before React unmounts the page. History
    // entries may repeat the same URL, so remember focus per cursor.
    let ids: (string | undefined)[] = []
    return store.subscribe((next, prev) => {
      if (next.entries === prev.entries) {
        if (next.cursor === prev.cursor) return
        ids[prev.cursor] = renderer.currentFocusedRenderable?.id
        pending.current = ids[next.cursor]
      } else {
        pending.current = undefined
        if (
          next.cursor > prev.cursor ||
          (next.entries[0] !== prev.entries[0] && prev.cursor > 0)
        ) {
          ids[prev.cursor] = renderer.currentFocusedRenderable?.id
          ids = ids.slice(0, prev.cursor + 1).slice(-next.cursor)
        } else ids[next.cursor] = undefined
      }
    })
  }, [store, renderer])
  useLayoutEffect(() => {
    if (cursor !== store.getState().cursor) return
    const id = pending.current
    pending.current = undefined
    const node = id ? renderer.root.findDescendantById(id) : undefined
    if (!node?.focusable || node.isDestroyed) return
    for (
      let current: typeof node | null = node;
      current;
      current = current.parent
    )
      if (!current.visible) return
    const target = node as typeof node & { [restoreKey]?: () => void }
    if (target[restoreKey]) target[restoreKey]()
    else node.focus()
  }, [renderer, cursor, store])
}

export function RouterView({
  manifest,
  store = navigationStore,
}: RouterViewProps) {
  useHistoryFocus(store)
  const pathname = useStore(store, (state) => state.pathname)
  const search = useStore(store, (s) => s.search)
  const revision = useStore(store, (s) => s.revision)
  const match = useMemo(
    () => matchRoute(pathname, manifest.routes),
    [pathname, manifest],
  )
  const context = useMemo(
    () => ({ pathname, search, params: match?.params ?? {}, store }),
    [pathname, search, match, store],
  )
  let content: JSX.Element

  if (match) {
    const Page = match.route.page
    content = (
      <Page
        key={`${pathname}:${revision}`}
        params={match.params}
        searchParams={new URLSearchParams(search)}
      />
    )
    for (const layer of [...match.route.layers].reverse()) {
      content = (
        <Layer
          key={layer.id}
          layer={layer}
          pathname={`${pathname}${search}:${revision}`}
        >
          {content}
        </Layer>
      )
    }
  } else {
    const Missing = manifest.root.notFound ?? NotFound
    content = <Missing key={pathname} />
  }

  return (
    <RouteContext value={context}>
      <Suspense fallback={null}>
        <Layer
          layer={{
            ...manifest.root,
            notFound: manifest.root.notFound ?? NotFound,
          }}
          pathname={`${pathname}${search}:${revision}`}
        >
          {content}
        </Layer>
      </Suspense>
    </RouteContext>
  )
}
