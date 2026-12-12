# Project configuration

TCN reads `tcn.json` in your application root to decide where component files go and how their imports are written. `tcn init` creates it with these defaults:

```json
{
  "$schema": "./.tcn/schema.json",
  "version": 2,
  "registry": "bundled",
  "packageManager": "bun",
  "root": "src",
  "alias": "@",
  "paths": { "ui": "components/ui", "lib": "lib/ui" },
  "router": { "enabled": true, "appDir": "app" },
  "build": { "outDir": "dist" },
  "theme": { "preset": "b27GcrRo" }
}
```

`paths` and `router.appDir` are relative to `root`; `build.outDir` and optional `router.entry` are relative to the project. TypeScript must resolve `<alias>/*` to `<root>/*`. For an embedded app use `tcn init --root src/tui --alias @tui`; it adds a scoped tsconfig and defaults to `dist/tui`. For UI-only usage in a host, `tcn init` disables routing and leaves alias configuration to you.

Version 1 remains readable. `tcn migrate --dry-run` previews conversion to version 2 without relocating files, adopting new baselines or replacing scripts. Run `tcn migrate` when the paths and aliases share a common layout. Independent aliases can keep using v1. For an older starter, install the matching router archive, update router imports and scripts per the [CLI guide](cli.md), enable routing and generate routes before retiring the old entry and router. Review `tcn diff` before updating controls. Retired helper paths remain tracked for older consumers.

Choose your layout **before adding components**. Moving installed files requires migrating their imports and tracking metadata together; changing `tcn.json` alone does not move them. Destinations must stay inside the project, must not overlap, and cannot traverse symlinks or junctions.

See [migration](migration.md) for a staged upgrade.

## Embedded TypeScript

`tcn init --root src/tui --alias @tui` creates `src/tui/tsconfig.json` with OpenTUI JSX settings. The nested project maps `@tui/*` to `./*` and rebases a host mapping such as `@/*` → `./src/*` to `../*`. A page can import `@tui/components/ui/button` and `@/api/users` together. Use a distinct alias. Reconcile the nested mappings if you later change host paths.

A nested config does not limit TypeScript discovery in a parent. If the host includes the generated screens or foundations, the CLI adds `src/tui` to the host exclusions in the same transaction as the source. Existing exclusions and JSONC comments are retained. Run the host typecheck and `bun run build:tui`. If you use additional TypeScript projects, check their include patterns too. Direct imports bypass exclusions: put shared APIs in host modules without importing TUI screens into the host compilation.

## Keep project metadata in Git

| File | Purpose | Commit? |
| --- | --- | --- |
| `tcn.json` | Paths, aliases and CLI settings. | Yes |
| `.tcn/manifest.json` | Installed source baseline and dependency ownership. | Yes |
| `.tcn/schema.json` | JSON Schema for the project configuration. | Yes |
| `.tcn/skills.json` | Installed skill checksums, if enabled. | Yes |
| `.tcn-router/` | Generated entry, manifest and route types. | No |
| `.tcn/transaction.lock` | Temporary lock during a source operation. | No |

The manifest lets TCN distinguish local edits from changes in a newer CLI's bundled source. It also tracks shared helpers so removing one component does not remove another component's dependencies. Let the CLI maintain this file.

These files are used by CLI commands. Your application reads its component source directly at runtime.

## Source availability

Each CLI release includes its own registry and starter snapshot. `init` and `add` can write source offline with `--no-install`; installing package dependencies still requires network access or a populated Bun cache. Remote registries are not supported in this release.
