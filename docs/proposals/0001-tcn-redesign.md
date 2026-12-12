# TCN — Architecture Redesign Proposal

**Proposal version:** 1.0<br>
**Status:** Approved<br>
**Scope:** Repository architecture, CLI, router, UI, starter, themes, AI skills and distribution.

---

# 1. Vision

TCN will provide a development environment for terminal applications built with **React + OpenTUI + Bun**, combining the strengths of shadcn/ui and Next.js.

| Inspiration | Application in TCN |
|---|---|
| shadcn/ui | Source-owned components, registry, CLI |
| Next.js App Router | File-based routing, layouts, convention over configuration |
| Next.js CLI | Unified development commands |
| shadcn/create | Import colors using preset codes |
| Feature-based architecture | Organize source by business capability |
| Agent Skills | Help AI agents understand and follow application conventions |

### Core principles

- Simple by default, flexible when needed.
- Users own their component source code.
- Maintain a single source of truth for each component.
- Provide one unified CLI.
- Distribute the router as an independent package.
- Support both standalone TUIs and TUIs embedded in larger projects.
- Minimize runtime dependencies.
- Reuse code where practical and avoid unnecessary abstractions.
- Make TCN usable without publishing to npm.

---

# 2. Architecture overview

```text
                         TCN
                          │
             ┌────────────┴────────────┐
             │                         │
          tcn CLI                  tcn-router
             │                         │
     ┌───────┼────────┐          ┌─────┼──────┐
     │       │        │          │     │      │
 Registry  Theme    Skills    Runtime Compiler Tooling
     │       │        │          │     │      │
     └───────┴────────┴──────────┴─────┴──────┘
                          │
                    Application
                          │
                  React + OpenTUI
                          │
                         Bun
```

| Component | Responsibility | Distribution |
|---|---|---|
| `tcn` | Unified CLI | Package |
| `tcn-router` | Routing and application framework | Package |
| UI components | Component source code | Registry |
| UI foundations | Shared UI source code | Registry |
| Starter | Application template | CLI |
| TCN Skill | Framework guidance for AI agents | CLI |
| Theme importer | Convert shadcn presets | CLI |

---

# 3. Repository structure

Convert the existing repository into a **Bun monorepo**.

```text
tcn/
├── .github/
│   ├── workflows/
│   └── main-ruleset.json
│
├── packages/
│   ├── tcn/
│   │   ├── src/
│   │   │   ├── commands/
│   │   │   │   ├── init.ts
│   │   │   │   ├── add.ts
│   │   │   │   ├── remove.ts
│   │   │   │   ├── list.ts
│   │   │   │   ├── diff.ts
│   │   │   │   ├── dev.ts
│   │   │   │   ├── build.ts
│   │   │   │   ├── start.ts
│   │   │   │   ├── typegen.ts
│   │   │   │   ├── theme.ts
│   │   │   │   └── skills.ts
│   │   │   ├── registry/
│   │   │   ├── config/
│   │   │   ├── theme/
│   │   │   ├── skills/
│   │   │   ├── utils/
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── schemas/
│   │   ├── tests/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── README.md
│   │
│   └── tcn-router/
│       ├── src/
│       │   ├── runtime/
│       │   ├── compiler/
│       │   ├── tooling/
│       │   ├── types.ts
│       │   └── index.ts
│       ├── tests/
│       ├── package.json
│       ├── tsconfig.json
│       └── README.md
│
├── templates/
│   └── starter/
│       ├── src/
│       ├── tests/
│       ├── docs/
│       ├── package.json
│       ├── bun.lock
│       ├── tsconfig.json
│       ├── biome.json
│       ├── AGENTS.md
│       └── README.md
│
├── registry/
│   ├── nerd-fonts/
│   ├── index.json
│   └── README.md
│
├── skills/
│   └── tcn/
│       ├── SKILL.md
│       └── references/
│
├── scripts/
│   ├── build-registry.ts
│   ├── generate-icons.ts
│   ├── check-version.ts
│   ├── pack.ts
│   ├── smoke.ts
│   └── release.ts
│
├── docs/
├── package.json
├── bun.lock
├── tsconfig.json
├── biome.json
├── AGENTS.md
├── CONTRIBUTING.md
├── CHANGELOG.md
├── LICENSE
└── README.md
```

This tree is a guide. Create modules and directories only when they have a concrete responsibility.

## 3.1. Technology stack

| Area | Technology |
|---|---|
| Monorepo | Bun Workspaces |
| Package manager | Bun |
| Application runtime | Bun |
| CLI runtime | Node.js 22+ |
| UI | React + OpenTUI |
| Language | TypeScript strict |
| State management | Zustand + React Context |
| Lint & format | Biome |
| Testing | Bun Test + OpenTUI headless |
| Distribution | GitHub Releases |
| Package format | npm-compatible tarball |

The root `package.json` defines a private workspace:

```json
{
  "name": "tcn-monorepo",
  "private": true,
  "workspaces": [
    "packages/*"
  ]
}
```

The starter manages its own dependencies so it can run outside the monorepo.

---

# 4. Package `tcn` — Unified CLI

## 4.1. Commands

