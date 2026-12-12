# Repository structure

The private Bun workspace contains two independently installable packages:

- `packages/tcn/`: Node CLI, transaction and ownership logic, schema, offline preset snapshot and integration tests. `dist/` contains its generated payload.
- `packages/tcn-router/`: Bun compiler, watcher, build tooling and React/OpenTUI runtime. The package has no CLI or starter dependency.
- `templates/starter/`: standalone application with its own lockfile. Local file dependencies become concrete GitHub Release URLs in the registry snapshot.
- `skills/tcn/`: skill source and references installed by the CLI.
- `scripts/build-registry.ts`: compiles the starter into the bundled source registry and `registry/index.json`. `scripts/build.ts` builds the executable. Release scripts pack both packages.
- `registry/nerd-fonts/`: upstream glyph data and license. `tests/` verifies release automation.

There is one maintained source for components: the starter. The registry compiler uses TypeScript module resolution to collect file ownership, imports, dependencies and package requirements. Theme palettes live in `templates/starter/src/lib/ui/theme/colors.ts` and component defaults in `templates/starter/src/lib/ui/styles.ts`. Shared files are internal units, copied once per project and retained while installed components need them.

Generated registry JSON is not manually maintained. The application UI has no dependency on CLI code and does not read tcn.json or .tcn metadata at runtime. Root CLI tests and template tests have separate commands, dependency scopes and tsconfig files.

The starter implements route screens directly in `src/app`. Feature code is grouped by responsibility, while Gallery/Tweak examples live in a shared application module. Its [structure guide](../templates/starter/docs/project-structure.md), [feature walkthrough](../templates/starter/docs/features.md) and [cleanup guide](../templates/starter/docs/cleanup.md) describe conventions for generated applications.
