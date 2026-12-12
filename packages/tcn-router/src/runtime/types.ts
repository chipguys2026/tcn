import type { JSX } from '@opentui/react/jsx-runtime'
import type { PropsWithChildren } from 'react'

// Route modules are synchronous function components; suspension happens in render.
export type RouteComponent<Props = Record<never, never>> = (
  props: Props,
) => JSX.Element

export type RouteErrorProps = { error: Error; reset: () => void }

export type RouteLayer = {
  id: string
  layout?: RouteComponent<PropsWithChildren>
  error?: RouteComponent<RouteErrorProps>
  loading?: RouteComponent
  notFound?: RouteComponent
  template?: RouteComponent<PropsWithChildren>
}

export type RouteSegment = {
  kind: 'static' | 'dynamic' | 'catchAll' | 'optional'
  value: string
}

export type RouteDefinition = {
  path: string
  segments: readonly RouteSegment[]
  page(props: { params: Params; searchParams: URLSearchParams }): JSX.Element
  layers: readonly RouteLayer[]
}

export type RouteManifest = {
  root: RouteLayer
  routes: readonly RouteDefinition[]
}

export type Params = Readonly<Record<string, string | string[] | undefined>>
export type RouteRegistry = keyof TcnRoutes
export type Href = [RouteRegistry] extends [never]
  ? string
  : (RouteRegistry & string) | `${RouteRegistry & string}?${string}`

// Template literal completions alone allow a `${string}` to span slashes.
// Walk the original page pattern for literal arguments, one segment at a time.
type Matches<Path extends string, Pattern extends string> = Pattern extends
  | `[[...${string}]]`
  | `[...${string}]`
  ? Path extends ''
    ? Pattern extends `[[...${string}]]`
      ? true
      : false
    : Path extends `/${string}` | `${string}//${string}`
      ? false
      : true
  : Pattern extends `${infer Head}/${infer Tail}`
    ? Path extends `${infer Part}/${infer Rest}`
      ? Matches<Part, Head> extends true
        ? Matches<Rest, Tail>
        : false
      : Tail extends `[[...${string}]]`
        ? Matches<Path, Head>
        : false
    : Pattern extends `[${string}]`
      ? Path extends '' | `${string}/${string}`
        ? false
        : true
      : Path extends Pattern
        ? true
        : false

export type CheckedHref<T extends Href> = T &
  ([keyof TcnPages] extends [never]
    ? unknown
    : true extends Matches<
          T extends `${infer Path}?${string}` ? Path : T,
          keyof TcnPages & string
        >
      ? unknown
      : never)
declare global {
  interface TcnRoutes {}
  interface TcnPages {}
  type PageProps<Path extends keyof TcnPages> = {
    params: TcnPages[Path]
    searchParams: URLSearchParams
  }
}