### Application

```bash
tcn init
tcn dev
tcn build
tcn start
tcn typegen
```

### Components

```bash
tcn list
tcn add button
tcn add input dialog
tcn add --all
tcn remove button
tcn diff
```

### Theme

```bash
tcn theme apply --preset <hash>
```

### AI Skills

```bash
tcn skills add
tcn skills update
tcn skills remove
```

## 4.2. Responsibilities

- Initialize projects.
- Integrate with existing projects.
- Manage configuration.
- Install and manage component source.
- Resolve dependencies.
- Manage theme presets.
- Manage AI skills.
- Coordinate development commands.
- Check router version compatibility.

## 4.3. Implementation principles

- Expose one primary executable: `tcn`.
- Users should not have to remember separate commands for each package.
- Keep component management compatible with Node.js.
- Run application tooling with Bun.
- Use the version of `tcn-router` installed in the user's project.
- Preserve existing file safeguards and source ownership rules.

---

# 5. Flexible Project Layout

TCN must support two use cases from the outset.

## 5.1. Standalone application

```bash
tcn init my-app
```

```text
my-app/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   └── lib/
├── package.json
└── tcn.json
```

TCN provides a complete application and manages the default development tooling.

## 5.2. Embedded application

```bash
tcn init --root src/tui
```

For example, a project with several capabilities might look like this:

```text
my-project/
├── src/
│   ├── api/
│   ├── cli/
│   ├── workers/
│   ├── tui/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── stores/
│   │   ├── types/
│   │   └── utils/
│   └── index.ts
├── package.json
├── tsconfig.json
└── tcn.json
```

TCN manages only the TUI portion of the project.

### Custom alias

```bash
tcn init --root src/tui --alias @tui
```

```tsx
import { Button } from '@tui/components/ui/button'
import { useTheme } from '@tui/lib/ui/theme/use-theme'

import { getUsers } from '@/api/users'
```

### Application scripts

```json
{
  "scripts": {
    "dev": "bun src/index.ts",
    "dev:tui": "tcn dev",
    "build:tui": "tcn build",
    "start:tui": "tcn start"
  }
}
```

### Requirements

- Avoid hardcoding `src/` in project tooling.
- Detect project configuration automatically.
- Preserve existing dependencies and scripts.
- Never overwrite host application source without explicit permission.
- Support custom aliases and build output directories.
- Allow projects to use UI components without the router.

---

# 6. Configuration — `tcn.json` v2

Use `tcn.json` as the shared configuration source for the CLI, registry, router tooling and AI skill.

### Default configuration

```json
{
  "version": 2,
  "root": "src",
  "alias": "@"
}
```

### Full configuration

```json
{
  "version": 2,
  "root": "src/tui",
  "alias": "@tui",
  "registry": "bundled",
  "packageManager": "bun",
  "paths": {
    "ui": "components/ui",
    "lib": "lib/ui"
  },
  "router": {
    "enabled": true,
    "appDir": "app"
  },
  "theme": {
    "preset": "b27GcrRo"
  },
  "build": {
    "outDir": "dist/tui"
  }
}
```

| Setting | Default | Purpose |
|---|---|---|
| `root` | `src` | TCN source directory |
| `alias` | `@` | Import alias for the source root |
| `registry` | `bundled` | Component source |
| `packageManager` | `bun` | Package manager |
| `paths.ui` | `components/ui` | UI component directory |
| `paths.lib` | `lib/ui` | UI foundations directory |
| `router.enabled` | `true` | Enable routing |
| `router.appDir` | `app` | Route directory |
| `theme.preset` | `b27GcrRo` | Shadcn preset code |
| `build.outDir` | `dist` | Production output |

Resolve UI, library and application paths relative to `root`. Resolve build output relative to the project root. Embedded mode defaults to a separate output directory to avoid collisions.

### Configuration migration

- Document how to migrate `tcn.json` v1 to v2 and how to handle independent aliases.
- Provide an updated JSON Schema.
- Document the migration process.
- Validate paths and aliases before writing files.
- Allow users to omit settings that use default values.
- Render the UI without reading `tcn.json` at runtime.

---

# 7. Package `tcn-router`

This independent terminal application framework follows the conventions of the Next.js App Router.

## 7.1. Structure

```text
packages/tcn-router/
├── src/
│   ├── runtime/
│   │   ├── router.tsx
│   │   ├── context.tsx
│   │   ├── matcher.ts
│   │   ├── history.ts
│   │   ├── navigation.ts
│   │   ├── link.tsx
│   │   └── error-boundary.tsx
│   ├── compiler/
│   │   ├── discover.ts
│   │   ├── manifest.ts
│   │   └── typegen.ts
│   ├── tooling/
│   │   ├── dev.ts
│   │   ├── build.ts
│   │   └── start.ts
│   ├── types.ts
│   └── index.ts
├── tests/
├── package.json
└── README.md
```

## 7.2. File-based routing

