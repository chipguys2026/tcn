# Migrate from TCN 0.3.0 to 0.4.0

`tcn migrate` converts configuration. `tcn add` updates managed source. Neither command rewrites application screens, demos or tests. You must update callers when an API changes. If `tcn.json` is already v2, start at [step 2](#2-update-installed-source-incrementally).

Start from a recoverable copy of application source, `tcn.json`, `.tcn/`, dependencies and lockfile. Record the existing typecheck and test results. Install the target [CLI archive](installation.md) and confirm `tcn --version`. Run commands from the application root.

## 1. Convert metadata independently

```sh
tcn migrate --dry-run
tcn migrate
tcn diff
```

Migration writes v2 configuration and its schema. It does not move files, replace application scripts, adopt new baselines or enable routing. For example, `src/components/ui` and `src/lib/ui` with matching `@/components/ui` and `@/lib/ui` become root `src`, alias `@` and two root-relative paths. Independent aliases without a shared mapping can stay on v1.

## 2. Update installed source incrementally

Review `tcn diff button`, then `tcn add button --dry-run`. Merge conflicting local changes before updating. Apply `tcn add` to the affected families together. Use `tcn add --all` only if you want all 51 component families. Keep retired helpers while older imports still reference them. Check custom palette edits before applying a preset. Install the project skill with `tcn skills add` if desired.

### Icon props

Version 0.4.0 removes the 18 string aliases. Before replacing `lib/ui/icons.ts`, search application code, demos, tests and locally maintained components for `icon="..."`, `icons.*`, `pillCaps`, `IconValue`, `IconName` and `resolveIcon`. Update controls sharing the helper together. The CLI does not rewrite your application code.

Run `tcn add icons/fa` if the Font Awesome set is missing. Replace `<Button icon="save">` and `icons.save` with the typed glyph. Adjust imports for your alias:

```tsx
import { Button } from '@/components/ui/button'
import type { IconGlyph } from '@/lib/ui/icons'
import { fa } from '@/lib/ui/nerd-fonts/sets/fa'

export function SaveAction({ icon = fa.save }: { icon?: IconGlyph }) {
  return <Button icon={icon}>Save</Button>
}
```

Replace `IconValue` or `IconName` on glyph props with `IconGlyph`. Render `<text>{icon}</text>` directly instead of calling `resolveIcon(icon)`. If data contains action names, map the supported actions to glyphs in your application rather than casting strings to `IconGlyph`.

| Previous names | Font Awesome properties, in order |
| --- | --- |
| `plus`, `search`, `check`, `minus`, `save`, `trash`, `refresh`, `folder` | Same name on `fa` |
| `close`, `info`, `error`, `settings`, `menu` | `xmark`, `circle_info`, `times_circle`, `gear`, `bars` |
| `arrowRight`, `arrowsHorizontal`, `arrowsVertical` | `arrow_right`, `arrows_left_right`, `arrows_up_down` |
| `chevronDown`, `chevronUp` | `chevron_down`, `chevron_up` |

For custom pill surfaces install `tcn add icons/ple` and use `ple.left_half_circle_thick` and `ple.right_half_circle_thick` from `@/lib/ui/nerd-fonts/sets/ple`.

In a 0.3.0 starter, check `src/components/shared/`, Gallery examples, retained helpers such as `src/lib/ui/floating.tsx`, and `tests/components/`. Replace assertions about the 18 aliases with assertions that rendered output contains the expected glyph, for example `expect(frame).toContain(fa.save)`. A missing export or a string rejected by `IconGlyph` usually identifies a caller that still needs updating.

### Scroll area sizing

An unsized `ScrollArea` now fills remaining space in a bounded column. To retain the old fixed geometry, set `height={8} flexShrink={0}`.

Run `bun run typecheck` and `bun run test` in the starter, or the equivalent host checks. Verify scrolling after resizing. UI-only projects can stop here.

## 3. Replace a legacy starter router

Install `tcn-router` as a runtime dependency and `tcn` as a development dependency using matching release archive URLs. Keep the previous entry available until the new one builds.

1. Set `router` to `{ "enabled": true, "appDir": "app" }` in `tcn.json`. Ignore `.tcn-router/` and include `.tcn-router/**/*.ts` in TypeScript alongside existing source and tests.
2. Change imports of `useRouter`, `useParams` and `usePathname` from `@/router/index` to `tcn-router/navigation`. Import `RouteErrorProps`, `Router` and `start` from `tcn-router`. Update test imports too. Use the generated `routeManifest` instead of the old local manifest.
3. Map `dev`, `build`, `start` and `routes:generate` to `tcn dev`, `tcn build`, `tcn start` and `tcn typegen`. Run generation before typechecking. Preserve renderer customizations in a project-relative `router.entry`, or use the generated entry.
4. Run `bun run routes:generate`, typecheck, tests and `bun run build`. Check initial navigation, Back, errors and focus in `bun run start`. Search for remaining references before retiring `src/router`, the previous `src/main.tsx` and local tooling. Keep custom code until its behavior has a replacement.

For an embedded host check both TypeScript projects as described in [configuration](configuration.md#embedded-typescript). If an upgrade must be rolled back, restore source, metadata, package versions and lockfile together, then reinstall from the restored lockfile.
