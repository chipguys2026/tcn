# Routing

The router uses a Zustand navigation store and a generated static manifest. Filesystem discovery runs in tooling, not at production runtime.

## Starter routes

| Path | Route module | Feature |
| --- | --- | --- |
| `/` | `app/page.tsx` | Home introduction |
| `/gallery` | `app/gallery/page.tsx` | All 51 component families |
| `/gallery/:name` | `app/gallery/[name]/page.tsx` | One family, e.g. `/gallery/button` |
| `/gallery/showcase` | `app/gallery/showcase/page.tsx` | Composed examples |
| `/gallery/icons` | `app/gallery/icons/page.tsx` | Searchable Nerd Fonts catalog |
| `/tweak` | `app/tweak/page.tsx` | Development parameter editor |

Static routes such as `showcase` take precedence over dynamic segments such as `[name]`.

## Add a route

Create `src/app/settings/page.tsx` and implement the screen directly:

```tsx
export default function SettingsPage() {
  return <text>Settings</text>
}
```

No separate `settings-page.tsx` is required. Extract meaningful business components and logic into `features/settings` as needed; see [feature development](features.md).

Use `[id]/page.tsx` for dynamic parameters. A `(group)` directory organizes routes without adding a URL segment. Use `[...slug]` for one or more segments and `[[...slug]]` for zero or more. Both capture arrays; an absent optional parameter is undefined. `_private` directories are ignored. Conflicting routes and repeated parameter names are rejected during generation.

## Navigate

```tsx
import { useRouter } from 'tcn-router/navigation'

import { Button } from '@/components/ui/button'

export function SettingsLink() {
  const { push } = useRouter()

  return <Button onPress={() => push('/settings')}>Settings</Button>
}
```

The router also exposes `replace`, `back` and `forward`. Use `useParams()` for dynamic parameters and `usePathname()` for the current path; import both from `tcn-router/navigation`.

Invoke navigation from handlers or effects. Global `push`, `replace`, `back` and `forward` actions are exported for non-component handlers.

## Layout, errors and loading

Ancestor `layout.tsx` files receive children and stay mounted while their branch is active. Pages remount on pathname changes. An `error.tsx` receives `{ error, reset }` using `RouteErrorProps`; failures in its own layout reach a parent boundary. The starter includes a root route error fallback and an outer renderer application boundary.

An optional `loading.tsx` is a Suspense fallback for render-time suspension. It does not automatically track async event handlers, effects or network requests. Those operations need their own state. Without a loading module, the corresponding Suspense fallback is null.

## Generation

Run `bun run routes:generate` manually or use `bun run dev` to regenerate when route files change. `bun run build` also generates the manifest. Do not edit `.tcn-router/routes.generated.ts` by hand.

## Typed navigation and lifecycle

Run `tcn typegen` after changing route files. Include `.tcn-router/**/*.ts` in TypeScript. A page can receive `PageProps<'/gallery/[name]'>` with `params.name` and `searchParams`. Use `useSearchParams().get('q')` inside nested components. `useRouter().push('/gallery/button')` appends history, `replace` changes the current entry and `refresh` remounts the page. Import default `Link` from `tcn-router/link` for `<Link href="/gallery">Gallery</Link>`.

Use `template.tsx` for a wrapper that remounts on navigation. During render call `redirect('/gallery')` to replace the current entry or `notFound()` to show the nearest `not-found.tsx`. Unmatched paths use the root fallback. Both helpers come from `tcn-router/navigation`.

For custom startup set `router.entry` in `tcn.json` to a project-relative TSX file. Import `routeManifest` from the generated module and pass it to `start({ manifest: routeManifest })`, or mount `<Router manifest={routeManifest} />` in your own OpenTUI root. Both APIs come from `tcn-router`.