```text
src/app/
├── layout.tsx
├── page.tsx
├── loading.tsx
├── error.tsx
├── not-found.tsx
│
├── (dashboard)/
│   ├── layout.tsx
│   ├── users/
│   │   ├── page.tsx
│   │   ├── new/
│   │   │   └── page.tsx
│   │   └── [id]/
│   │       ├── page.tsx
│   │       └── edit/
│   │           └── page.tsx
│   └── settings/
│       └── page.tsx
│
└── (auth)/
    └── login/
        └── page.tsx
```

### File conventions

| Convention | Purpose |
|---|---|
| `page.tsx` | Route screen |
| `layout.tsx` | Persistent layout |
| `template.tsx` | Layout that remounts on navigation |
| `loading.tsx` | Suspense fallback |
| `error.tsx` | Route error boundary |
| `not-found.tsx` | Not found fallback |
| `[id]` | Dynamic parameter |
| `[...slug]` | Catch-all routes |
| `[[...slug]]` | Optional catch-all |
| `(group)` | Route group |
| `_private` | Directory excluded from routing |

## 7.3. Public API

```tsx
import Link from 'tcn-router/link'

import {
  useRouter,
  useParams,
  usePathname,
  useSearchParams,
  redirect,
  notFound,
} from 'tcn-router/navigation'
```

### Navigation

```tsx
const router = useRouter()

router.push('/users')
router.replace('/login')
router.back()
router.forward()
router.refresh()
```

### Dynamic routes

```tsx
import { useParams } from 'tcn-router/navigation'

export default function UserPage() {
  const { id } = useParams<{ id: string }>()

  return <text>User: {id}</text>
}
```

### Link

```tsx
<Link href="/users">Users</Link>
```

### Root layout

```tsx
import type { ReactNode } from 'react'

export default function RootLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <box flexDirection="column" width="100%" height="100%">
      <text>My Application</text>
      {children}
    </box>
  )
}
```

## 7.4. Typed routes

Generate TypeScript definitions automatically from the filesystem.

```tsx
router.push('/settings')    // Valid
router.push('/users/123')   // Valid
router.push('/settigns')    // Type error
```

Target capabilities:

- Route autocompletion.
- Typed dynamic parameters.
- Typed `Link`.
- Typed page props.
- Type errors for paths that do not exist.

## 7.5. Programmatic API

Applications can start the TUI programmatically.

```tsx
import { start } from 'tcn-router'

if (process.argv.includes('--tui')) {
  await start({
    root: './src/tui',
  })
}
```

Applications can also manage their own renderer using `Router` and the generated manifest.

## 7.6. Developer experience

- Automatic route discovery.
- Automatic type generation.
- Route conflict detection.
- Development watcher.
- Production build.
- Default renderer lifecycle.
- Custom entry point.
- Navigation history.
- Search parameters.
- Deep links at startup.
- Focus restoration integration.
- Keyboard-accessible navigation.

## 7.7. Generated files

```text
.tcn-router/
├── entry.generated.tsx
├── routes.generated.ts
└── types/
```

- Generated automatically.
- Gitignored.
- Stored outside `src/`.
- Production uses the compiled manifest.
- The production runtime does not scan the filesystem for routes.

## 7.8. Dependencies

| Dependency | Type |
|---|---|
| React | Peer dependency |
| OpenTUI | Peer dependency |
| Zustand | Dependency |

The router has no dependency on the TCN CLI, UI components or starter theme.

---

# 8. Starter — Standard application structure

```text
my-app/
├── .agents/
│   └── skills/
│       └── tcn/
├── .tcn/
│   ├── manifest.json
│   └── schema.json
├── .tcn-router/
│
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── loading.tsx
│   │   ├── error.tsx
│   │   ├── not-found.tsx
│   │   ├── gallery/
│   │   └── tweak/
│   │
│   ├── components/
│   │   ├── ui/
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── checkbox.tsx
│   │   │   ├── dialog.tsx
│   │   │   └── ...
│   │   ├── error-boundary.tsx
│   │   └── ...
│   │
│   ├── features/
│   │   ├── gallery/
│   │   └── tweak/
│   │
│   ├── api/
│   ├── hooks/
│   ├── lib/
│   │   └── ui/
│   ├── schemas/
│   ├── stores/
│   ├── types/
│   └── utils/
│
├── tests/
├── docs/
├── package.json
├── bun.lock
├── tsconfig.json
├── biome.json
├── tcn.json
├── AGENTS.md
└── README.md
```

Create optional directories only when they contain code.

## 8.1. Directory conventions

| Directory | Responsibility |
|---|---|
| `app/` | Route screens, layout, navigation composition |
| `components/ui/` | Source-owned TCN components |
| `components/*.tsx` | Shared application components |
| `features/` | Business logic grouped by feature |
| `api/` | API clients and data access |
| `hooks/` | React hooks |
| `lib/` | Integrations and supporting systems |
| `schemas/` | Runtime validation |
| `stores/` | Zustand stores |
| `types/` | Type definitions |
| `utils/` | Pure functions |

**Remove `components/shared/` entirely.**

## 8.2. Removing boilerplate

The default starter no longer needs to maintain these files:

```text
src/main.tsx
src/router/
scripts/dev.ts
scripts/build.ts
scripts/generate-routes.ts
```

These responsibilities move to `tcn-router`.

