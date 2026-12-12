import {
  type BoxRenderable,
  MouseButton,
  RenderableEvents,
} from '@opentui/core'
import { useKeyboard, useRenderer } from '@opentui/react'
import {
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
} from 'react'
import { useRouter } from './context'
import type { CheckedHref, Href } from './types'

const groups = new WeakMap<object, Set<BoxRenderable>>()
// Optional scope protocol; plain OpenTUI applications use the link-only fallback.
type Scope = {
  register(node: BoxRenderable): () => void
  canFocus(): boolean
  announce(label: string): void
}
const focusKey = Symbol.for('tcn.focus-scope.v1')
const contexts = globalThis as typeof globalThis & {
  [focusKey]?: React.Context<Scope | null>
}
contexts[focusKey] ??= createContext<Scope | null>(null)
const FocusContext = contexts[focusKey]
export default function Link<T extends Href>({
  id,
  href,
  children,
  replace = false,
  autoFocus = false,
}: {
  id?: string
  href: CheckedHref<T>
  children: ReactNode
  replace?: boolean
  autoFocus?: boolean
}) {
  const router = useRouter()
  const scope = useContext(FocusContext)
  const renderer = useRenderer()
  const ref = useRef<BoxRenderable>(null)
  const follow = () =>
    replace ? router.replace<T>(href) : router.push<T>(href)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    if (scope) {
      const unregister = scope.register(node)
      const announce = () =>
        scope.announce(typeof children === 'string' ? children : href)
      node.on(RenderableEvents.FOCUSED, announce)
      if (autoFocus && scope.canFocus()) node.focus()
      return () => {
        node.off(RenderableEvents.FOCUSED, announce)
        unregister()
      }
    }
    const links = groups.get(renderer) ?? new Set<BoxRenderable>()
    groups.set(renderer, links)
    links.add(node)
    if (autoFocus) node.focus()
    return () => {
      links.delete(node)
    }
  }, [renderer, autoFocus, scope, children, href])
  useKeyboard((key) => {
    if (
      scope ||
      key.name !== 'tab' ||
      key.defaultPrevented ||
      key.eventType === 'release' ||
      key.ctrl ||
      key.meta
    )
      return
    const links = Array.from(groups.get(renderer) ?? [])
    if (links[0] !== ref.current) return
    const active = renderer.currentFocusedRenderable
    const i = active ? links.indexOf(active as BoxRenderable) : -1
    if (active && i < 0) return
    key.preventDefault()
    key.stopPropagation()
    const start = i < 0 && key.shift ? 0 : i
    links[(start + (key.shift ? -1 : 1) + links.length) % links.length]?.focus()
  })
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: OpenTUI focusable box handles both keyboard and mouse.
    <box
      id={id}
      ref={ref}
      focusable
      onKeyDown={(key) => {
        if (
          (key.name === 'return' || key.name === 'space') &&
          !key.repeated &&
          !key.ctrl &&
          !key.meta &&
          key.eventType !== 'release'
        ) {
          key.preventDefault()
          key.stopPropagation()
          follow()
        }
      }}
      onMouseUp={(event) => {
        if (
          event.button === MouseButton.LEFT &&
          !event.isDragging &&
          (!scope || scope.canFocus())
        )
          follow()
      }}
    >
      {typeof children === 'string' ? <text>{children}</text> : children}
    </box>
  )
}
