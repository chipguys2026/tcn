# Architecture

The private Bun workspace produces two independently installable tarballs. `tcn` is the Node CLI. It owns registry lookup, configuration, source transactions, offline palette conversion and skill installation. `tcn-router` provides React navigation, filesystem compilation and Bun tooling. It has no dependency on the CLI or on a particular component library.

## Execution paths

- **Standalone:** `tcn init dashboard` copies the starter and installs app dependencies. `tcn dev` resolves the application's router tooling. The CLI checks tooling protocol 1 before dispatch. If it is unavailable, install matching CLI and router archives.
- **Embedded:** a host can keep its own scripts and renderer. Use [scoped TypeScript](configuration.md#embedded-typescript) and the `:tui` scripts, or start the router explicitly with `await start({ root: './src/tui' })` from a Bun project root. Call the returned handle's `shutdown()` when done.
- **UI only:** `tcn init --no-router` and `tcn add button` install editable source. The host provides its renderer. No route manifest is needed.

## Build and runtime

Development and build tooling discover routes and write `.tcn-router/`. The generated entry imports the static manifest and starts the renderer. A custom `router.entry` is user-owned and must pass the generated manifest for production. `tcn start` loads the built entry; the application does not need registry data or configuration to render components.

The router and optional UI scope share a versioned focus context identity. A provider owns traversal and traps; without one, links traverse other links in the same renderer. Stable IDs let the router restore mounted controls on history navigation. See [registry ownership](registry.md) and [development](development.md).