Users can focus on `app/`, `components/` and `features/`.

---

# 9. Feature-based Architecture

Each feature follows **the same code organization conventions as `src/`**.

Example:

```text
src/features/users/
├── api/
│   ├── user.api.ts
│   └── user.queries.ts
├── components/
│   ├── user-table.tsx
│   ├── user-form.tsx
│   └── user-editor.tsx
├── hooks/
│   └── use-users.ts
├── lib/
│   └── user-importer.ts
├── schemas/
│   └── user.schema.ts
├── stores/
│   └── user.store.ts
├── types/
│   └── user.type.ts
└── utils/
    └── format-user.ts
```

Corresponding route:

```text
src/app/users/
├── page.tsx
├── new/
│   └── page.tsx
└── [id]/
    ├── page.tsx
    └── edit/
        └── page.tsx
```

### Rules

- Implement route screens directly in `page.tsx`.
- Avoid creating a separate `users-page.tsx` just to forward the route.
- Features must not import routes.
- Shared code must not import features.
- Limit access to other features’ internal implementations.
- Keep business logic specific to one feature inside that feature.
- Promote an abstraction to `src/` when multiple features genuinely share it.
- Do not create empty directories.
- Features need only the directories they use.

---

# 10. UI Components

## 10.1. Single source of truth

The two canonical source locations are:

```text
templates/starter/src/components/ui/
templates/starter/src/lib/ui/
```

- Do not create `packages/ui`.
- Do not maintain a separate copy of component source in the registry.
- Use the original UI implementations in Gallery and Tweak.
- Retain all 51 existing component families.
- Preserve Nerd Fonts sets and upstream notices.
- Use typed Nerd Fonts glyphs directly. Do not maintain a separate map of legacy icon names.
- Let `ScrollArea` fill the available space in a bounded column by default. Support explicit dimensions, min/max constraints and flex sizing.
- Users can edit the source after installation.

## 10.2. Simplifying `lib/ui`

Proposed structure:

```text
src/lib/ui/
├── focus/
│   ├── coordinator.ts
│   ├── focus-scope.tsx
│   ├── focus-ring.ts
│   ├── use-focusable.ts
│   └── roving-group.tsx
│
├── overlay/
│   ├── overlay.tsx
│   ├── placement.ts
│   ├── sizing.ts
│   ├── backdrop.ts
│   ├── floating.tsx
│   └── menu.tsx
│
├── theme/
│   ├── colors.ts
│   ├── context.ts
│   ├── provider.tsx
│   ├── types.ts
│   └── use-theme.ts
│
├── nerd-fonts/
│   ├── sets/
│   └── index.ts
│
├── create-context.ts
├── editor-group.ts
├── icons.ts
├── parts.tsx
├── pill.tsx
├── pressable.tsx
├── selection.ts
├── styles.ts
├── style-review.tsx
├── use-box-size.ts
├── use-controllable.ts
├── use-press.ts
└── ...
```

Determine the final set of files based on the needs identified during refactoring.

## 10.3. Reusing logic

| Component | Logic to consolidate or standardize |
|---|---|
| Button, Checkbox, Pressable | Activation, focus, blur |
| Input, Textarea | Editor behavior, read-only, paste, focus surface |
| InputGroup | Editor composition |
| Accordion, ToggleGroup | Single/multiple selection |
| Dialog, AlertDialog, Sheet, Popover | Floating engine |
| DropdownMenu, ContextMenu, Menubar | Menu engine |
| Tabs, RadioGroup, ToggleGroup | Roving navigation |
| Badge, Kbd | Pill geometry |
| Chart, Resizable | Review where component-specific helpers belong |
| UI components in general | Eliminate duplicate style calculations |
| Tweak | Reduce coupling to the UI runtime |

### Implementation principles

- Share behavior that is genuinely common.
- Keep specialized logic close to the component that owns it.
- Avoid forcing different behaviors into a single abstraction.
- Avoid wrappers that merely rename props.
- Avoid a single oversized `utils.ts`.
- Do not create a separate style file for every component.
- Document breaking API and behavior changes with examples for existing applications.
- Prioritize maintainability over reducing the file count.

---

# 11. State management

Use Zustand by default for shared reactive state.

## 11.1. Conventions

| Use case | Solution |
|---|---|
| Local state | `useState`, `useReducer` |
| Scoped values | React Context |
| Shared reactive state | Zustand |
| Complex scoped reactive state | Context + Zustand |
| Server state | Query library when needed |

## 11.2. Application

| Capability | State management |
|---|---|
| ThemeProvider | Context |
| FocusScope | Context |
| Dialog, InputGroup | Context + local state |
| Button hover, pressed | Local state |
| Input value | Local state |
| Router navigation | Zustand |
| Router history | Zustand |
| User session | Zustand |
| Global settings | Zustand |
| Tweak editor | Zustand |
| Shared feature state | Zustand |
| Large, frequently updated lists | Zustand when there is a measurable benefit |

## 11.3. Optimization principles

Select only the state the component needs:

```tsx
const selected = useListStore(
  (state) => state.selectedId === id
)
```

Avoid subscribing to the entire store:

