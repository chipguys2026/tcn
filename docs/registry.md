# Registry and source ownership

`scripts/build-registry.ts` compiles the starter's public component families, internal helpers, icon sets, project skill and template. The CLI build bundles this snapshot. Change inputs and rebuild rather than editing generated registry JSON.

1. Author a component in `templates/starter/src/components/ui/`. Keep truly shared behavior in `src/lib/ui/`. Use statically discoverable imports; check the registry graph for missing dependencies and duplicate destinations.
2. Add application tests and a component reference. Update Gallery and the skill catalog for a new public family. Keep development-only imports out of installed source.
3. Run `bun run check`. In a disposable app inspect `tcn add <family> --dry-run`, install it and check `tcn diff <family>`. Repeat with a custom alias and verify a second add is clean.

The CLI rewrites imports for each destination. `.tcn/manifest.json` records the installed baseline, explicit requests and dependency edges. Updates compare incoming source, local bytes and the baseline. A local-only change survives; competing changes require review. Removal respects references and shared owners, even with `--force`. Plan guards detect concurrent edits before the file transaction. Dependency installation follows the file commit; retry a failed install with `bun install`.

When moving helpers, account for retired paths and old consumers. Test an actual upgrade using the [migration guide](migration.md).