```tsx
const state = useListStore()
```

- Avoid one oversized global store.
- Keep component-local state local.
- Do not duplicate the query cache.
- Keep feature stores in `features/<name>/stores/`.
- Keep application-wide stores in `src/stores/`.
- Use Context for values scoped to nested subtrees.

---

# 12. Theme System — Shadcn Preset Integration

Keep the theme workflow simple by accepting **shadcn preset codes only**.

## 12.1. Commands

During initialization:

```bash
tcn init my-app --preset <hash>
```

To change colors:

```bash
tcn theme apply --preset <hash>
```

In embedded mode:

```bash
tcn init --root src/tui --alias @tui --preset <hash>
```

When `init` receives no preset, use the default shadcn preset, `b27GcrRo`.

## 12.2. Processing pipeline

```text
Shadcn preset code
        │
        ▼
Validate & decode
        │
        ▼
Resolve shadcn color tokens
        │
        ▼
Convert OKLCH → sRGB
        │
        ▼
Normalize HEX / HEX Alpha
        │
        ▼
Write theme/colors.ts
```

## 12.3. Generated source (illustrative palette)

```ts
// src/lib/ui/theme/colors.ts

export const colors = {
  light: {
    background: '#FFFFFF',
    foreground: '#18181B',
    primary: '#8B5CF6',
    primaryForeground: '#FFFFFF',
    // ...
  },
  dark: {
    background: '#09090B',
    foreground: '#FAFAFA',
    primary: '#A78BFA',
    primaryForeground: '#18181B',
    border: '#FFFFFF1A',
    // ...
  },
} as const
```

### Separation of responsibilities

| File | Responsibility |
|---|---|
| `theme/colors.ts` | Light and dark palettes |
| `theme/types.ts` | Theme token types |
| `theme/provider.tsx` | Theme provider |
| `theme/use-theme.ts` | Theme hook |
| `styles.ts` | Component defaults and style functions |

Keep `styles.ts` as the central source of visual defaults. It may re-export the palette for compatibility with earlier APIs.

## 12.4. Technical requirements

- Support verified shadcn V1 and V2 preset codes.
- Resolve color fields including the base color, theme and chart color.
- Map all 31 current tokens for each mode when the data permits.
- Preserve alpha values.
- Handle colors outside the sRGB gamut.
- Convert colors in the CLI.
- Do not parse OKLCH at runtime.
- Keep shadcn out of application dependencies.
- Preserve component defaults when applying a preset.
- Store preset metadata in `tcn.json`.
- Protect manual edits to palette source.
- Respect custom roots and aliases.
- Report clear errors for invalid or unsupported presets.

Prefer bundling versioned palette data so supported presets can be processed offline.

### Out of scope

- Import CSS.
- Import file.
- Import URL.
- Theme manager.
- Theme preview command.
- Theme export.
- Theme sync.
- Theme reset.

Keep only the two agreed-upon commands.

---

# 13. Registry

Retain the bundled registry and improve the existing compiler.

```text
templates/starter/src/
        │
        ├── components/ui/
        └── lib/ui/
                │
                ▼
        Registry compiler
                │
                ├── Analyze imports
                ├── Resolve dependencies
                ├── Resolve ownership
                ├── Generate hashes
                └── Generate revisions
                │
                ▼
        registry/index.json
                │
                ▼
        packages/tcn/dist/registry.json
                │
                ▼
        tcn add button
                │
                ▼
        User application
```

## 13.1. Improvements

- Separate registry compilation from the CLI build.
- Discover components and their dependencies automatically.
- Distinguish public components from internal helpers.
- Allow one component to own multiple internal files.
- Support custom source roots.
- Support custom aliases.
- Support customized theme palettes.
- Preserve offline operation with the bundled registry.

## 13.2. Preserving existing safeguards

- Local-edit protection.
- Shared file ownership.
- Dependency graph.
- File hash.
- Revision tracking.
- Import transformation.
- Path validation.
- File transaction.
- Rollback.
- `diff` and `remove`.

Before reorganizing `lib/ui`, define a migration strategy for internal IDs and legacy paths.

---

# 14. Official AI Skill

Maintain the skill in a central location in the repository:

```text
skills/tcn/
├── SKILL.md
└── references/
    ├── architecture.md
    ├── configuration.md
    ├── routing.md
    ├── components.md
    ├── features.md
    ├── state-management.md
    ├── styling.md
    ├── interaction.md
    ├── testing.md
    └── cli.md
```

## 14.1. Automatic installation

```bash
tcn init my-app
```

Result:

```text
my-app/
├── .agents/
│   └── skills/
│       └── tcn/
│           ├── SKILL.md
│           └── references/
├── src/
├── AGENTS.md
└── tcn.json
```

Install the skill at the project root even when the source root is `src/tui`.

Allow users to opt out:

```bash
tcn init my-app --no-skills
```

## 14.2. Skill content

- Standard TCN project structure.
- Reading `tcn.json` before creating source files.
- Detecting custom roots and aliases.
- File-based routing.
- Feature architecture.
- Component catalog.
- Using existing components.
- Adding components through the CLI.
- State management conventions.
- Themes and shadcn presets.
- Keyboard, mouse, focus and overlays.
- TUI-specific constraints.
- Headless testing.
- Anti-patterns to avoid.

## 14.3. How the skill differs from `AGENTS.md`

| `AGENTS.md` | `SKILL.md` |
|---|---|
| Project-specific rules | Framework knowledge |
| Project commands | Patterns and conventions |
| Coding rules | Implementation guidance |
| Project workflow | APIs and references |
| Customizable | Versioned and updatable |

## 14.4. Lifecycle management

```bash
tcn skills add
tcn skills update
tcn skills remove
```

- Track the installed version.
- Protect local edits.
- Do not overwrite other user-installed skills.
- Keep skill content in sync with the framework version.

---

# 15. Gallery and Tweak

Keep both tools in the starter.

## Gallery

- Catalog all UI components.
- Interactive examples.
- Composed examples.
- Nerd Fonts browser.
- Check themes and interactions.

## Tweak

- Preview component.
- Adjust style parameters.
- Undo/redo.
- Save drafts and export changes.
- Use the actual component implementations.

### Principles

- Gallery and Tweak must be independently removable.
- Neither tool may depend on the other’s internal implementation.
- Do not reintroduce `components/shared/`.
- Place shared demos in clearly named modules directly under `components/`.
- The UI runtime must not depend on Gallery or Tweak.
- Design data must not automatically become runtime configuration.

---

# 16. Developer Experience

## 16.1. Creating an application

```bash
tcn init my-app --preset <hash>
```

```bash
cd my-app
bun run dev
```

## 16.2. Adding components

```bash
tcn add button input dialog
```

## 16.3. Adding a screen

```tsx
// src/app/settings/page.tsx

import { Button } from '@/components/ui/button'
import { useRouter } from 'tcn-router/navigation'

export default function SettingsPage() {
  const router = useRouter()

  return (
    <box flexDirection="column">
      <text>Settings</text>

      <Button onPress={() => router.back()}>
        Back
      </Button>
    </box>
  )
}
```

No manual route registration is required.

## 16.4. Changing the theme

```bash
tcn theme apply --preset <hash>
```

## 16.5. Application scripts

```json
{
  "scripts": {
    "dev": "tcn dev",
    "build": "tcn build",
    "start": "tcn start",
    "typecheck": "tcn typegen && tsc --noEmit",
    "lint": "biome check .",
    "format": "biome check --write .",
    "test": "tcn typegen && bun test",
    "check": "bun run typecheck && bun run lint && bun run test"
  }
}
```

## 16.6. Application dependencies

| Package | Type |
|---|---|
| `react` | dependency |
| `@opentui/core` | dependency |
| `@opentui/react` | dependency |
| `tcn-router` | dependency |
| `zustand` | dependency |
| `tcn` | devDependency |
| `typescript` | devDependency |
| `@types/react` | devDependency |
| `@types/bun` | devDependency |
| `@biomejs/biome` | devDependency |

Production environments with only runtime dependencies installed can run the bundle directly:

```bash
bun dist/main.js
```

---

# 17. Distribution without npm publication

Use **GitHub Releases and npm-compatible tarballs** as the primary distribution channel.

## 17.1. Release artifacts

```text
GitHub Releases
└── vX.Y.Z/
    ├── tcn-X.Y.Z.tgz
    ├── tcn-router-X.Y.Z.tgz
    ├── SHA256SUMS
    └── release.json
```

## 17.2. Installation

Example release URL:

```bash
bun add -g https://github.com/chipguys2026/tcn/releases/download/v1.0.0/tcn-1.0.0.tgz
```

Then run:

```bash
tcn init my-app
```

The CLI automatically configures dependency URLs for the selected release.

## 17.3. Versioning

- Initially keep `tcn` and `tcn-router` versions in sync.
- Allow each package to be installed independently.
- Bundle the skill with the corresponding CLI version.
- Match the registry snapshot to the CLI version.
- Pin specific release URLs.
- Keep `workspace:*` and internal paths out of generated applications.
- Continue following the repository’s SemVer and changelog policy.

Use npm-compatible packages to leave open the option of adding npm distribution later.

---

# 18. Documentation

Update all three documentation areas together.

### Repository documentation

```text
docs/
├── architecture.md
├── project-structure.md
├── development.md
├── configuration.md
├── registry.md
├── migration.md
└── releasing.md
```

### Package documentation

```text
packages/tcn/README.md
packages/tcn-router/README.md
```

### Starter documentation

```text
templates/starter/docs/
├── architecture.md
├── project-structure.md
├── routing.md
├── features.md
├── state-management.md
├── styling.md
├── interaction.md
├── icons.md
├── testing.md
├── cleanup.md
└── ui/
```

Requirements:

- Starter documentation must work after extraction from the repository.
- Examples must reflect the implementation.
- Keep CLI help, documentation and the AI skill in sync.
- Document both standalone and embedded applications.
- Provide a migration guide for existing users.

---

# 19. Testing and CI/CD

## 19.1. Test coverage

| Area | Coverage |
|---|---|
| CLI | Init, add, remove, diff, list, skills |
| Configuration | Root, alias, paths, v1/v2 |
| Registry | Dependency graph, ownership, imports |
| Router | Matching, history, layout, navigation |
| Compiler | Route conflicts, typegen, manifest |
| Theme | Preset decoding, color conversion, alpha |
| UI | Render, keyboard, mouse, focus, theme |
| Integration | CLI + router + starter |
| Embedded | Existing projects and custom roots |
| Migration | Source and metadata from earlier versions |
| Distribution | Installation from actual tarballs |
| Skill | Installation, update, removal, local edits |

## 19.2. CI pipeline

```text
Install dependencies
        ↓
Typecheck + Lint
        ↓
Build router
        ↓
Build registry + CLI
        ↓
Unit and integration tests
        ↓
Pack CLI and router
        ↓
Generate standalone application
        ↓
Generate embedded application
        ↓
Install actual packaged dependencies
        ↓
Application check + build
        ↓
Smoke tests
        ↓
Release when requested
```

## 19.3. UI verification

- Keyboard navigation.
- Focus traversal.
- Mouse interaction.
- Disabled and read-only behavior.
- Controlled and uncontrolled state.
- Light and dark themes.
- Narrow terminal.
- Resize.
- Overlay placement.
- Renderer cleanup.
- Headless regression tests.
- Manual terminal review for significant visual changes.

---

# 20. Migration and source ownership

Breaking changes require a [migration guide](../migration.md). Maintaining old APIs, aliases or layout defaults is not required. The guide must distinguish work performed by the CLI from edits the application owner makes.

| Area | Requirement |
|---|---|
| `tcn.json` v1 | Explain conversion to v2 and its limits |
| Component source | Protect local edits |
| Registry metadata | Provide a migration path |
| Internal helper IDs | Account for path changes |
| Existing UI imports | Show replacement imports, prop types and usage |
| Legacy router API | Explain how to replace local routing, scripts and entry points |
| Existing applications | Verify the documented upgrade rather than requiring unchanged callers to compile |
| Nerd Fonts | Preserve the snapshot and upstream notices |
| Release workflow | Continue following existing policy |

Never automatically delete or overwrite user-modified source during upgrades.

---

# 21. Deferred work

The following items belong on the future roadmap:

- A dedicated documentation website.
- Remote HTTP component registry.
- Third-party registries.
- Multiple UI bases.
- Plugin ecosystem.
- Parallel routes.
- Intercepting routes.
- Fast Refresh that preserves React state.
- MCP server.
- A separate UI runtime package.
- Theme CSS/file/URL importer.
- Interactive theme manager.
- Publishing to npm.
- Turborepo.

---

# 22. Implementation plan

## Phase 01 — Baseline & Monorepo

- [ ] Record the current test baseline and behavior.
- [ ] Set up Bun Workspaces.
- [ ] Make the root workspace private.
- [ ] Standardize TypeScript and Biome configuration.
- [ ] Standardize root scripts.

## Phase 02 — CLI Extraction

- [ ] Move the CLI into `packages/tcn`.
- [ ] Reorganize commands and modules.
- [ ] Move the schema and tests.
- [ ] Preserve Node.js compatibility.
- [ ] Verify existing commands.

## Phase 03 — Configuration & Project Layout

- [ ] Design `tcn.json` v2.
- [ ] Provide a migration path from v1 configuration.
- [ ] Support custom source roots.
- [ ] Support custom aliases.
- [ ] Support custom build output directories.
- [ ] Implement standalone and embedded initialization.
- [ ] Preserve existing project configuration.

## Phase 04 — Router Extraction

- [ ] Create `packages/tcn-router`.
- [ ] Move the existing router runtime.
- [ ] Move the route compiler.
- [ ] Move development and build tooling.
- [ ] Remove dependencies on the starter UI.
- [ ] Retain the Zustand navigation store.
- [ ] Define public package exports.
- [ ] Test the package independently.

## Phase 05 — Router Developer Experience

- [ ] Unify `tcn dev`, `tcn build`, `tcn start` and `tcn typegen`.
- [ ] Provide a default renderer lifecycle.
- [ ] Generate the application entry point.
- [ ] Generate manifests under `.tcn-router/`.
- [ ] Implement Link and the navigation API.
- [ ] Support search parameters.
- [ ] Handle missing routes.
- [ ] Support catch-all routes.
- [ ] Generate typed routes.
- [ ] Expose a programmatic API.
- [ ] Integrate embedded mode.

## Phase 06 — Registry Compiler

- [ ] Extract the registry compiler.
- [ ] Support the new layout configuration.
- [ ] Standardize public and internal source ownership.
- [ ] Support multi-file components.
- [ ] Prepare migration before changing UI library paths.
- [ ] Preserve transaction and local-edit safeguards.

## Phase 07 — Starter Restructure

- [ ] Use the router package as a dependency.
- [ ] Remove the local router implementation.
- [ ] Remove development boilerplate.
- [ ] Remove `components/shared/`.
- [ ] Standardize shared components.
- [ ] Standardize feature architecture.
- [ ] Standardize state management.
- [ ] Keep Gallery and Tweak independently usable.

## Phase 08 — UI Refactoring

- [ ] Review all 51 component families.
- [ ] Analyze dependencies and duplicated code.
- [ ] Consolidate selection logic.
- [ ] Consolidate interaction logic where appropriate.
- [ ] Simplify editor behavior.
- [ ] Organize the focus system.
- [ ] Organize the overlay system.
- [ ] Simplify helpers and style calculations.
- [ ] Reduce coupling to Tweak.
- [ ] Run regression tests for each group.

## Phase 09 — Theme Preset Integration

- [ ] Move the palette into `theme/colors.ts`.
- [ ] Implement shadcn preset decoding.
- [ ] Resolve palette data.
- [ ] Convert OKLCH to sRGB HEX/RGBA.
- [ ] Map light and dark colors.
- [ ] Integrate `tcn init --preset`.
- [ ] Integrate `tcn theme apply --preset`.
- [ ] Protect custom palettes.
- [ ] Test presets and out-of-gamut colors.

## Phase 10 — AI Skills

- [ ] Write `skills/tcn/SKILL.md`.
- [ ] Write reference documentation.
- [ ] Install the skill automatically during initialization.
- [ ] Support `--no-skills`.
- [ ] Support `tcn skills add`, `update` and `remove`.
- [ ] Protect local edits.
- [ ] Test standalone and embedded projects.

## Phase 11 — Packaging & Distribution

- [ ] Build both packages independently.
- [ ] Pack both tarballs.
- [ ] Resolve dependency URLs for the release.
- [ ] Synchronize versions.
- [ ] Update release metadata and checksums.
- [ ] Update GitHub Actions.
- [ ] Verify installation without publishing to npm.

## Phase 12 — Documentation & Final Verification

- [ ] Update all documentation.
- [ ] Update `AGENTS.md`.
- [ ] Write the migration guide.
- [ ] Run all type checks, lint checks and tests.
- [ ] Test a standalone application installed from the tarballs.
- [ ] Test an embedded application installed from the tarballs.
- [ ] Verify the documented migration on a project created with the previous release.
- [ ] Review the application in a real terminal.
- [ ] Report results and remaining limitations.

---

# 23. Final acceptance criteria

| Criterion | Required |
|---|:---:|
| The Bun monorepo works reliably. | ✅ |
| Both packages work independently. | ✅ |
| One unified CLI serves all workflows. | ✅ |
| The router follows Next.js App Router conventions within the proposed scope. | ✅ |
| Both standalone and embedded applications are supported. | ✅ |
| Custom source roots and aliases are supported. | ✅ |
| The starter contains no local router implementation. | ✅ |
| `components/shared/` has been removed. | ✅ |
| Features mirror the `src/` structure as needed. | ✅ |
| Each component has a single source of truth. | ✅ |
| All 51 component families are retained. | ✅ |
| The UI library is simplified and reuses common behavior. | ✅ |
| Zustand and Context are used at the appropriate scope. | ✅ |
| Shadcn preset codes can be imported directly. | ✅ |
| No OKLCH conversion occurs at runtime. | ✅ |
| The AI skill is installed automatically. | ✅ |
| Local source edits are protected. | ✅ |
| Breaking changes have documented, verified migration steps. | ✅ |
| Installation works without publishing to npm. | ✅ |
| Generated applications run independently outside the monorepo. | ✅ |
| All automated checks and packed smoke tests pass. | ✅ |
| Documentation is consistent across all areas. | ✅ |

---

# 24. Architecture decision summary

| # | Area | Decision |
|---|---|---|
| 01 | Repository | Bun monorepo |
| 02 | CLI package | `tcn` |
| 03 | Router package | `tcn-router` |
| 04 | CLI experience | One command: `tcn` |
| 05 | Router | Next.js-like App Router |
| 06 | Project layout | Standalone + embedded |
| 07 | Configuration | `tcn.json` v2 |
| 08 | Source root | Configurable, defaults to `src` |
| 09 | Import alias | Configurable, defaults to `@` |
| 10 | Component distribution | Source-owned |
| 11 | Canonical UI source | `templates/starter` |
| 12 | Shared components | `src/components/*.tsx` |
| 13 | Feature architecture | Mirror `src/` as needed |
| 14 | UI library | Simplify and reuse code by responsibility |
| 15 | State management | Zustand + Context + local state |
| 16 | Theme source | `lib/ui/theme/colors.ts` |
| 17 | Component defaults | `lib/ui/styles.ts` |
| 18 | Theme importer | Shadcn preset codes only |
| 19 | Color conversion | OKLCH → sRGB in the CLI |
| 20 | Registry | Bundled, generated |
| 21 | AI Skill | `.agents/skills/tcn/` |
| 22 | Skill installation | Automatic during initialization |
| 23 | Distribution | GitHub Release tarballs |
| 24 | Versioning | Initially synchronize both packages |
| 25 | Gallery and Tweak | Retain both; allow independent removal |
| 26 | Migration | Document breaking changes and protect local source and tracking metadata |
| 27 | Testing | Unit, integration, headless, packed smoke |
| 28 | Publishing | Only upon separate explicit request |
